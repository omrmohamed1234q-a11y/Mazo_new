import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '@/constants/colors';
import { useTheme } from '@/providers/ThemeProvider';

interface CelebrationModalProps {
    visible: boolean;
    onDismiss: () => void;
    taskTitle?: string;
}

const { width, height } = Dimensions.get('window');

const CONFETTI_COLORS = ['#7C9A82', '#8B7EC8', '#F5A623', '#4ECDC4', '#FF6B6B', '#45B7D1'];

function ConfettiPiece({ delay, startX }: { delay: number; startX: number }) {
    const fallAnim = useRef(new Animated.Value(-50)).current;
    const rotateAnim = useRef(new Animated.Value(0)).current;
    const swayAnim = useRef(new Animated.Value(0)).current;
    const color = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
    const size = 8 + Math.random() * 8;

    useEffect(() => {
        Animated.sequence([
            Animated.delay(delay),
            Animated.parallel([
                Animated.timing(fallAnim, {
                    toValue: height + 50,
                    duration: 3000 + Math.random() * 1000,
                    useNativeDriver: true,
                }),
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(rotateAnim, {
                            toValue: 1,
                            duration: 500 + Math.random() * 500,
                            useNativeDriver: true,
                        }),
                        Animated.timing(rotateAnim, {
                            toValue: 0,
                            duration: 500 + Math.random() * 500,
                            useNativeDriver: true,
                        }),
                    ])
                ),
                Animated.loop(
                    Animated.sequence([
                        Animated.timing(swayAnim, {
                            toValue: 20,
                            duration: 800,
                            useNativeDriver: true,
                        }),
                        Animated.timing(swayAnim, {
                            toValue: -20,
                            duration: 800,
                            useNativeDriver: true,
                        }),
                    ])
                ),
            ]),
        ]).start();
    }, [delay, fallAnim, rotateAnim, swayAnim]);

    const rotation = rotateAnim.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
    });

    return (
        <Animated.View
            style={[
                styles.confetti,
                {
                    left: startX,
                    width: size,
                    height: size * 1.5,
                    backgroundColor: color,
                    transform: [
                        { translateY: fallAnim },
                        { translateX: swayAnim },
                        { rotate: rotation },
                    ],
                },
            ]}
        />
    );
}

export function CelebrationModal({ visible, onDismiss, taskTitle }: CelebrationModalProps) {
    const { colors } = useTheme();
    const scaleAnim = useRef(new Animated.Value(0)).current;
    const opacityAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (visible) {
            Animated.parallel([
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    friction: 5,
                    tension: 80,
                    useNativeDriver: true,
                }),
                Animated.timing(opacityAnim, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            scaleAnim.setValue(0);
            opacityAnim.setValue(0);
        }
    }, [visible, scaleAnim, opacityAnim]);

    if (!visible) return null;

    const confettiPieces = Array.from({ length: 40 }, (_, i) => ({
        id: i,
        delay: Math.random() * 500,
        startX: Math.random() * width,
    }));

    return (
        <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
            {confettiPieces.map((piece) => (
                <ConfettiPiece key={piece.id} delay={piece.delay} startX={piece.startX} />
            ))}

            <Animated.View
                style={[
                    styles.cardContainer,
                    {
                        opacity: opacityAnim,
                        transform: [{ scale: scaleAnim }],
                    },
                ]}
            >
                <LinearGradient
                    colors={[colors.surface, colors.background]}
                    style={styles.card}
                >
                    <Text style={styles.emoji}>🎉</Text>
                    <Text style={[styles.title, { color: colors.text }]}>Session Complete!</Text>
                    <Text style={[styles.subtitle, { color: colors.accent }]}>
                        {taskTitle
                            ? `You completed: "${taskTitle}"`
                            : 'Great job completing your task!'}
                    </Text>
                    <Text style={[styles.message, { color: colors.textSecondary }]}>
                        Your coach is ready for a new conversation whenever you need guidance.
                    </Text>

                    <Pressable style={styles.continueButton} onPress={onDismiss}>
                        <LinearGradient
                            colors={[colors.accent, colors.accentDark]}
                            style={styles.continueGradient}
                        >
                            <Text style={[styles.continueText, { color: colors.textInverse }]}>Continue</Text>
                        </LinearGradient>
                    </Pressable>
                </LinearGradient>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
    },
    confetti: {
        position: 'absolute',
        top: 0,
        borderRadius: 2,
    },
    cardContainer: {
        width: width * 0.85,
        maxWidth: 340,
    },
    card: {
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
        elevation: 10,
    },
    emoji: {
        fontSize: 64,
        marginBottom: 16,
    },
    title: {
        fontSize: 24,
        fontWeight: '700' as const,
        color: Colors.text,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 15,
        color: Colors.accent,
        textAlign: 'center',
        marginBottom: 12,
        fontWeight: '500' as const,
    },
    message: {
        fontSize: 14,
        color: Colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
        marginBottom: 24,
    },
    continueButton: {
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
    },
    continueGradient: {
        paddingVertical: 14,
        alignItems: 'center',
    },
    continueText: {
        fontSize: 16,
        fontWeight: '600' as const,
        color: Colors.textInverse,
    },
});
