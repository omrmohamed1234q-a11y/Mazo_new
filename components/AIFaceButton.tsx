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
import Svg, { Path, Defs, RadialGradient, Stop, Circle as SvgCircle } from 'react-native-svg';
import { Mic } from 'lucide-react-native';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useTheme } from '@/providers/ThemeProvider';

type FaceExpression = 'idle' | 'listening' | 'thinking' | 'happy';

interface AIFaceButtonProps {
  onTranscription: (text: string) => void;
  onRecordingStart?: () => void;
  onRecordingEnd?: () => void;
  disabled?: boolean;
  size?: number;
  showHint?: boolean;
}

export function AIFaceButton({
  onTranscription,
  onRecordingStart,
  onRecordingEnd,
  disabled = false,
  size = 120,
  showHint = true,
}: AIFaceButtonProps) {
  const { colors } = useTheme();
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const recordingRef = useRef<Audio.Recording | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ring1Anim = useRef(new Animated.Value(0)).current;
  const ring2Anim = useRef(new Animated.Value(0)).current;
  const ring3Anim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const eyeLeftAnim = useRef(new Animated.Value(0)).current;
  const eyeRightAnim = useRef(new Animated.Value(0)).current;
  const browLeftAnim = useRef(new Animated.Value(0)).current;
  const browRightAnim = useRef(new Animated.Value(0)).current;
  const mouthAnim = useRef(new Animated.Value(0)).current;
  const blinkAnim = useRef(new Animated.Value(1)).current;
  const micIconAnim = useRef(new Animated.Value(1)).current;
  const pressAnim = useRef(new Animated.Value(1)).current;
  const floatAnim = useRef(new Animated.Value(0)).current;

  const expression: FaceExpression = isProcessing ? 'thinking' : isRecording ? 'listening' : 'idle';

  useEffect(() => {
    const blinkLoop = () => {
      const delay = 2000 + Math.random() * 3000;
      setTimeout(() => {
        Animated.sequence([
          Animated.timing(blinkAnim, {
            toValue: 0.1,
            duration: 80,
            useNativeDriver: true,
          }),
          Animated.timing(blinkAnim, {
            toValue: 1,
            duration: 80,
            useNativeDriver: true,
          }),
        ]).start(() => blinkLoop());
      }, delay);
    };
    blinkLoop();
  }, [blinkAnim]);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(micIconAnim, {
          toValue: 0.6,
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
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -3,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 3,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [floatAnim]);

  useEffect(() => {
    if (expression === 'listening') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 400,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();

      const createRingAnimation = (anim: Animated.Value, delay: number) => {
        const animate = () => {
          anim.setValue(0);
          Animated.timing(anim, {
            toValue: 1,
            duration: 2000,
            easing: Easing.out(Easing.ease),
            useNativeDriver: true,
          }).start(() => {
            setTimeout(animate, 0);
          });
        };
        setTimeout(animate, delay);
      };

      createRingAnimation(ring1Anim, 0);
      createRingAnimation(ring2Anim, 600);
      createRingAnimation(ring3Anim, 1200);

      Animated.timing(glowAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      Animated.timing(browLeftAnim, { toValue: -3, duration: 200, useNativeDriver: true }).start();
      Animated.timing(browRightAnim, { toValue: -3, duration: 200, useNativeDriver: true }).start();
    } else if (expression === 'thinking') {
      Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(eyeLeftAnim, {
              toValue: -4,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(eyeRightAnim, {
              toValue: -4,
              duration: 600,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(eyeLeftAnim, {
              toValue: 4,
              duration: 900,
              useNativeDriver: true,
            }),
            Animated.timing(eyeRightAnim, {
              toValue: 4,
              duration: 900,
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(eyeLeftAnim, {
              toValue: 0,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(eyeRightAnim, {
              toValue: 0,
              duration: 600,
              useNativeDriver: true,
            }),
          ]),
        ])
      ).start();

      Animated.loop(
        Animated.sequence([
          Animated.timing(mouthAnim, {
            toValue: 0.3,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(mouthAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ])
      ).start();

      Animated.timing(browLeftAnim, { toValue: -4, duration: 200, useNativeDriver: true }).start();
      Animated.timing(browRightAnim, { toValue: -4, duration: 200, useNativeDriver: true }).start();
    } else {
      pulseAnim.setValue(1);
      glowAnim.setValue(0);
      ring1Anim.setValue(0);
      ring2Anim.setValue(0);
      ring3Anim.setValue(0);
      mouthAnim.setValue(0);
      browLeftAnim.setValue(0);
      browRightAnim.setValue(0);
      eyeLeftAnim.setValue(0);
      eyeRightAnim.setValue(0);
    }

    return () => {
      pulseAnim.stopAnimation();
      ring1Anim.stopAnimation();
      ring2Anim.stopAnimation();
      ring3Anim.stopAnimation();
      glowAnim.stopAnimation();
      mouthAnim.stopAnimation();
      eyeLeftAnim.stopAnimation();
      eyeRightAnim.stopAnimation();
    };
  }, [expression, pulseAnim, ring1Anim, ring2Anim, ring3Anim, glowAnim, browLeftAnim, browRightAnim, mouthAnim, eyeLeftAnim, eyeRightAnim]);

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

  const scale = size / 120;
  const eyeSpacing = 28 * scale;
  const eyeSize = 6 * scale;
  const featureColor = isRecording ? '#E85A5A' : isProcessing ? '#5A8AE8' : '#3D3D3D';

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

  const mouthScale = mouthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.3],
  });

  const accentColor = isRecording ? '#FF6B6B' : isProcessing ? '#6B9FFF' : colors.accent;

  const getGradientColors = () => {
    if (isRecording) return { light: '#FFFFFF', mid: '#FFF5F5', dark: '#FFE8E8' };
    if (isProcessing) return { light: '#FFFFFF', mid: '#F5F8FF', dark: '#E8F0FF' };
    return { light: '#FFFFFF', mid: '#F8F6F4', dark: '#E8E4E0' };
  };
  const gradientColors = getGradientColors();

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

      <Animated.View style={{ transform: [{ translateY: floatAnim }] }}>
        <View style={[styles.shadowOuter, { width: size * 1.1, height: size * 0.12, borderRadius: size * 0.5, marginTop: size + 8 }]} />
        
        <Pressable
          onPress={handlePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled || isProcessing}
          style={{ marginTop: -(size + 8 + size * 0.12) }}
        >
          <Animated.View
            style={[
              styles.faceContainer,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                transform: [{ scale: Animated.multiply(pulseAnim, pressAnim) }],
              },
              disabled && styles.disabled,
            ]}
          >
            <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
              <Defs>
                <RadialGradient id="faceGradientBtn" cx="35%" cy="30%" rx="60%" ry="60%">
                  <Stop offset="0%" stopColor={gradientColors.light} stopOpacity="1" />
                  <Stop offset="50%" stopColor={gradientColors.mid} stopOpacity="1" />
                  <Stop offset="100%" stopColor={gradientColors.dark} stopOpacity="1" />
                </RadialGradient>
                <RadialGradient id="innerShadowBtn" cx="50%" cy="80%" rx="50%" ry="30%">
                  <Stop offset="0%" stopColor="#C0B8B0" stopOpacity="0.3" />
                  <Stop offset="100%" stopColor="#C0B8B0" stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="highlightBtn" cx="30%" cy="25%" rx="30%" ry="30%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <SvgCircle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill="url(#faceGradientBtn)" />
              <SvgCircle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill="url(#innerShadowBtn)" />
              <SvgCircle cx={size / 2} cy={size / 2} r={size / 2 - 1} fill="url(#highlightBtn)" />
              {isRecording && (
                <SvgCircle 
                  cx={size / 2} 
                  cy={size / 2} 
                  r={size / 2 - 2} 
                  fill="none" 
                  stroke={accentColor} 
                  strokeWidth="3" 
                />
              )}
            </Svg>

            <View style={styles.face}>
              <View style={[styles.eyesContainer, { gap: eyeSpacing, marginBottom: 12 * scale }]}>
                <Animated.View
                  style={[
                    {
                      transform: [{ translateX: eyeLeftAnim }, { scaleY: blinkAnim }],
                    },
                  ]}
                >
                  <View
                    style={{
                      width: eyeSize,
                      height: eyeSize,
                      borderRadius: eyeSize / 2,
                      backgroundColor: featureColor,
                    }}
                  />
                </Animated.View>
                <Animated.View
                  style={[
                    {
                      transform: [{ translateX: eyeRightAnim }, { scaleY: blinkAnim }],
                    },
                  ]}
                >
                  <View
                    style={{
                      width: eyeSize,
                      height: eyeSize,
                      borderRadius: eyeSize / 2,
                      backgroundColor: featureColor,
                    }}
                  />
                </Animated.View>
              </View>

              <Animated.View
                style={[
                  {
                    transform: [{ scaleY: mouthScale }],
                  },
                ]}
              >
                <Svg width={28 * scale} height={14 * scale}>
                  <Path
                    d={`M 2 2 Q ${14 * scale} ${14 * scale} ${26 * scale} 2`}
                    stroke={featureColor}
                    strokeWidth={2 * scale}
                    strokeLinecap="round"
                    fill="none"
                  />
                </Svg>
              </Animated.View>
            </View>

            {!isRecording && !isProcessing && (
              <Animated.View
                style={[
                  styles.micOverlay,
                  {
                    opacity: micIconAnim,
                  },
                ]}
              >
                <View style={styles.micBadge}>
                  <Mic size={12 * scale} color="#666" />
                </View>
              </Animated.View>
            )}
          </Animated.View>
        </Pressable>
      </Animated.View>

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
  shadowOuter: {
    backgroundColor: 'rgba(0,0,0,0.06)',
    alignSelf: 'center',
  },
  faceContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#8B7E74',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  eyesContainer: {
    flexDirection: 'row',
  },
  micOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 10,
  },
  micBadge: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 12,
    padding: 4,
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
