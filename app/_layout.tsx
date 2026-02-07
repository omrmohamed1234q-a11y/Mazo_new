import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider, useApp } from '@/providers/AppProvider';
import { SubscriptionProvider } from '@/providers/SubscriptionProvider';
import { ThemeProvider, useTheme } from '@/providers/ThemeProvider';
import { ToastProvider } from '@/components/Toast';
import ErrorBoundary from '@/components/ErrorBoundary';
import NetworkStatus from '@/components/NetworkStatus';
import { CelebrationModal } from '@/components/CelebrationModal';
import { EnergyCheck } from '@/components/EnergyCheck';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

const isToday = (timestamp: number): boolean => {
  const today = new Date();
  const date = new Date(timestamp);
  return today.toDateString() === date.toDateString();
};

function CelebrationWrapper() {
  const { state, dismissCelebration } = useApp();

  return (
    <CelebrationModal
      visible={state.showCelebration}
      onDismiss={dismissCelebration}
      taskTitle={state.celebrationTaskTitle || undefined}
    />
  );
}

function EnergyCheckWrapper() {
  const { state, updateUserContext, isLoaded } = useApp();
  const [showEnergyCheck, setShowEnergyCheck] = useState(false);

  useEffect(() => {
    if (isLoaded && state.onboardingComplete) {
      const lastUpdate = state.userContext.lastUpdated || 0;
      if (!isToday(lastUpdate)) {
        const timer = setTimeout(() => {
          setShowEnergyCheck(true);
        }, 800);
        return () => clearTimeout(timer);
      }
    }
  }, [isLoaded, state.onboardingComplete, state.userContext.lastUpdated]);

  const handleComplete = (level: 'low' | 'medium' | 'high') => {
    updateUserContext({
      energyLevel: level,
      lastUpdated: Date.now()
    });
    setShowEnergyCheck(false);
  };

  const handleSkip = () => {
    updateUserContext({ lastUpdated: Date.now() });
    setShowEnergyCheck(false);
  };

  return (
    <EnergyCheck
      visible={showEnergyCheck}
      onComplete={handleComplete}
      onSkip={handleSkip}
    />
  );
}

function RootLayoutNav() {
  const { colors } = useTheme();

  return (
    <>
      <Stack
        screenOptions={{
          headerBackTitle: 'Back',
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.text,
          contentStyle: {
            backgroundColor: colors.background,
          },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="mazo-intro" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="first-launch" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="paywall"
          options={{
            presentation: 'modal',
            headerShown: false,
          }}
        />
        <Stack.Screen name="+not-found" />
      </Stack>
      <CelebrationWrapper />
      <EnergyCheckWrapper />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ErrorBoundary>
          <ThemeProvider>
            <ToastProvider>
              <AppProvider>
                <SubscriptionProvider>
                  <NetworkStatus />
                  <RootLayoutNav />
                </SubscriptionProvider>
              </AppProvider>
            </ToastProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
