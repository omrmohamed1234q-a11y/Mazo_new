import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Animated,
  Platform,
  Text,
} from 'react-native';
import { Mic, MicOff, Loader, Lock } from 'lucide-react-native';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useTheme } from '@/providers/ThemeProvider';

interface VoiceButtonProps {
  onTranscription: (text: string) => void;
  onRecordingStart?: () => void;
  onRecordingEnd?: () => void;
  disabled?: boolean;
  size?: 'small' | 'large';
  isPro?: boolean;
  onUpgradePress?: () => void;
}

export const VoiceButton: React.FC<VoiceButtonProps> = ({
  onTranscription,
  onRecordingStart,
  onRecordingEnd,
  disabled = false,
  size = 'large',
  isPro = true,
  onUpgradePress,
}) => {
  const { colors } = useTheme();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const startPulse = useCallback(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const stopPulse = useCallback(() => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  }, [pulseAnim]);

  const startRecordingNative = async () => {
    try {
      console.log('Requesting permissions...');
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
          outputFormat: 4, // MPEG_4
          audioEncoder: 3, // AAC
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.wav',
          outputFormat: 1819304813, // LinearPCM
          audioQuality: 127, // Max quality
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
      startPulse();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onRecordingStart?.();
      console.log('Recording started');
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
      startPulse();
      onRecordingStart?.();
      console.log('Web recording started');
    } catch (error) {
      console.log('Error starting web recording:', error);
    }
  };

  const stopRecordingNative = async () => {
    try {
      if (!recordingRef.current) return;

      console.log('Stopping recording...');
      stopPulse();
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

      stopPulse();
      setIsRecording(false);
      setIsProcessing(true);
      onRecordingEnd?.();

      const mediaRecorder = mediaRecorderRef.current;

      await new Promise<void>((resolve) => {
        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          await transcribeAudioWeb(audioBlob);

          const stream = mediaRecorder.stream;
          stream.getTracks().forEach(track => track.stop());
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
      console.log('Transcription result:', result);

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
      console.log('Transcription result:', result);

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

    // Gate voice input for Pro users only
    if (!isPro) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onUpgradePress?.();
      return;
    }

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

  const buttonSize = size === 'large' ? 80 : 48;
  const iconSize = size === 'large' ? 32 : 20;

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.pulseRing,
          {
            width: buttonSize + 24,
            height: buttonSize + 24,
            borderRadius: (buttonSize + 24) / 2,
            transform: [{ scale: pulseAnim }],
            opacity: isRecording ? 0.3 : 0,
            backgroundColor: colors.error,
          },
        ]}
      />
      <Pressable
        onPress={handlePress}
        disabled={disabled || isProcessing}
        style={({ pressed }) => [
          styles.button,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: buttonSize / 2,
            backgroundColor: !isPro
              ? colors.textTertiary
              : isRecording
                ? colors.error
                : colors.accent,
            opacity: pressed ? 0.8 : 1,
          },
          disabled && styles.disabled,
        ]}
      >
        {isProcessing ? (
          <Loader size={iconSize} color={colors.textInverse} />
        ) : !isPro ? (
          <Lock size={iconSize} color={colors.textInverse} />
        ) : isRecording ? (
          <MicOff size={iconSize} color={colors.textInverse} />
        ) : (
          <Mic size={iconSize} color={colors.textInverse} />
        )}
      </Pressable>
      {size === 'large' && (
        <Text style={[styles.hint, { color: colors.textSecondary }]}>
          {!isPro
            ? 'Pro feature'
            : isProcessing
              ? 'Processing...'
              : isRecording
                ? 'Tap to stop'
                : 'Tap to speak'}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    backgroundColor: Colors.error,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  disabled: {
    opacity: 0.5,
  },
  hint: {
    marginTop: 12,
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
});
