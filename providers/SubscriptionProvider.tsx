import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import Purchases, { PurchasesPackage, CustomerInfo } from 'react-native-purchases';

const getRCToken = () => {
  if (__DEV__ || Platform.OS === 'web') {
    return process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY;
  }
  return Platform.select({
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
    default: process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY,
  });
};

const rcToken = getRCToken();
if (rcToken) {
  Purchases.configure({ apiKey: rcToken });
}

export const [SubscriptionProvider, useSubscription] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [isPremium, setIsPremium] = useState(false);

  const customerInfoQuery = useQuery({
    queryKey: ['customerInfo'],
    queryFn: async () => {
      try {
        const info = await Purchases.getCustomerInfo();
        return info;
      } catch (error) {
        console.log('Error fetching customer info:', error);
        return null;
      }
    },
    staleTime: 1000 * 60 * 5,
    retry: 2,
  });

  const offeringsQuery = useQuery({
    queryKey: ['offerings'],
    queryFn: async () => {
      try {
        const offerings = await Purchases.getOfferings();
        return offerings;
      } catch (error) {
        console.log('Error fetching offerings:', error);
        return null;
      }
    },
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (customerInfoQuery.data) {
      const hasPremiumEntitlement = customerInfoQuery.data.entitlements.active['premium'] !== undefined;
      setIsPremium(hasPremiumEntitlement);
    }
  }, [customerInfoQuery.data]);

  const purchaseMutation = useMutation({
    mutationFn: async (pkg: PurchasesPackage) => {
      const { customerInfo } = await Purchases.purchasePackage(pkg);
      return customerInfo;
    },
    onSuccess: (customerInfo) => {
      const hasPremiumEntitlement = customerInfo.entitlements.active['premium'] !== undefined;
      setIsPremium(hasPremiumEntitlement);
      queryClient.invalidateQueries({ queryKey: ['customerInfo'] });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: async () => {
      const customerInfo = await Purchases.restorePurchases();
      return customerInfo;
    },
    onSuccess: (customerInfo) => {
      const hasPremiumEntitlement = customerInfo.entitlements.active['premium'] !== undefined;
      setIsPremium(hasPremiumEntitlement);
      queryClient.invalidateQueries({ queryKey: ['customerInfo'] });
    },
  });

  const { mutateAsync: purchaseAsync } = purchaseMutation;
  const { mutateAsync: restoreAsync } = restoreMutation;

  const purchase = useCallback(async (pkg: PurchasesPackage): Promise<CustomerInfo> => {
    return purchaseAsync(pkg);
  }, [purchaseAsync]);

  const restore = useCallback(async (): Promise<CustomerInfo> => {
    return restoreAsync();
  }, [restoreAsync]);

  const getCurrentOffering = useCallback(() => {
    return offeringsQuery.data?.current || null;
  }, [offeringsQuery.data]);

  return {
    isPro: isPremium,
    isPremium,
    isLoading: customerInfoQuery.isLoading || offeringsQuery.isLoading,
    isPurchasing: purchaseMutation.isPending,
    isRestoring: restoreMutation.isPending,
    purchase,
    restore,
    getCurrentOffering,
    offerings: offeringsQuery.data,
    refetch: () => {
      queryClient.invalidateQueries({ queryKey: ['customerInfo'] });
      queryClient.invalidateQueries({ queryKey: ['offerings'] });
    },
  };
});
