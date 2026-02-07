import { Redirect } from 'expo-router';
import { useApp } from '@/providers/AppProvider';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';

export default function Index() {
  const { state, isLoaded } = useApp();
  const { colors } = useTheme();

  if (!isLoaded) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="small" color={colors.accent} />
      </View>
    );
  }

  if (!state.onboardingComplete) {
    return <Redirect href="/mazo-intro" />;
  }

  return <Redirect href="/(tabs)/chat" />;
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
