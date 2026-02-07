import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Brain, RotateCcw } from 'lucide-react-native';
import { useTheme } from '@/providers/ThemeProvider';

export type CoachingMode = 'decision' | 'clarity' | 'planning' | 'reflection' | 'freeform';

interface ModeInfo {
  id: CoachingMode;
  name: string;
}

const MODES: ModeInfo[] = [
  { id: 'freeform', name: 'Free Talk' },
  { id: 'decision', name: 'Decision' },
  { id: 'clarity', name: 'Clarity' },
  { id: 'planning', name: 'Planning' },
  { id: 'reflection', name: 'Reflection' },
];

interface ModeSelectProps {
  currentMode: CoachingMode;
  onModeChange: (mode: CoachingMode) => void;
  onMemoryPress?: () => void;
  onResetPress?: () => void;
}

export const ModeSelect: React.FC<ModeSelectProps> = ({
  currentMode,
  onModeChange,
  onMemoryPress,
  onResetPress,
}) => {
  const { colors } = useTheme();

  const handleSelect = (mode: CoachingMode) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onModeChange(mode);
  };

  return (
    <View style={[styles.container, { borderBottomColor: colors.border }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {MODES.map((mode) => {
          const isActive = mode.id === currentMode;

          return (
            <Pressable
              key={mode.id}
              style={[
                styles.pill,
                {
                  backgroundColor: isActive ? colors.text : 'transparent',
                  borderColor: isActive ? colors.text : colors.border,
                },
              ]}
              onPress={() => handleSelect(mode.id)}
            >
              <Text
                style={[
                  styles.label,
                  {
                    color: isActive ? colors.textInverse : colors.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {mode.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.actions}>
        {onMemoryPress && (
          <Pressable onPress={onMemoryPress} style={styles.actionButton} hitSlop={8}>
            <Brain size={18} color={colors.textSecondary} />
          </Pressable>
        )}
        {onResetPress && (
          <Pressable onPress={onResetPress} style={styles.actionButton} hitSlop={8}>
            <RotateCcw size={18} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingLeft: 16,
    paddingRight: 8,
    alignItems: 'center',
    height: 44,
    gap: 8,
  },
  pill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  label: {
    fontSize: 13,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 12,
    gap: 10,
  },
  actionButton: {
    padding: 6,
  },
});
