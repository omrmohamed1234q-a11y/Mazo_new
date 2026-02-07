import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUp } from 'lucide-react-native';
import { AIFace } from '@/components/AIFace';
import { useTheme } from '@/providers/ThemeProvider';

const MESSAGES = [
  { text: "Hey, I'm Mazo", delay: 400, bold: true },
  { text: "Your pocket coach", delay: 2200, bold: false },
  { text: "Tell me what's on your mind", delay: 3800, bold: false },
];

const TYPE_SPEED = 30;

export default function MazoIntroScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [visibleMessages, setVisibleMessages] = useState<string[]>([]);
  const [currentTypingIndex, setCurrentTypingIndex] = useState(-1);
  const [typedText, setTypedText] = useState('');
  const [inputText, setInputText] = useState('');
  const [allMessagesShown, setAllMessagesShown] = useState(false);

  const faceScale = useRef(new Animated.Value(0.3)).current;
  const faceOpacity = useRef(new Animated.Value(0)).current;
  const skipOpacity = useRef(new Animated.Value(0)).current;
  const inputAreaOpacity = useRef(new Animated.Value(0)).current;
  const inputAreaTranslateY = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(faceScale, {
        toValue: 1,
        tension: 40,
        friction: 6,
        useNativeDriver: true,
      }),
      Animated.timing(faceOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    setTimeout(() => {
      Animated.timing(skipOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, 2000);

    MESSAGES.forEach((msg, index) => {
      setTimeout(() => {
        setCurrentTypingIndex(index);
      }, msg.delay);
    });

    setTimeout(() => {
      setAllMessagesShown(true);
      Animated.parallel([
        Animated.timing(inputAreaOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(inputAreaTranslateY, {
          toValue: 0,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
      ]).start();
    }, 5200);
  }, []);

  useEffect(() => {
    if (currentTypingIndex < 0) return;

    const message = MESSAGES[currentTypingIndex];
    let charIndex = 0;
    setTypedText('');

    const interval = setInterval(() => {
      charIndex++;
      if (charIndex <= message.text.length) {
        setTypedText(message.text.substring(0, charIndex));
      } else {
        clearInterval(interval);
        setVisibleMessages(prev => [...prev, message.text]);
        setTypedText('');
      }
    }, TYPE_SPEED);

    return () => clearInterval(interval);
  }, [currentTypingIndex]);

  const handleSkip = useCallback(() => {
    router.replace('/first-launch');
  }, [router]);

  const handleSend = useCallback(() => {
    const trimmed = inputText.trim();
    if (!trimmed) return;
    router.replace({ pathname: '/first-launch', params: { initialMessage: trimmed } });
  }, [inputText, router]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[styles.skipContainer, { opacity: skipOpacity }]}>
          <Pressable onPress={handleSkip} style={styles.skipButton}>
            <Text style={[styles.skipText, { color: colors.textTertiary }]}>Skip</Text>
          </Pressable>
        </Animated.View>

        <View style={styles.content}>
          <Animated.View style={[styles.faceContainer, { opacity: faceOpacity, transform: [{ scale: faceScale }] }]}>
            <AIFace expression="happy" size={160} />
          </Animated.View>

          <View style={styles.messagesContainer}>
            {visibleMessages.map((msg, index) => (
              <Text
                key={index}
                style={[
                  styles.message,
                  { color: colors.text },
                  index === 0 && styles.messageBold,
                ]}
              >
                {msg}
              </Text>
            ))}
            {typedText.length > 0 && (
              <Text
                style={[
                  styles.message,
                  { color: colors.text },
                  currentTypingIndex === 0 && styles.messageBold,
                ]}
              >
                {typedText}
                <Text style={[styles.cursor, { color: colors.accent }]}>|</Text>
              </Text>
            )}
          </View>
        </View>

        {allMessagesShown && (
          <Animated.View
            style={[
              styles.inputArea,
              {
                opacity: inputAreaOpacity,
                transform: [{ translateY: inputAreaTranslateY }],
              },
            ]}
          >
            <View style={[styles.inputRow, { backgroundColor: colors.surface }]}>
              <TextInput
                style={[styles.textInput, { color: colors.text }]}
                placeholder="Say anything..."
                placeholderTextColor={colors.textTertiary}
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={handleSend}
                returnKeyType="send"
                autoFocus
              />
              <Pressable
                onPress={handleSend}
                style={[
                  styles.sendButton,
                  { backgroundColor: colors.border },
                  inputText.trim().length > 0 && { backgroundColor: colors.text },
                ]}
              >
                <ArrowUp size={18} color={inputText.trim().length > 0 ? colors.background : colors.textTertiary} />
              </Pressable>
            </View>
            <Text style={[styles.hintText, { color: colors.textTertiary }]}>or skip to choose a coach</Text>
          </Animated.View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
  },
  skipContainer: {
    position: 'absolute',
    top: 8,
    right: 20,
    zIndex: 10,
  },
  skipButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  skipText: {
    fontSize: 15,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    marginTop: -40,
  },
  faceContainer: {
    marginBottom: 48,
  },
  messagesContainer: {
    alignItems: 'center',
    minHeight: 120,
  },
  message: {
    fontSize: 26,
    textAlign: 'center',
    marginBottom: 10,
    lineHeight: 34,
    letterSpacing: -0.3,
  },
  messageBold: {
    fontWeight: '700',
    fontSize: 30,
    lineHeight: 38,
  },
  cursor: {
    fontWeight: '300',
  },
  inputArea: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 28,
    paddingLeft: 20,
    paddingRight: 6,
    paddingVertical: 6,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 12,
    lineHeight: 22,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    textAlign: 'center',
    fontSize: 13,
    marginTop: 12,
    fontWeight: '400',
  },
});
