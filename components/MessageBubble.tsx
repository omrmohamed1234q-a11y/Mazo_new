import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Pressable } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/providers/ThemeProvider';
import { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
  coachName?: string;
}

const MessageBubbleComponent: React.FC<MessageBubbleProps> = ({
  message,
  coachName,
}) => {
  const isUser = message.role === 'user';
  const { colors } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(isUser ? 12 : -12)).current;
  const [showCopied, setShowCopied] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 10,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleLongPress = useCallback(async () => {
    await Clipboard.setStringAsync(message.content);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowCopied(true);
    setTimeout(() => setShowCopied(false), 1200);
  }, [message.content]);

  return (
    <Animated.View
      style={[
        styles.container,
        isUser ? styles.userContainer : styles.coachContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
      testID={`message-${message.id}`}
    >
      {!isUser && coachName && (
        <Text style={[styles.coachLabel, { color: colors.textTertiary }]}>{coachName}</Text>
      )}
      <Pressable onLongPress={handleLongPress}>
        <View style={[
          styles.bubble,
          isUser
            ? [styles.userBubble, { backgroundColor: colors.userBubble }]
            : [styles.coachBubble, { backgroundColor: colors.coachBubble }],
        ]}>
          <Text style={[
            styles.text,
            isUser
              ? { color: colors.textInverse }
              : { color: colors.text },
          ]}>
            {message.content}
          </Text>
        </View>
      </Pressable>
      {showCopied && (
        <View style={[styles.copiedToast, { backgroundColor: colors.surface }]}>
          <Text style={[styles.copiedText, { color: colors.textSecondary }]}>Copied</Text>
        </View>
      )}
    </Animated.View>
  );
};

export const MessageBubble = React.memo(MessageBubbleComponent);

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    paddingHorizontal: 16,
  },
  userContainer: {
    alignItems: 'flex-end',
  },
  coachContainer: {
    alignItems: 'flex-start',
  },
  coachLabel: {
    fontSize: 11,
    marginBottom: 3,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '600' as const,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 18,
  },
  userBubble: {
    borderBottomRightRadius: 6,
  },
  coachBubble: {
    borderBottomLeftRadius: 6,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  copiedToast: {
    marginTop: 4,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
  },
  copiedText: {
    fontSize: 11,
    fontWeight: '500' as const,
  },
});
