import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Animated,
    Pressable,
    Modal,
    Dimensions,
} from 'react-native';
import { ArrowRight, Zap, CheckCircle } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/providers/ThemeProvider';
import { AIFace } from '@/components/AIFace';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ExitCardProps {
    visible: boolean;
    actionTitle: string;
    onDismiss: () => void;
}

export const ExitCard: React.FC<ExitCardProps> = ({ visible, actionTitle, onDismiss }) => {
    const { colors } = useTheme();
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;

    useEffect(() => {
        if (visible) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
                Animated.spring(slideAnim, {
                    toValue: 0,
                    friction: 8,
                    tension: 40,
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
            ]).start();
        } else {
            fadeAnim.setValue(0);
            slideAnim.setValue(50);
            scaleAnim.setValue(0.9);
        }
    }, [visible, fadeAnim, slideAnim, scaleAnim]);

    const handleDismiss = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onDismiss();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
        >
            <View style={styles.overlay}>
                <Animated.View
                    style={[
                        styles.container,
                        {
                            backgroundColor: colors.surface,
                            borderColor: colors.accent,
                            shadowColor: colors.accent,
                            opacity: fadeAnim,
                            transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
                        },
                    ]}
                >
                    <View style={styles.iconContainer}>
                        <LinearGradient
                            colors={['rgba(212, 165, 116, 0.2)', 'rgba(212, 165, 116, 0.05)']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={styles.gradientBackground}
                        >
                            <AIFace expression="proud" size={80} />
                        </LinearGradient>
                    </View>

                    <View style={styles.sessionCompleteContainer}>
                        <CheckCircle size={16} color={colors.accent} />
                        <Text style={[styles.sessionCompleteText, { color: colors.accent }]}>Session complete</Text>
                    </View>

                    <Text style={[styles.title, { color: colors.text }]}>Put the Phone Down</Text>
                    <Text style={[styles.subtitle, { color: colors.textSecondary }]}>You've got this. Now go act.</Text>

                    <View style={[styles.actionRow, { backgroundColor: colors.accentLight }]}>
                        <Zap size={18} color={colors.accent} />
                        <Text style={[styles.actionText, { color: colors.accent }]} numberOfLines={2}>
                            {actionTitle}
                        </Text>
                    </View>

                    <Text style={[styles.message, { color: colors.textSecondary }]}>
                        Close this app and take action now. Come back when you're done.
                    </Text>

                    <Pressable
                        style={({ pressed }) => [
                            styles.goButton,
                            { backgroundColor: colors.accent },
                            pressed && styles.goButtonPressed,
                        ]}
                        onPress={handleDismiss}
                    >
                        <Text style={styles.goButtonText}>Go Do It</Text>
                        <ArrowRight size={20} color="#FFFFFF" />
                    </Pressable>
                </Animated.View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    container: {
        borderRadius: 24,
        padding: 32,
        alignItems: 'center',
        width: '100%',
        maxWidth: 360,
        borderWidth: 2,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 24,
        elevation: 10,
    },
    iconContainer: {
        marginBottom: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    gradientBackground: {
        width: 120,
        height: 120,
        borderRadius: 60,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sessionCompleteContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 12,
    },
    sessionCompleteText: {
        fontSize: 12,
        fontWeight: '600' as const,
        letterSpacing: 0.5,
    },
    title: {
        fontSize: 28,
        fontWeight: '700' as const,
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 16,
        marginBottom: 20,
        textAlign: 'center',
    },
    actionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 16,
        marginBottom: 16,
        maxWidth: '100%',
    },
    actionText: {
        fontSize: 15,
        fontWeight: '700' as const,
        flex: 1,
    },
    message: {
        fontSize: 15,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    goButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
        paddingHorizontal: 40,
        borderRadius: 16,
        gap: 10,
        width: '100%',
    },
    goButtonPressed: {
        opacity: 0.9,
        transform: [{ scale: 0.98 }],
    },
    goButtonText: {
        fontSize: 18,
        fontWeight: '700' as const,
        color: '#FFFFFF',
    },
});
