import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/providers/ThemeProvider';
import { SessionPhase } from '@/types';

const PHASES: { key: SessionPhase; label: string }[] = [
  { key: 'opening', label: 'Start' },
  { key: 'exploration', label: 'Explore' },
  { key: 'action', label: 'Action' },
  { key: 'exit', label: 'Done' },
];

interface PhaseIndicatorProps {
  currentPhase: SessionPhase;
}

export const PhaseIndicator: React.FC<PhaseIndicatorProps> = ({ currentPhase }) => {
  const { colors } = useTheme();

  if (currentPhase === 'freeform') return null;

  const currentIndex = PHASES.findIndex((p) => p.key === currentPhase);

  return (
    <View style={[styles.container, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
      <View style={styles.track}>
        {PHASES.map((phase, index) => {
          const isCompleted = index < currentIndex;
          const isActive = index === currentIndex;
          const activeColor = colors.accent;
          const inactiveColor = colors.border;

          return (
            <React.Fragment key={phase.key}>
              {index > 0 && (
                <View
                  style={[
                    styles.connector,
                    {
                      backgroundColor: isCompleted || isActive ? activeColor : inactiveColor,
                    },
                  ]}
                />
              )}
              <View style={styles.step}>
                <View
                  style={[
                    styles.dot,
                    {
                      backgroundColor: isCompleted || isActive ? activeColor : 'transparent',
                      borderColor: isCompleted || isActive ? activeColor : inactiveColor,
                    },
                    isActive && styles.dotActive,
                  ]}
                />
                <Text
                  style={[
                    styles.label,
                    {
                      color: isActive ? activeColor : isCompleted ? colors.text : colors.textTertiary,
                      fontWeight: isActive ? '600' : '400',
                    },
                  ]}
                >
                  {phase.label}
                </Text>
              </View>
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
    paddingHorizontal: 32,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  step: {
    alignItems: 'center',
  },
  connector: {
    height: 2,
    flex: 1,
    borderRadius: 1,
    marginHorizontal: -1,
    marginBottom: 16,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
  },
  dotActive: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  label: {
    fontSize: 11,
    marginTop: 4,
    letterSpacing: 0.2,
  },
});
