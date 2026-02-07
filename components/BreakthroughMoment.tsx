import React, { useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Sparkles } from 'lucide-react-native';
import { useTheme } from '@/providers/ThemeProvider';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Particle {
  x: Animated.Value;
  y: Animated.Value;
  opacity: Animated.Value;
  scale: Animated.Value;
  angle: number;
  distance: number;
  char: string;
}

interface BreakthroughMomentProps {
  visible: boolean;
  insightText?: string;
  onComplete?: () => void;
}

const PARTICLE_CHARS = ['✦', '◆', '●', '✧', '○', '◇', '⬥', '⬦'];

export const BreakthroughMoment: React.FC<BreakthroughMomentProps> = ({
  visible,
  insightText,
  onComplete,
}) => {
  const { colors, isDark } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const textFade = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0)).current;

  const particles = useRef<Particle[]>(
    Array.from({ length: 12 }, (_, i) => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
      scale: new Animated.Value(0),
      angle: (i / 12) * Math.PI * 2,
      distance: 40 + Math.random() * 60,
      char: PARTICLE_CHARS[i % PARTICLE_CHARS.length],
    }))
  ).current;

  const animate = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 50,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    particles.forEach((p, i) => {
      const targetX = Math.cos(p.angle) * p.distance;
      const targetY = Math.sin(p.angle) * p.distance;

      Animated.sequence([
        Animated.delay(i * 50),
        Animated.parallel([
          Animated.spring(p.x, { toValue: targetX, friction: 8, tension: 40, useNativeDriver: true }),
          Animated.spring(p.y, { toValue: targetY, friction: 8, tension: 40, useNativeDriver: true }),
          Animated.timing(p.opacity, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.spring(p.scale, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }),
        ]),
        Animated.delay(800),
        Animated.parallel([
          Animated.timing(p.opacity, { toValue: 0, duration: 600, useNativeDriver: true }),
          Animated.timing(p.scale, { toValue: 0, duration: 600, useNativeDriver: true }),
        ]),
      ]).start();
    });

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ]),
      { iterations: 3 }
    ).start();

    Animated.sequence([
      Animated.delay(600),
      Animated.timing(textFade, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();

  }, [onComplete]);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (visible) {
      animate();
      timerRef.current = setTimeout(() => {
        Animated.parallel([
          Animated.timing(fadeAnim, { toValue: 0, duration: 800, useNativeDriver: true }),
          Animated.timing(textFade, { toValue: 0, duration: 600, useNativeDriver: true }),
        ]).start(() => {
          scaleAnim.setValue(0.5);
          glowPulse.setValue(0);
          particles.forEach(p => {
            p.x.setValue(0);
            p.y.setValue(0);
            p.opacity.setValue(0);
            p.scale.setValue(0);
          });
          onComplete?.();
        });
      }, 3500);
    }

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [visible, animate]);

  if (!visible) return null;

  const accentColor = isDark ? '#E0B88A' : '#D4A574';

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <View style={styles.particleField}>
        {particles.map((p, i) => (
          <Animated.Text
            key={i}
            style={[
              styles.particle,
              {
                color: accentColor,
                opacity: p.opacity,
                transform: [
                  { translateX: p.x },
                  { translateY: p.y },
                  { scale: p.scale },
                ],
              },
            ]}
          >
            {p.char}
          </Animated.Text>
        ))}

        <Animated.View
          style={[
            styles.centerIcon,
            {
              backgroundColor: isDark ? '#2A2218' : '#FDF6EE',
              borderColor: accentColor,
              opacity: glowPulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.7, 1],
              }),
              transform: [{
                scale: glowPulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.15],
                }),
              }],
            },
          ]}
        >
          <Sparkles size={24} color={accentColor} />
        </Animated.View>
      </View>

      <Animated.View style={[styles.textContainer, { opacity: textFade }]}>
        <Text style={[styles.title, { color: accentColor }]}>Breakthrough</Text>
        {insightText && (
          <Text style={[styles.insight, { color: colors.textSecondary }]} numberOfLines={2}>
            {insightText}
          </Text>
        )}
      </Animated.View>
    </Animated.View>
  );
};

const BREAKTHROUGH_PATTERNS = [
  /i (just |now )?realiz/i,
  /everything (makes sense|clicked|connected|fell into place)/i,
  /i (finally|suddenly) (see|understand|get|know)/i,
  /that('s| is) (exactly |precisely )?it/i,
  /oh (wow|my|god|gosh)/i,
  /aha|a-ha/i,
  /i know (exactly )?what (i need|to do)/i,
  /it all (makes sense|comes together|connects)/i,
  /i('ve| have) been looking at (this|it) (all )?wrong/i,
  /this changes everything/i,
  /i feel (so much )?(clearer|lighter|free|relieved)/i,
  /now i (see|understand|get it)/i,
  /i('ve| have) never (thought|seen|looked at) (it|this) (that|this) way/i,
  /something just clicked/i,
];

export function detectBreakthrough(text: string): { isBreakthrough: boolean; matchedText?: string } {
  for (const pattern of BREAKTHROUGH_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const start = Math.max(0, match.index! - 20);
      const end = Math.min(text.length, match.index! + match[0].length + 40);
      let snippet = text.substring(start, end).trim();
      if (start > 0) snippet = '...' + snippet;
      if (end < text.length) snippet = snippet + '...';
      return { isBreakthrough: true, matchedText: snippet };
    }
  }
  return { isBreakthrough: false };
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    marginVertical: 8,
  },
  particleField: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  particle: {
    position: 'absolute',
    fontSize: 14,
    fontWeight: '700',
  },
  centerIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 12,
    paddingHorizontal: 32,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  insight: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
});
