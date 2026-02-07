import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  Linking,
} from 'react-native';
import { useRouter, Stack } from 'expo-router'
import { X, Check, Crown, Shield, Zap, Brain, Clock, Sparkles, Mic } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSubscription } from '@/providers/SubscriptionProvider';
import { AIFace } from '@/components/AIFace';
import { useTheme } from '@/providers/ThemeProvider';
import Colors from '@/constants/colors';

type PlanType = 'annual' | 'monthly';

// Comparison data for Free vs Pro
const COMPARISON_FEATURES = [
  { label: 'AI Coaching Sessions', free: '10 messages', pro: 'Unlimited' },
  { label: 'Coach Personalities', free: '3 basic', pro: 'All 9+ coaches' },
  { label: 'Voice Input', free: false, pro: true, icon: Mic },
  { label: 'Session Memory', free: 'Basic', pro: 'Advanced' },
  { label: 'Priority Response', free: false, pro: true, icon: Zap },
];

export default function PaywallScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isPro, isPurchasing, isRestoring, purchase, restore, getCurrentOffering, isLoading } = useSubscription();
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('annual');

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const badgePulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(badgePulse, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(badgePulse, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [fadeAnim, scaleAnim, badgePulse]);

  const offering = getCurrentOffering();
  const packages = useMemo(() => offering?.availablePackages || [], [offering]);

  const annualPackage = packages.find(p =>
    p.packageType === 'ANNUAL' ||
    p.identifier?.toLowerCase().includes('annual') ||
    p.identifier?.toLowerCase().includes('yearly')
  );
  const monthlyPackage = packages.find(p =>
    p.packageType === 'MONTHLY' ||
    p.identifier?.toLowerCase().includes('monthly')
  );

  const selectedPackage = selectedPlan === 'annual' ? annualPackage : monthlyPackage;

  const annualPrice = annualPackage?.product.price || 59.99;
  const annualPriceString = annualPackage?.product.priceString || '$59.99';
  const monthlyPrice = monthlyPackage?.product.price || 9.99;
  const monthlyPriceString = monthlyPackage?.product.priceString || '$9.99';

  const monthlyEquivalent = useMemo(() => {
    const perMonth = annualPrice / 12;
    return perMonth.toFixed(2);
  }, [annualPrice]);

  const savingsPercent = useMemo(() => {
    const yearlyIfMonthly = monthlyPrice * 12;
    const savings = ((yearlyIfMonthly - annualPrice) / yearlyIfMonthly) * 100;
    return Math.round(savings);
  }, [annualPrice, monthlyPrice]);

  const selectedPriceString = selectedPlan === 'annual' ? `${annualPriceString}/year` : `${monthlyPriceString}/month`;

  const handlePurchase = useCallback(async () => {
    const packageToPurchase = selectedPackage || packages[0];

    if (!packageToPurchase) {
      Alert.alert('Error', 'Unable to load subscription options. Please try again.');
      return;
    }

    try {
      await purchase(packageToPurchase);
      router.back();
    } catch (error: any) {
      if (!error.userCancelled) {
        console.log('Purchase error:', error);
        Alert.alert('Purchase Failed', 'Unable to complete purchase. Please try again.');
      }
    }
  }, [selectedPackage, packages, purchase, router]);

  const handleRestore = useCallback(async () => {
    try {
      const customerInfo = await restore();
      const hasPremium = customerInfo?.entitlements.active['premium'] !== undefined;

      if (hasPremium) {
        Alert.alert('Restored', 'Your Premium access has been restored.');
        router.back();
      } else {
        Alert.alert('No Subscription Found', 'We could not find an active subscription to restore.');
      }
    } catch (error) {
      console.log('Restore error:', error);
      Alert.alert('Restore Failed', 'Unable to restore purchases. Please try again.');
    }
  }, [restore, router]);

  const handleClose = useCallback(() => {
    router.back();
  }, [router]);

  if (isPro) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={[styles.container, { paddingTop: insets.top }]}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.closeButton}>
              <X size={24} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.successContainer}>
            <View style={styles.successIcon}>
              <Crown size={36} color="#22C55E" />
            </View>
            <Text style={styles.successTitle}>You are Premium</Text>
            <Text style={styles.successSubtitle}>
              You have full access to all features and coaches.
            </Text>
            <Pressable style={styles.primaryButton} onPress={handleClose}>
              <Text style={styles.primaryButtonText}>Continue</Text>
            </Pressable>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <View style={{ width: 40 }} />
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.back()} style={styles.closeButton}>
            <X size={24} color="#666" />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View
            style={[
              styles.heroSection,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              }
            ]}
          >
            <View style={styles.faceWrapper}>
              <View style={styles.glowRing} />
              <View style={styles.faceInner}>
                <AIFace expression="happy" size={80} />
              </View>
              <View style={styles.crownBadge}>
                <Crown size={16} color="#FFF" fill="#FFF" />
              </View>
            </View>

            <Text style={styles.title}>Unlock Your{'\n'}Full Potential</Text>
            <Text style={styles.subtitle}>
              Your personal AI coaching companion for focus, planning, and growth
            </Text>
          </Animated.View>

          <View style={styles.comparisonSection}>
            <View style={styles.comparisonHeader}>
              <Text style={styles.comparisonHeaderLabel}>Feature</Text>
              <Text style={styles.comparisonHeaderFree}>Free</Text>
              <Text style={styles.comparisonHeaderPro}>Pro</Text>
            </View>
            {COMPARISON_FEATURES.map((feature, index) => (
              <View key={`compare-${index}`} style={styles.comparisonRow}>
                <Text style={styles.comparisonLabel}>{feature.label}</Text>
                <View style={styles.comparisonFreeCol}>
                  {typeof feature.free === 'boolean' ? (
                    feature.free ? (
                      <Check size={16} color="#22C55E" />
                    ) : (
                      <X size={16} color="#EF4444" />
                    )
                  ) : (
                    <Text style={styles.comparisonFreeText}>{feature.free}</Text>
                  )}
                </View>
                <View style={styles.comparisonProCol}>
                  {typeof feature.pro === 'boolean' ? (
                    feature.pro ? (
                      <Check size={16} color="#22C55E" />
                    ) : (
                      <X size={16} color="#EF4444" />
                    )
                  ) : (
                    <Text style={styles.comparisonProText}>{feature.pro}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>

          <View style={styles.plansSection}>
            <Pressable
              style={[
                styles.planCard,
                selectedPlan === 'annual' && styles.planCardSelected,
              ]}
              onPress={() => setSelectedPlan('annual')}
            >
              <Animated.View style={[styles.bestValueBadge, { transform: [{ scale: badgePulse }] }]}>
                <Text style={styles.bestValueText}>BEST VALUE</Text>
              </Animated.View>

              <View style={styles.planHeader}>
                <View style={[
                  styles.radioCircle,
                  selectedPlan === 'annual' && styles.radioCircleSelected,
                ]}>
                  {selectedPlan === 'annual' && (
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                  )}
                </View>
                <View style={styles.planInfo}>
                  <Text style={styles.planName}>Annual</Text>
                  <Text style={styles.planSubtext}>${monthlyEquivalent}/month, billed yearly</Text>
                </View>
                <View style={styles.planPricing}>
                  <Text style={styles.planPrice}>{annualPriceString}</Text>
                  <View style={styles.savingsBadge}>
                    <Text style={styles.savingsText}>Save {savingsPercent}%</Text>
                  </View>
                </View>
              </View>
            </Pressable>

            <Pressable
              style={[
                styles.planCard,
                styles.planCardMonthly,
                selectedPlan === 'monthly' && styles.planCardSelected,
              ]}
              onPress={() => setSelectedPlan('monthly')}
            >
              <View style={styles.planHeader}>
                <View style={[
                  styles.radioCircle,
                  selectedPlan === 'monthly' && styles.radioCircleSelected,
                ]}>
                  {selectedPlan === 'monthly' && (
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                  )}
                </View>
                <View style={styles.planInfo}>
                  <Text style={styles.planName}>Monthly</Text>
                  <Text style={styles.planSubtext}>Flexible monthly billing</Text>
                </View>
                <View style={styles.planPricing}>
                  <Text style={styles.planPrice}>{monthlyPriceString}</Text>
                  <Text style={styles.planPeriod}>/month</Text>
                </View>
              </View>
            </Pressable>
          </View>

          <View style={styles.guaranteeSection}>
            <Shield size={20} color="#22C55E" />
            <Text style={styles.guaranteeText}>
              7-day money-back guarantee. Cancel anytime.
            </Text>
          </View>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <Pressable
            style={[
              styles.primaryButton,
              (isPurchasing || isLoading) && styles.buttonDisabled
            ]}
            onPress={handlePurchase}
            disabled={isPurchasing || isLoading}
          >
            {isPurchasing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.primaryButtonText}>
                  Start Premium
                </Text>
                <Text style={styles.buttonSubtext}>
                  {selectedPriceString}
                </Text>
              </View>
            )}
          </Pressable>

          <View style={styles.footerLinks}>
            <Pressable
              style={styles.textButton}
              onPress={handleRestore}
              disabled={isRestoring}
            >
              {isRestoring ? (
                <ActivityIndicator color="#666" size="small" />
              ) : (
                <Text style={styles.textButtonText}>Restore Purchase</Text>
              )}
            </Pressable>

            <Text style={styles.linkDivider}>•</Text>

            <Pressable onPress={() => Linking.openURL('https://pyloush.com/terms')}>
              <Text style={styles.textButtonText}>Terms</Text>
            </Pressable>

            <Text style={styles.linkDivider}>•</Text>

            <Pressable onPress={() => Linking.openURL('https://pyloush.com/privacy')}>
              <Text style={styles.textButtonText}>Privacy</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  heroSection: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 24,
  },
  faceWrapper: {
    position: 'relative',
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  glowRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 2,
    borderColor: 'rgba(34, 197, 94, 0.2)',
  },
  faceInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  crownBadge: {
    position: 'absolute',
    top: 0,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },

  featuresSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    gap: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  featureIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    fontSize: 15,
    color: '#1A1A1A',
    fontWeight: '500' as const,
    flex: 1,
  },
  plansSection: {
    gap: 12,
    marginBottom: 20,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    position: 'relative',
    overflow: 'visible',
  },
  planCardMonthly: {
    marginTop: 4,
  },
  planCardSelected: {
    borderColor: '#22C55E',
    backgroundColor: '#FAFFFE',
  },
  bestValueBadge: {
    position: 'absolute',
    top: -12,
    left: 20,
    backgroundColor: '#22C55E',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  bestValueText: {
    fontSize: 11,
    fontWeight: '700' as const,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  radioCircleSelected: {
    backgroundColor: '#22C55E',
    borderColor: '#22C55E',
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#1A1A1A',
    marginBottom: 2,
  },
  planSubtext: {
    fontSize: 13,
    color: '#6B7280',
  },
  planPricing: {
    alignItems: 'flex-end',
  },
  planPrice: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: '#1A1A1A',
  },
  planPeriod: {
    fontSize: 13,
    color: '#6B7280',
  },
  savingsBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 4,
  },
  savingsText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#166534',
  },
  guaranteeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  guaranteeText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500' as const,
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    backgroundColor: '#FAFAFA',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  primaryButton: {
    backgroundColor: '#22C55E',
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#22C55E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
    shadowOpacity: 0,
  },
  buttonContent: {
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600' as const,
  },
  buttonSubtext: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 13,
    marginTop: 2,
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 16,
    gap: 8,
  },
  textButton: {
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  textButtonText: {
    color: '#6B7280',
    fontSize: 13,
    fontWeight: '500' as const,
  },
  linkDivider: {
    color: '#D1D5DB',
    fontSize: 13,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#1A1A1A',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 17,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  // Comparison table styles
  comparisonSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  comparisonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  comparisonHeaderLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#999',
    textTransform: 'uppercase',
  },
  comparisonHeaderFree: {
    width: 70,
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#999',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  comparisonHeaderPro: {
    width: 70,
    fontSize: 12,
    fontWeight: '600' as const,
    color: '#22C55E',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  comparisonLabel: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    fontWeight: '500' as const,
  },
  comparisonFreeCol: {
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comparisonFreeText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  comparisonProCol: {
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  comparisonProText: {
    fontSize: 12,
    color: '#22C55E',
    fontWeight: '600' as const,
    textAlign: 'center',
  },
});
