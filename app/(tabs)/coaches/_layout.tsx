import { Stack } from 'expo-router';
import Colors from '@/constants/colors';
import { useTheme } from '@/providers/ThemeProvider';

export default function CoachesLayout() {
  const { colors } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontWeight: '600',
        },
        headerShadowVisible: false,
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Explore',
          headerLargeTitle: true,
          headerLargeTitleStyle: {
            fontWeight: '700',
            color: colors.text,
          },
        }}
      />
    </Stack>
  );
}
