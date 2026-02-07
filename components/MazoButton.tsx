import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
  Text,
  Easing,
} from 'react-native';

import { Mic } from 'lucide-react-native';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import { MazoCharacter } from './MazoCharacter';
import { MazoConfig, MazoState } from '@/types';
import { getMazoConfigForCoach, STATE_COLORS } from '@/constants/mazo';
import Colors from '@/constants/colors';
import { useTheme } from '@/providers/ThemeProvider';

interface MazoButtonProps {
  onTranscription: (text: string) => void;
  onRecordingStart?: () => void;
  onRecordingEnd?: () => void;
  disabled?: boolean;
  size?: number;
  showHint?: boolean;
  coachId?: string;
  coachTone?: string;
  customConfig?: MazoConfig;
  externalState?: MazoState;
  showAccessory?: boolean;
}

export function MazoButton({
  onTranscription,
  onRecordingStart,
  onRecordingEnd,
  disabled = false,
  size = 120,
  showHint = true,
  coachId,
  coachTone,
  customConfig,
  externalState,
  showAccessory = true,
}: MazoButtonProps) {
  const { colors } = useTheme();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const ring1Anim = useRef(new Animated.Value(0)).current;
  const ring2Anim = useRef(new Animated.Value(0)).current;
  const ring3Anim = useRef(new Animated.Value(0)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  const micIconAnim = useRef(new Animated.Value(1)).current;

  const mazoConfig = customConfig || getMazoConfigForCoach(coachId || '', coachTone);
  
  const getState = (): MazoState => {
    if (externalState) return externalState;
    if (isProcessing) return 'thinking';
    if (isRecording) return 'listening';
    return 'idle';
  };

  const currentState = getState();
  const accentColor = STATE_COLORS[currentState] || mazoConfig.accentColor || colors.accent;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(micIconAnim, {
          toValue: 0.5,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(micIconAnim, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [micIconAnim]);

  useEffect(() => {
    if (isRecording) {
      const createRingAnimation = (anim: Animated.Value, delay: number) => {
        const animate = () => {
          anim.setValue(0);
          Animated.timing(anim, {
            toValue: 1,
            duration: 2000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }).start(() => {
            if (isRecording) {
              setTimeout(animate, 0);
            }
          });
        };
        setTimeout(animate, delay);
      };

      createRingAnimation(ring1Anim, 0);
      createRingAnimation(ring2Anim, 600);
      createRingAnimation(ring3Anim, 1200);
    } else {
      ring1Anim.setValue(0);
      ring2Anim.setValue(0);
      ring3Anim.setValue(0);
    }

    return () => {
      ring1Anim.stopAnimation();
      ring2Anim.stopAnimation();
      ring3Anim.stopAnimation();
    };
  }, [isRecording, ring1Anim, ring2Anim, ring3Anim]);

  const startRecordingNative = async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) {
        console.log('Permission denied');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: {
          extension: '.m4a',
          outputFormat: 4,
          audioEncoder: 3,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.wav',
          outputFormat: 1819304813,
          audioQuality: 127,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {},
      });

      await recording.startAsync();
      recordingRef.current = recording;
      setIsRecording(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onRecordingStart?.();
    } catch (error) {
      console.log('Error starting recording:', error);
    }
  };

  const startRecordingWeb = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      onRecordingStart?.();
    } catch (error) {
      console.log('Error starting web recording:', error);
    }
  };

  const stopRecordingNative = async () => {
    try {
      if (!recordingRef.current) return;

      setIsRecording(false);
      setIsProcessing(true);
      onRecordingEnd?.();

      await recordingRef.current.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (uri) {
        await transcribeAudio(uri);
      }
    } catch (error) {
      console.log('Error stopping recording:', error);
      setIsProcessing(false);
    }
  };

  const stopRecordingWeb = async () => {
    try {
      if (!mediaRecorderRef.current) return;

      setIsRecording(false);
      setIsProcessing(true);
      onRecordingEnd?.();

      const mediaRecorder = mediaRecorderRef.current;

      await new Promise<void>((resolve) => {
        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          await transcribeAudioWeb(audioBlob);

          const stream = mediaRecorder.stream;
          stream.getTracks().forEach((track) => track.stop());
          resolve();
        };
        mediaRecorder.stop();
      });

      mediaRecorderRef.current = null;
    } catch (error) {
      console.log('Error stopping web recording:', error);
      setIsProcessing(false);
    }
  };

  const transcribeAudio = async (uri: string) => {
    try {
      const uriParts = uri.split('.');
      const fileType = uriParts[uriParts.length - 1];

      const formData = new FormData();
      const audioFile = {
        uri,
        name: `recording.${fileType}`,
        type: `audio/${fileType}`,
      };
      formData.append('audio', audioFile as unknown as Blob);

      const response = await fetch('https://toolkit.rork.com/stt/transcribe/', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.text) {
        onTranscription(result.text);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    } catch (error) {
      console.log('Error transcribing audio:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const transcribeAudioWeb = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.webm');

      const response = await fetch('https://toolkit.rork.com/stt/transcribe/', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (result.text) {
        onTranscription(result.text);
      }
    } catch (error) {
      console.log('Error transcribing audio:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePress = async () => {
    if (disabled || isProcessing) return;

    if (isRecording) {
      if (Platform.OS === 'web') {
        await stopRecordingWeb();
      } else {
        await stopRecordingNative();
      }
    } else {
      if (Platform.OS === 'web') {
        await startRecordingWeb();
      } else {
        await startRecordingNative();
      }
    }
  };

  const handlePressIn = useCallback(() => {
    Animated.spring(pressAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  }, [pressAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  }, [pressAnim]);

  const ringScale1 = ring1Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.2],
  });
  const ringOpacity1 = ring1Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 0.25, 0],
  });
  const ringScale2 = ring2Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.2],
  });
  const ringOpacity2 = ring2Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 0.25, 0],
  });
  const ringScale3 = ring3Anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.2],
  });
  const ringOpacity3 = ring3Anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.5, 0.25, 0],
  });

  const scale = size / 120;

  return (
    <View style={styles.container}>
      {isRecording && (
        <>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: accentColor,
                transform: [{ scale: ringScale1 }],
                opacity: ringOpacity1,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulseRing,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: accentColor,
                transform: [{ scale: ringScale2 }],
                opacity: ringOpacity2,
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulseRing,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: accentColor,
                transform: [{ scale: ringScale3 }],
                opacity: ringOpacity3,
              },
            ]}
          />
        </>
      )}

      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || isProcessing}
      >
        <Animated.View
          style={[
            { transform: [{ scale: pressAnim }] },
            disabled && styles.disabled,
          ]}
        >
          <MazoCharacter
            config={mazoConfig}
            state={currentState}
            size={size}
            showAccessory={showAccessory}
          />

          {currentState === 'idle' && (
            <Animated.View
              style={[
                styles.micOverlay,
                {
                  opacity: micIconAnim,
                  right: 8 * scale,
                  bottom: 8 * scale,
                },
              ]}
            >
              <View style={[styles.micBadge, { padding: 4 * scale, borderRadius: 12 * scale }]}>
                <Mic size={12 * scale} color="#666" />
              </View>
            </Animated.View>
          )}
        </Animated.View>
      </Pressable>

      {showHint && (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {isProcessing
            ? 'Processing...'
            : isRecording
            ? 'Tap to stop'
            : 'Tap to speak'}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  micOverlay: {
    position: 'absolute',
  },
  micBadge: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  disabled: {
    opacity: 0.5,
  },
  hint: {
    marginTop: 20,
    fontSize: 15,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
});
