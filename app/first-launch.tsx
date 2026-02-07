import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  Easing,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Bookmark, ListChecks, Sparkles, Check, X, ArrowUp, MessageSquare, Wand2, Users, ChevronRight, Mic, Heart, MessageCircle, Target, Zap, Smile, Brain, TrendingUp } from 'lucide-react-native';
import { generateText } from '@rork-ai/toolkit-sdk';
import { LoadingDots } from '@/components/LoadingDots';
import { AIFace } from '@/components/AIFace';
import { useTheme } from '@/providers/ThemeProvider';
import { VoiceButton } from '@/components/VoiceButton';
import { useApp } from '@/providers/AppProvider';
import Colors from '@/constants/colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ActionButton {
  id: string;
  label: string;
  icon: React.ReactNode;
  action: () => void;
}

interface ExtractedInsight {
  type: 'goal' | 'preference' | 'focus' | 'next_step';
  value: string;
}

interface SuggestionChip {
  id: string;
  text: string;
  hasArrow?: boolean;
  hasSparkle?: boolean;
  color: 'lavender' | 'mint' | 'peach';
}

const SUGGESTION_CHIPS: SuggestionChip[] = [
  { id: '1', text: 'Help me set a clear goal', hasArrow: true, color: 'lavender' },
  { id: '2', text: 'I need to make a decision', hasArrow: true, color: 'mint' },
  { id: '3', text: 'Break down my overwhelm', color: 'peach' },
  { id: '4', text: 'Build a better habit', hasArrow: true, color: 'lavender' },
  { id: '5', text: 'Plan my next steps', hasSparkle: true, color: 'mint' },
];

// Predefined values for interactive chip selection
interface ValueChip {
  id: string;
  label: string;
  icon: string;
  color: string;
}

const PREDEFINED_VALUES: ValueChip[] = [
  { id: 'growth', label: 'Growth', icon: '🌱', color: '#10B981' },
  { id: 'creativity', label: 'Creativity', icon: '💡', color: '#F59E0B' },
  { id: 'family', label: 'Family', icon: '❤️', color: '#EF4444' },
  { id: 'freedom', label: 'Freedom', icon: '🦋', color: '#6366F1' },
  { id: 'health', label: 'Health', icon: '💪', color: '#14B8A6' },
  { id: 'success', label: 'Success', icon: '🏆', color: '#F97316' },
  { id: 'balance', label: 'Balance', icon: '⚖️', color: '#8B5CF6' },
  { id: 'learning', label: 'Learning', icon: '📚', color: '#3B82F6' },
  { id: 'connection', label: 'Connection', icon: '🤝', color: '#EC4899' },
  { id: 'purpose', label: 'Purpose', icon: '🎯', color: '#7C3AED' },
  { id: 'adventure', label: 'Adventure', icon: '🚀', color: '#06B6D4' },
  { id: 'peace', label: 'Peace', icon: '🕊️', color: '#64748B' },
];

// Personality traits for custom coach
interface PersonalityTrait {
  id: string;
  label: string;
  iconType: 'trending' | 'zap' | 'smile' | 'brain';
  description: string;
  expression: 'encouraging' | 'focused' | 'happy' | 'curious';
  color: string;
}

const PERSONALITY_TRAITS: PersonalityTrait[] = [
  { id: 'encouraging', label: 'Encouraging', iconType: 'trending', description: 'Motivating & supportive', expression: 'encouraging', color: '#10B981' },
  { id: 'challenging', label: 'Challenging', iconType: 'zap', description: 'Pushes you harder', expression: 'focused', color: '#F59E0B' },
  { id: 'humorous', label: 'Humorous', iconType: 'smile', description: 'Light & fun approach', expression: 'happy', color: '#8B5CF6' },
  { id: 'thoughtful', label: 'Thoughtful', iconType: 'brain', description: 'Deep & reflective', expression: 'curious', color: '#3B82F6' },
];

type ScreenState = 'intro' | 'who-am-i' | 'choice' | 'chat' | 'create-coach';

export default function FirstLaunchScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { state, updateUserContext, updateMemory, completeOnboarding, selectCoach, addCustomCoach } = useApp();

  const [textInput, setTextInput] = useState('');
  const [userMessage, setUserMessage] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [actionButtons, setActionButtons] = useState<ActionButton[]>([]);
  const [extractedInsight, setExtractedInsight] = useState<ExtractedInsight | null>(null);
  const [microWin, setMicroWin] = useState<string | null>(null);
  const [showMemoryPrompt, setShowMemoryPrompt] = useState(false);
  const [showPersonalizationPrompt, setShowPersonalizationPrompt] = useState(false);
  const [inferredPreference, setInferredPreference] = useState<string | null>(null);
  const [screenState, setScreenState] = useState<ScreenState>('intro');
  const [isLoading, setIsLoading] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);

  const [customCoachName, setCustomCoachName] = useState('');
  const [customCoachFocus, setCustomCoachFocus] = useState('');
  const [customCoachTone, setCustomCoachTone] = useState<'calm' | 'direct' | 'warm' | 'wise'>('calm');
  const [customCoachPersonality, setCustomCoachPersonality] = useState<string[]>([]);
  const [mazoPreviewExpression, setMazoPreviewExpression] = useState<'encouraging' | 'focused' | 'happy' | 'curious'>('happy');

  // Who Am I context - now using chip selection
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const [customValueInput, setCustomValueInput] = useState('');
  const [showCustomValueInput, setShowCustomValueInput] = useState(false);
  const [userBeliefs, setUserBeliefs] = useState('');
  const [currentProjects, setCurrentProjects] = useState('');

  // Animation refs for value chips
  const chipAnimations = useRef<{ [key: string]: Animated.Value }>({}).current;
  const getChipAnimation = (id: string) => {
    if (!chipAnimations[id]) {
      chipAnimations[id] = new Animated.Value(1);
    }
    return chipAnimations[id];
  };

  const handleValueToggle = useCallback((valueId: string) => {
    const anim = getChipAnimation(valueId);

    // Bounce animation
    Animated.sequence([
      Animated.timing(anim, {
        toValue: 0.9,
        duration: 100,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(anim, {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();

    setSelectedValues(prev => {
      if (prev.includes(valueId)) {
        return prev.filter(v => v !== valueId);
      }
      if (prev.length >= 5) {
        return prev; // Max 5 values
      }
      return [...prev, valueId];
    });
  }, []);

  const handleAddCustomValue = useCallback(() => {
    if (customValueInput.trim() && selectedValues.length < 5) {
      const customId = `custom-${Date.now()}`;
      setSelectedValues(prev => [...prev, customId]);
      // Store the custom value label (we'll need to handle this separately)
      setCustomValueInput('');
      setShowCustomValueInput(false);
    }
  }, [customValueInput, selectedValues.length]);

  const responseAnim = useRef(new Animated.Value(0)).current;
  const actionsAnim = useRef(new Animated.Value(0)).current;
  const memoryPromptAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(0)).current;
  const choiceAnim = useRef(new Animated.Value(0)).current;

  // Get initial message from mazo-intro if provided
  const { initialMessage } = useLocalSearchParams<{ initialMessage?: string }>();

  // Auto-trigger chat if coming from mazo-intro with a message
  useEffect(() => {
    if (initialMessage && initialMessage.trim()) {
      // Skip intro screen and go directly to chat with the user's message
      setHasInteracted(true);
      setScreenState('chat');
      sendMessage(initialMessage.trim());
    }
  }, [initialMessage]);

  React.useEffect(() => {
    // Animate card in when entering screens that need the card
    if (screenState === 'intro' || screenState === 'who-am-i' || screenState === 'choice' || screenState === 'create-coach') {
      cardAnim.setValue(0);
      Animated.spring(cardAnim, {
        toValue: 1,
        tension: 50,
        friction: 9,
        useNativeDriver: true,
      }).start();
    }
  }, [screenState, cardAnim]);

  React.useEffect(() => {
    if (screenState === 'choice') {
      choiceAnim.setValue(0);
      Animated.spring(choiceAnim, {
        toValue: 1,
        tension: 50,
        friction: 9,
        useNativeDriver: true,
      }).start();
    }
  }, [screenState, choiceAnim]);

  const animateIn = useCallback((anim: Animated.Value, delay = 0) => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 400,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);

  const { mutate: sendMessage } = useMutation({
    mutationFn: async (message: string) => {
      const systemPrompt = `You are a calm, intelligent life coach. This is your first conversation with this person.

Your response should:
1. Acknowledge what they shared with genuine understanding (not generic empathy)
2. Reflect back a key insight or pattern you noticed
3. Ask ONE thoughtful follow-up question OR suggest a tiny next step

Keep your response to 2-3 sentences. Be warm but not overly enthusiastic. Be specific to what they said.

Also analyze their message and extract:
- Any goals mentioned (explicit or implicit)
- Any preferences or values revealed
- Any constraints or challenges mentioned
- A potential next step they could take

Format your analysis as JSON at the end of your response like this:
[ANALYSIS]{"goal":"...", "preference":"...", "next_step":"...", "inferred_value":"..."}[/ANALYSIS]

The inferred_value should be a personality trait or preference you noticed (e.g., "prefers structure over flexibility", "values deep work", "motivated by progress").`;

      const response = await generateText({
        messages: [
          { role: 'user', content: systemPrompt },
          { role: 'assistant', content: 'I understand. I will respond thoughtfully and include the analysis.' },
          { role: 'user', content: message },
        ],
      });

      return response;
    },
    onMutate: () => {
      setIsLoading(true);
    },
    onSettled: () => {
      setIsLoading(false);
    },
    onSuccess: (response, userMsg) => {
      let cleanResponse = response;
      let analysis: { goal?: string; preference?: string; next_step?: string; inferred_value?: string } = {};

      const analysisMatch = response.match(/\[ANALYSIS\](.*?)\[\/ANALYSIS\]/s);
      if (analysisMatch) {
        try {
          analysis = JSON.parse(analysisMatch[1]);
          cleanResponse = response.replace(/\[ANALYSIS\].*?\[\/ANALYSIS\]/s, '').trim();
        } catch {
          console.log('Failed to parse analysis');
        }
      }

      setAiResponse(cleanResponse);
      setUserMessage(userMsg);
      animateIn(responseAnim);

      const buttons: ActionButton[] = [];

      if (analysis.goal) {
        setExtractedInsight({ type: 'goal', value: analysis.goal });
        buttons.push({
          id: 'save',
          label: 'Save this',
          icon: <Bookmark size={16} color="#7C6FA0" />,
          action: () => handleSaveInsight(analysis.goal!),
        });
      }

      if (analysis.next_step) {
        setMicroWin(analysis.next_step);
        buttons.push({
          id: 'plan',
          label: 'Turn into a plan',
          icon: <ListChecks size={16} color="#7C6FA0" />,
          action: () => handleCreatePlan(analysis.next_step!),
        });
      }

      buttons.push({
        id: 'continue',
        label: 'Continue',
        icon: <Sparkles size={16} color="#7C6FA0" />,
        action: () => setScreenState('who-am-i'),
      });

      setActionButtons(buttons.slice(0, 3));

      setTimeout(() => {
        animateIn(actionsAnim);
      }, 600);

      if (analysis.goal || analysis.preference) {
        setTimeout(() => {
          setShowMemoryPrompt(true);
          animateIn(memoryPromptAnim);
        }, 1200);
      }

      if (analysis.inferred_value) {
        setInferredPreference(analysis.inferred_value);
        setTimeout(() => {
          setShowPersonalizationPrompt(true);
        }, 2000);
      }
    },
  });

  const handleSuggestionPress = useCallback((suggestion: SuggestionChip) => {
    setHasInteracted(true);
    setScreenState('chat');
    sendMessage(suggestion.text);
  }, [sendMessage]);

  const handleTextSubmit = useCallback(() => {
    if (textInput.trim()) {
      setHasInteracted(true);
      setScreenState('chat');
      sendMessage(textInput.trim());
      setTextInput('');
    }
  }, [textInput, sendMessage]);

  const handleShowChoice = useCallback(() => {
    setScreenState('choice');
  }, []);

  // Who Am I completion - save context and proceed
  const handleWhoAmIComplete = useCallback(() => {
    // Convert selected value IDs to labels and save
    if (selectedValues.length > 0) {
      const valueLabels = selectedValues
        .map(id => PREDEFINED_VALUES.find(v => v.id === id)?.label || id)
        .join(', ');
      updateUserContext({ values: valueLabels });
    }
    if (userBeliefs.trim() || currentProjects.trim()) {
      updateUserContext({
        currentFocus: [userBeliefs.trim(), currentProjects.trim()].filter(Boolean).join('. ')
      });
    }
    setScreenState('choice');
  }, [selectedValues, userBeliefs, currentProjects, updateUserContext]);

  const handleBrowseCoaches = useCallback(() => {
    completeOnboarding('balanced');
    router.replace('/(tabs)/coaches');
  }, [completeOnboarding, router]);

  const handleCreateCoach = useCallback(() => {
    setScreenState('create-coach');
  }, []);

  const handleSaveCustomCoach = useCallback(() => {
    if (!customCoachName.trim()) return;

    const newCoach = addCustomCoach({
      name: customCoachName,
      role: 'Personal Coach',
      description: customCoachFocus || 'Your personalized AI coach',
      tone: customCoachTone,
      specialty: 'General',
      systemPrompt: `You are ${customCoachName}, a personal AI coach. ${customCoachFocus ? `Your focus is: ${customCoachFocus}.` : ''} Your tone is ${customCoachTone}. Help the user achieve their goals with guidance and support. Keep responses concise and actionable.`,
      icon: '✨',
      color: '#6366F1',
    });

    selectCoach(newCoach.id);
    completeOnboarding('balanced');
    router.replace('/(tabs)/chat');
  }, [customCoachName, customCoachFocus, customCoachTone, addCustomCoach, selectCoach, completeOnboarding, router]);

  const handleSaveInsight = useCallback((insight: string) => {
    updateMemory({
      goals: [
        ...state.memory.goals,
        {
          id: `goal-${Date.now()}`,
          title: insight,
          description: '',
          type: 'short-term',
          priority: 'medium',
          status: 'active',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
      ],
    });
    setMicroWin(`Saved: "${insight.slice(0, 50)}${insight.length > 50 ? '...' : ''}"`);
  }, [state.memory.goals, updateMemory]);

  const handleCreatePlan = useCallback((nextStep: string) => {
    updateUserContext({ currentFocus: nextStep });
    setMicroWin(`Tomorrow: ${nextStep}`);
  }, [updateUserContext]);

  const handleContinue = useCallback(() => {
    selectCoach('clarifier');
    completeOnboarding('balanced');
    router.replace('/(tabs)/chat');
  }, [selectCoach, completeOnboarding, router]);

  const handleMemoryAction = useCallback((save: boolean) => {
    if (save && extractedInsight) {
      handleSaveInsight(extractedInsight.value);
    }
    setShowMemoryPrompt(false);
  }, [extractedInsight, handleSaveInsight]);

  const handlePersonalizationAction = useCallback((confirm: boolean) => {
    if (confirm && inferredPreference) {
      updateMemory({
        preferences: [
          ...state.memory.preferences,
          {
            id: `pref-${Date.now()}`,
            key: 'personality',
            value: inferredPreference,
            category: 'value',
            createdAt: Date.now(),
          },
        ],
      });
    }
    setShowPersonalizationPrompt(false);
  }, [inferredPreference, state.memory.preferences, updateMemory]);

  const getChipStyle = (color: SuggestionChip['color']) => {
    switch (color) {
      case 'lavender':
        return styles.chipLavender;
      case 'mint':
        return styles.chipMint;
      case 'peach':
        return styles.chipPeach;
      default:
        return styles.chipLavender;
    }
  };

  const cardTranslateY = cardAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [100, 0],
  });

  const choiceScale = choiceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1],
  });

  // Who Am I Screen - Collect values, beliefs, and current projects
  if (screenState === 'who-am-i') {
    return (
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ translateY: cardTranslateY }],
              opacity: cardAnim,
            }
          ]}
        >
          <SafeAreaView style={styles.cardContent} edges={['bottom']}>
            <View style={styles.cardHeader}>
              <Pressable style={styles.headerButton} onPress={() => setScreenState('intro')}>
                <X size={22} color="#1A1A1A" />
              </Pressable>
              <Text style={styles.headerTitle}>About You</Text>
              <View style={styles.headerButton} />
            </View>

            <KeyboardAvoidingView
              style={styles.keyboardAvoid}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.createCoachContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.faceContainer}>
                  <AIFace expression="thinking" size={70} />
                </View>

                <Text style={styles.createCoachTitle}>Who Am I?</Text>
                <Text style={styles.createCoachSubtitle}>
                  The more I know, the better I can help
                </Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>What do you value most? (Pick 3-5)</Text>
                  <Text style={styles.valueHint}>
                    {selectedValues.length}/5 selected
                  </Text>
                  <View style={styles.valueChipsContainer}>
                    {PREDEFINED_VALUES.map((value) => {
                      const isSelected = selectedValues.includes(value.id);
                      const chipAnim = getChipAnimation(value.id);
                      return (
                        <Animated.View
                          key={value.id}
                          style={{
                            transform: [{ scale: chipAnim }],
                          }}
                        >
                          <Pressable
                            style={[
                              styles.valueChip,
                              isSelected && { backgroundColor: value.color + '20', borderColor: value.color },
                            ]}
                            onPress={() => handleValueToggle(value.id)}
                          >
                            <Text style={styles.valueChipIcon}>{value.icon}</Text>
                            <Text
                              style={[
                                styles.valueChipLabel,
                                isSelected && { color: value.color, fontWeight: '600' },
                              ]}
                            >
                              {value.label}
                            </Text>
                            {isSelected && (
                              <View style={[styles.valueChipCheck, { backgroundColor: value.color }]}>
                                <Check size={10} color="#FFFFFF" />
                              </View>
                            )}
                          </Pressable>
                        </Animated.View>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>What beliefs guide you?</Text>
                  <TextInput
                    style={[styles.createInput, styles.createInputMultiline]}
                    value={userBeliefs}
                    onChangeText={setUserBeliefs}
                    placeholder="e.g., I believe in doing less but better..."
                    placeholderTextColor="#9B9B9B"
                    multiline
                    numberOfLines={2}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>What are you working on right now?</Text>
                  <TextInput
                    style={[styles.createInput, styles.createInputMultiline]}
                    value={currentProjects}
                    onChangeText={setCurrentProjects}
                    placeholder="e.g., Launching my business, writing a book..."
                    placeholderTextColor="#9B9B9B"
                    multiline
                    numberOfLines={2}
                  />
                </View>
              </ScrollView>
            </KeyboardAvoidingView>

            <View style={styles.createCoachFooter}>
              <Pressable
                style={styles.skipButton}
                onPress={() => setScreenState('choice')}
              >
                <Text style={styles.skipButtonText}>Skip for now</Text>
              </Pressable>
              <Pressable
                style={styles.createCoachButton}
                onPress={handleWhoAmIComplete}
              >
                <ChevronRight size={20} color="#FFFFFF" />
                <Text style={styles.createCoachButtonText}>Continue</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    );
  }

  if (screenState === 'create-coach') {
    // Handler for personality trait selection
    const togglePersonality = (traitId: string) => {
      const trait = PERSONALITY_TRAITS.find(t => t.id === traitId);
      if (trait) {
        setMazoPreviewExpression(trait.expression);
      }
      setCustomCoachPersonality(prev =>
        prev.includes(traitId)
          ? prev.filter(id => id !== traitId)
          : [...prev, traitId].slice(0, 2) // Max 2 personalities
      );
    };

    return (
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ translateY: cardTranslateY }],
              opacity: cardAnim,
            }
          ]}
        >
          <SafeAreaView style={styles.cardContent} edges={['bottom']}>
            <View style={styles.cardHeader}>
              <Pressable style={styles.headerButton} onPress={() => setScreenState('choice')}>
                <X size={22} color="#1A1A1A" />
              </Pressable>
              <Text style={styles.headerTitle}>Create Your Coach</Text>
              <View style={styles.headerButton} />
            </View>

            <KeyboardAvoidingView
              style={styles.keyboardAvoid}
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.createCoachContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {/* Mazo Preview Section */}
                <View style={styles.mazoPreviewContainer}>
                  <View style={styles.mazoPreviewCircle}>
                    <AIFace expression={mazoPreviewExpression} size={80} />
                  </View>
                  <Text style={styles.mazoPreviewLabel}>
                    {customCoachName || 'Your Coach'}
                  </Text>
                  <Text style={styles.mazoPreviewHint}>
                    Select traits to see Mazo react!
                  </Text>
                </View>

                {/* Coach Name Input */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputLabelRow}>
                    <Sparkles size={16} color="#7C6FA0" />
                    <Text style={styles.inputLabel}>Coach Name</Text>
                  </View>
                  <TextInput
                    style={styles.createInput}
                    value={customCoachName}
                    onChangeText={setCustomCoachName}
                    placeholder="e.g., My Focus Coach"
                    placeholderTextColor="#9B9B9B"
                  />
                </View>

                {/* Personality Traits */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputLabelRow}>
                    <Heart size={16} color="#EF4444" />
                    <Text style={styles.inputLabel}>Personality (pick up to 2)</Text>
                  </View>
                  <View style={styles.personalityGrid}>
                    {PERSONALITY_TRAITS.map((trait) => {
                      const isSelected = customCoachPersonality.includes(trait.id);
                      const IconComponent =
                        trait.iconType === 'trending' ? TrendingUp :
                          trait.iconType === 'zap' ? Zap :
                            trait.iconType === 'smile' ? Smile : Brain;

                      return (
                        <Pressable
                          key={trait.id}
                          style={[
                            styles.personalityCard,
                            isSelected && styles.personalityCardSelected,
                          ]}
                          onPress={() => togglePersonality(trait.id)}
                        >
                          <View style={[styles.personalityIconContainer, { backgroundColor: trait.color + '15' }]}>
                            <IconComponent size={22} color={trait.color} />
                          </View>
                          <Text style={[
                            styles.personalityLabel,
                            isSelected && styles.personalityLabelSelected,
                          ]}>{trait.label}</Text>
                          <Text style={styles.personalityDescription}>{trait.description}</Text>
                          {isSelected && (
                            <View style={styles.personalityCheck}>
                              <Check size={12} color="#FFFFFF" />
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {/* Communication Style */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputLabelRow}>
                    <MessageCircle size={16} color="#3B82F6" />
                    <Text style={styles.inputLabel}>Communication Style</Text>
                  </View>
                  <View style={styles.toneOptions}>
                    {(['calm', 'direct', 'warm', 'wise'] as const).map((tone) => (
                      <Pressable
                        key={tone}
                        style={[
                          styles.toneOption,
                          customCoachTone === tone && styles.toneOptionSelected,
                        ]}
                        onPress={() => setCustomCoachTone(tone)}
                      >
                        <Text style={styles.toneIcon}>
                          {tone === 'calm' ? '🧘' : tone === 'direct' ? '🎯' : tone === 'warm' ? '☀️' : '🦉'}
                        </Text>
                        <Text style={[
                          styles.toneOptionText,
                          customCoachTone === tone && styles.toneOptionTextSelected,
                        ]}>
                          {tone.charAt(0).toUpperCase() + tone.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                {/* Focus Area */}
                <View style={styles.inputGroup}>
                  <View style={styles.inputLabelRow}>
                    <Target size={16} color="#10B981" />
                    <Text style={styles.inputLabel}>Focus Area (optional)</Text>
                  </View>
                  <TextInput
                    style={[styles.createInput, styles.createInputMultiline]}
                    value={customCoachFocus}
                    onChangeText={setCustomCoachFocus}
                    placeholder="e.g., Help me stay focused, remind me of my values..."
                    placeholderTextColor="#9B9B9B"
                    multiline
                    numberOfLines={2}
                  />
                </View>
              </ScrollView>
            </KeyboardAvoidingView>

            <View style={styles.createCoachFooter}>
              <Pressable
                style={[
                  styles.createCoachButton,
                  !customCoachName.trim() && styles.createCoachButtonDisabled,
                ]}
                onPress={handleSaveCustomCoach}
                disabled={!customCoachName.trim()}
              >
                <Sparkles size={20} color="#FFFFFF" />
                <Text style={styles.createCoachButtonText}>Create My Coach</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    );
  }

  if (screenState === 'choice') {
    return (
      <View style={styles.container}>
        <Animated.View
          style={[
            styles.card,
            {
              transform: [{ translateY: cardTranslateY }, { scale: choiceScale }],
              opacity: choiceAnim,
            }
          ]}
        >
          <SafeAreaView style={styles.cardContent} edges={['bottom']}>
            <View style={styles.cardHeader}>
              <View style={styles.headerButton} />
              <View style={styles.headerButton} />
            </View>

            <View style={styles.choiceContent}>
              <View style={styles.faceContainer}>
                <AIFace expression="happy" size={90} />
              </View>

              <Text style={styles.choiceTitle}>You&apos;re all set! How would you like to begin?</Text>
              <Text style={styles.choiceSubtitle}>
                Pick your coaching style
              </Text>

              <View style={styles.choiceButtons}>
                <Pressable style={styles.choiceCard} onPress={handleCreateCoach}>
                  <View style={styles.choiceCardIcon}>
                    <Wand2 size={28} color="#7C6FA0" />
                  </View>
                  <View style={styles.choiceCardContent}>
                    <Text style={styles.choiceCardTitle}>Create Your Own Coach</Text>
                    <Text style={styles.choiceCardDesc}>
                      Design a personalized AI coach tailored to your specific needs
                    </Text>
                  </View>
                  <ChevronRight size={20} color="#9B9B9B" />
                </Pressable>

                <Pressable style={styles.choiceCard} onPress={handleBrowseCoaches}>
                  <View style={[styles.choiceCardIcon, styles.choiceCardIconAlt]}>
                    <Users size={28} color="#5A8F7B" />
                  </View>
                  <View style={styles.choiceCardContent}>
                    <Text style={styles.choiceCardTitle}>Browse Expert Coaches</Text>
                    <Text style={styles.choiceCardDesc}>
                      Choose from our curated selection of specialized AI coaches
                    </Text>
                  </View>
                  <ChevronRight size={20} color="#9B9B9B" />
                </Pressable>
              </View>

              <Pressable style={styles.skipButton} onPress={handleContinue}>
                <Text style={styles.skipButtonText}>Skip for now</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </Animated.View>
      </View>
    );
  }

  if (screenState === 'chat') {
    return (
      <View style={styles.chatContainer}>
        <SafeAreaView style={styles.chatSafeArea} edges={['top', 'bottom']}>
          <KeyboardAvoidingView
            style={styles.keyboardView}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              style={styles.chatScrollView}
              contentContainerStyle={styles.chatScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {isLoading && (
                <View style={styles.loadingContainer}>
                  <AIFace expression="curious" size={80} />
                  <View style={styles.loadingDotsWrapper}>
                    <LoadingDots />
                  </View>
                </View>
              )}

              {aiResponse && (
                <Animated.View style={[styles.responseContainer, { opacity: responseAnim }]}>
                  <View style={styles.userMessageContainer}>
                    <Text style={styles.userMessage}>{userMessage}</Text>
                  </View>

                  <View style={styles.aiResponseWrapper}>
                    <AIFace expression="encouraging" size={40} />
                    <View style={styles.aiResponseContainer}>
                      <Text style={styles.aiResponse}>{aiResponse}</Text>
                    </View>
                  </View>

                  {microWin && (
                    <View style={styles.microWinContainer}>
                      <Check size={16} color="#7C6FA0" />
                      <Text style={styles.microWinText}>{microWin}</Text>
                    </View>
                  )}

                  <Animated.View style={[styles.actionsContainer, { opacity: actionsAnim }]}>
                    {actionButtons.map((button) => (
                      <Pressable
                        key={button.id}
                        style={styles.actionButton}
                        onPress={button.action}
                      >
                        {button.icon}
                        <Text style={styles.actionButtonText}>{button.label}</Text>
                      </Pressable>
                    ))}
                  </Animated.View>

                  {showMemoryPrompt && (
                    <Animated.View style={[styles.memoryPrompt, { opacity: memoryPromptAnim }]}>
                      <Text style={styles.memoryPromptText}>
                        I can remember this to help you better next time.
                      </Text>
                      <View style={styles.memoryActions}>
                        <Pressable
                          style={styles.memoryActionSecondary}
                          onPress={() => router.push('/(tabs)/memory')}
                        >
                          <Text style={styles.memoryActionSecondaryText}>View memory</Text>
                        </Pressable>
                        <Pressable
                          style={styles.memoryActionSecondary}
                          onPress={() => handleMemoryAction(false)}
                        >
                          <X size={16} color={colors.textSecondary} />
                        </Pressable>
                      </View>
                    </Animated.View>
                  )}

                  {showPersonalizationPrompt && inferredPreference && (
                    <View style={styles.personalizationPrompt}>
                      <Text style={styles.personalizationText}>
                        It sounds like you {inferredPreference.toLowerCase()}. Want me to keep that in mind?
                      </Text>
                      <View style={styles.personalizationActions}>
                        <Pressable
                          style={styles.personalizationButton}
                          onPress={() => handlePersonalizationAction(true)}
                        >
                          <Text style={styles.personalizationButtonText}>Yes</Text>
                        </Pressable>
                        <Pressable
                          style={styles.personalizationButtonSecondary}
                          onPress={() => handlePersonalizationAction(false)}
                        >
                          <Text style={styles.personalizationButtonSecondaryText}>Not quite</Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </Animated.View>
              )}
            </ScrollView>

            <View style={styles.chatInputWrapper}>
              <View style={styles.chatInputContainer}>
                <TextInput
                  style={styles.chatTextInput}
                  value={textInput}
                  onChangeText={setTextInput}
                  placeholder="Share what's on your mind..."
                  placeholderTextColor="#9B9B9B"
                  multiline
                />
                <Pressable
                  style={[styles.chatSendButton, !textInput.trim() && styles.chatSendButtonDisabled]}
                  onPress={handleTextSubmit}
                  disabled={!textInput.trim()}
                >
                  <ArrowUp size={20} color={textInput.trim() ? '#FFFFFF' : '#9B9B9B'} />
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>

      <Animated.View
        style={[
          styles.card,
          {
            transform: [{ translateY: cardTranslateY }],
            opacity: cardAnim,
          }
        ]}
      >
        <SafeAreaView style={styles.cardContent} edges={['bottom']}>
          <View style={styles.cardHeader}>
            <Pressable style={styles.headerButton}>
              <Bookmark size={22} color="#1A1A1A" />
            </Pressable>
            <Pressable style={styles.headerButton} onPress={handleContinue}>
              <X size={22} color="#1A1A1A" />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.faceContainer}>
              <AIFace expression="happy" size={100} />
            </View>

            <Text style={styles.greeting}>Hi! I&apos;m Mazo,</Text>
            <Text style={styles.subGreeting}>your minimalist AI coach, always in your pocket</Text>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Start a chat</Text>
              <Pressable>
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            </View>

            <View style={styles.chipsContainer}>
              {SUGGESTION_CHIPS.map((chip) => (
                <Pressable
                  key={chip.id}
                  style={[styles.chip, getChipStyle(chip.color)]}
                  onPress={() => handleSuggestionPress(chip)}
                >
                  <Text style={styles.chipText}>
                    {chip.hasSparkle && '✨ '}
                    {chip.text}
                    {chip.hasArrow && ' ↗'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.historySection}>
              <Text style={styles.historyTitle}>History</Text>
              <View style={styles.historyItem}>
                <MessageSquare size={18} color="#6B6B6B" />
                <View style={styles.historyContent}>
                  <Text style={styles.historyItemTitle}>Start your first conversation</Text>
                  <Text style={styles.historyItemDate}>Today</Text>
                </View>
              </View>
            </View>

            <Pressable style={styles.quickStartButton} onPress={handleContinue}>
              <Sparkles size={18} color="#FFFFFF" />
              <Text style={styles.quickStartButtonText}>Quick Start → Just chat</Text>
            </Pressable>
          </ScrollView>

          <View style={styles.bottomContainer}>
            <View style={styles.introInputContainer}>
              <TextInput
                style={styles.introTextInput}
                value={textInput}
                onChangeText={setTextInput}
                placeholder="What's on your mind?"
                placeholderTextColor="#9B9B9B"
                multiline
              />
              {textInput.trim() ? (
                <Pressable
                  style={styles.introSendButton}
                  onPress={handleTextSubmit}
                >
                  <ArrowUp size={20} color="#FFFFFF" />
                </Pressable>
              ) : (
                <VoiceButton
                  onTranscription={(text) => {
                    setHasInteracted(true);
                    setScreenState('chat');
                    sendMessage(text);
                  }}
                  disabled={false}
                  size="small"
                />
              )}
            </View>
          </View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  card: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#1A1A1A',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  faceContainer: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  greeting: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#1A1A1A',
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  subGreeting: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: '#1A1A1A',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: '#6B6B6B',
  },
  seeAllText: {
    fontSize: 14,
    color: '#7C6FA0',
    fontWeight: '500' as const,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 32,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    maxWidth: SCREEN_WIDTH * 0.5 - 25,
  },
  chipLavender: {
    backgroundColor: '#EBE8F4',
  },
  chipMint: {
    backgroundColor: '#E5F0EB',
  },
  chipPeach: {
    backgroundColor: '#F5EBE5',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: '#1A1A1A',
    lineHeight: 20,
  },
  historySection: {
    marginTop: 8,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '500' as const,
    color: '#6B6B6B',
    marginBottom: 12,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F8F6',
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  historyContent: {
    flex: 1,
  },
  historyItemTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#1A1A1A',
    marginBottom: 4,
  },
  historyItemDate: {
    fontSize: 13,
    color: '#9B9B9B',
  },
  quickStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C6FA0',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 16,
    marginTop: 20,
    gap: 8,
  },
  quickStartButtonText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  bottomContainer: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0F0EE',
  },
  introInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#F0F0EE',
    gap: 8,
  },
  introTextInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A1A',
    maxHeight: 100,
    paddingTop: 4,
    paddingBottom: 4,
  },
  introSendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7C6FA0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 28,
  },
  continueButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  continueButtonDisabled: {
    backgroundColor: '#E8E8E6',
  },
  continueButtonTextDisabled: {
    color: '#9B9B9B',
  },
  choiceContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  choiceTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: '#1A1A1A',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  choiceSubtitle: {
    fontSize: 16,
    color: '#6B6B6B',
    textAlign: 'center',
    marginBottom: 40,
  },
  choiceButtons: {
    gap: 16,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F0F0EE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  choiceCardIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#EBE8F4',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  choiceCardIconAlt: {
    backgroundColor: '#E5F0EB',
  },
  choiceCardContent: {
    flex: 1,
  },
  choiceCardTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#1A1A1A',
    marginBottom: 4,
  },
  choiceCardDesc: {
    fontSize: 14,
    color: '#6B6B6B',
    lineHeight: 20,
  },
  skipButton: {
    alignItems: 'center',
    paddingVertical: 20,
    marginTop: 24,
  },
  skipButtonText: {
    fontSize: 15,
    color: '#9B9B9B',
    fontWeight: '500' as const,
  },
  keyboardAvoid: {
    flex: 1,
  },
  createCoachContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  createCoachIcon: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#EBE8F4',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  createCoachTitle: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: '#1A1A1A',
    textAlign: 'center',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  createCoachSubtitle: {
    fontSize: 15,
    color: '#6B6B6B',
    textAlign: 'center',
    marginBottom: 32,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#1A1A1A',
    marginBottom: 10,
  },
  valueHint: {
    fontSize: 12,
    color: '#9B9B9B',
    marginBottom: 12,
  },
  valueChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  valueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: '#F5F4F2',
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 6,
  },
  valueChipIcon: {
    fontSize: 16,
  },
  valueChipLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: '#1A1A1A',
  },
  valueChipCheck: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  createInput: {
    backgroundColor: '#F5F4F2',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#1A1A1A',
  },
  createInputMultiline: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  toneOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toneOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F5F4F2',
    alignItems: 'center',
    minWidth: 70,
  },
  toneOptionSelected: {
    backgroundColor: '#7C6FA0',
  },
  toneIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  toneOptionText: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: '#1A1A1A',
  },
  toneOptionTextSelected: {
    color: '#FFFFFF',
  },
  // Mazo Preview styles
  mazoPreviewContainer: {
    alignItems: 'center',
    marginBottom: 24,
    paddingTop: 8,
  },
  mazoPreviewCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#F8F7F5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C6FA0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  mazoPreviewLabel: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: '#1A1A1A',
    marginTop: 12,
  },
  mazoPreviewHint: {
    fontSize: 13,
    color: '#9B9B9B',
    marginTop: 4,
  },
  // Input label row styles
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  // Personality grid styles
  personalityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  personalityCard: {
    width: '47%',
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#F8F7F5',
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  personalityCardSelected: {
    backgroundColor: '#F5F0FF',
    borderColor: '#7C6FA0',
  },
  personalityIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  personalityLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#1A1A1A',
    marginBottom: 4,
  },
  personalityLabelSelected: {
    color: '#7C6FA0',
  },
  personalityDescription: {
    fontSize: 12,
    color: '#9B9B9B',
  },
  personalityCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#7C6FA0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  createCoachFooter: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#F0F0EE',
  },
  createCoachButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#7C6FA0',
    paddingVertical: 16,
    borderRadius: 28,
  },
  createCoachButtonDisabled: {
    backgroundColor: '#D0CDD8',
  },
  createCoachButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  chatContainer: {
    flex: 1,
    backgroundColor: '#FAFAF8',
  },
  chatSafeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  chatScrollView: {
    flex: 1,
  },
  chatScrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 20,
  },
  loadingDotsWrapper: {
    marginTop: 8,
  },
  responseContainer: {
    gap: 16,
  },
  userMessageContainer: {
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
    borderBottomRightRadius: 4,
    alignSelf: 'flex-end',
    maxWidth: '85%',
  },
  userMessage: {
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  aiResponseWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  aiResponseContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 20,
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  aiResponse: {
    fontSize: 16,
    color: '#1A1A1A',
    lineHeight: 24,
  },
  microWinContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EBE8F4',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  microWinText: {
    fontSize: 14,
    color: '#7C6FA0',
    fontWeight: '500' as const,
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EBE8F4',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#1A1A1A',
    fontWeight: '500' as const,
  },
  memoryPrompt: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F0F0EE',
    marginTop: 8,
  },
  memoryPromptText: {
    fontSize: 14,
    color: '#6B6B6B',
    lineHeight: 20,
    marginBottom: 12,
  },
  memoryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  memoryActionSecondary: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  memoryActionSecondaryText: {
    fontSize: 14,
    color: '#7C6FA0',
    fontWeight: '500' as const,
  },
  personalizationPrompt: {
    backgroundColor: '#EBE8F4',
    padding: 16,
    borderRadius: 16,
    marginTop: 8,
  },
  personalizationText: {
    fontSize: 14,
    color: '#1A1A1A',
    lineHeight: 20,
    marginBottom: 12,
  },
  personalizationActions: {
    flexDirection: 'row',
    gap: 12,
  },
  personalizationButton: {
    backgroundColor: '#7C6FA0',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  personalizationButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500' as const,
  },
  personalizationButtonSecondary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  personalizationButtonSecondaryText: {
    fontSize: 14,
    color: '#6B6B6B',
  },
  chatInputWrapper: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FAFAF8',
    borderTopWidth: 1,
    borderTopColor: '#F0F0EE',
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#F0F0EE',
  },
  chatTextInput: {
    flex: 1,
    fontSize: 16,
    color: '#1A1A1A',
    maxHeight: 100,
    paddingTop: 4,
    paddingBottom: 4,
  },
  chatSendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7C6FA0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  chatSendButtonDisabled: {
    backgroundColor: '#E8E8E6',
  },
});
