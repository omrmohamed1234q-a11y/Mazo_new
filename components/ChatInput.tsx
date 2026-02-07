import React, { useState, useRef, useCallback } from 'react';
import { View, TextInput, StyleSheet, Pressable, Keyboard, Animated } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AIFace, FaceExpression } from '@/components/AIFace';
import { useTheme } from '@/providers/ThemeProvider';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
  faceExpression?: FaceExpression;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  disabled = false,
  placeholder = 'Message...',
  faceExpression = 'idle',
}) => {
  const [text, setText] = useState('');
  const { colors } = useTheme();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleSend = useCallback(() => {
    const trimmed = text.trim();
    if (trimmed && !disabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.85,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          useNativeDriver: true,
        }),
      ]).start();
      onSend(trimmed);
      setText('');
      Keyboard.dismiss();
    }
  }, [text, disabled, onSend, scaleAnim]);

  const handlePressIn = useCallback(() => {
    Animated.timing(scaleAnim, {
      toValue: 0.88,
      duration: 100,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  }, [scaleAnim]);

  const canSend = text.trim().length > 0 && !disabled;
  const activeExpression: FaceExpression = canSend ? 'listening' : faceExpression;

  return (
    <View style={styles.container}>
      <View style={[styles.inputWrapper, { backgroundColor: colors.surface }]}>
        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={text}
          onChangeText={setText}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          multiline
          maxLength={2000}
          editable={!disabled}
          testID="chat-input"
        />
        <Pressable
          onPress={handleSend}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={!canSend}
          testID="send-button"
          style={styles.mazoButtonWrap}
        >
          <Animated.View
            style={[
              styles.mazoButton,
              { transform: [{ scale: scaleAnim }] },
              !canSend && styles.mazoButtonInactive,
            ]}
          >
            <AIFace
              expression={activeExpression}
              size={44}
            />
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 28,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    maxHeight: 100,
    paddingVertical: 10,
    lineHeight: 20,
  },
  mazoButtonWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  mazoButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mazoButtonInactive: {
    opacity: 0.55,
  },
});
