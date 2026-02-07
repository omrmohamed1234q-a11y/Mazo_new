import React, { useCallback, useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  Modal,
  TextInput,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Plus,
  Sparkles,
  X,
  Check,
  ChevronRight,
  Share2,
  Download,
  Trash2,
  Lock,
  Crown,
  Headphones,
  GraduationCap,
  CircleOff,
  PartyPopper,
} from 'lucide-react-native';
import { CoachCard } from '@/components/CoachCard';
import { AIFace } from '@/components/AIFace';
import { useApp } from '@/providers/AppProvider';
import { useSubscription } from '@/providers/SubscriptionProvider';
import { useTheme } from '@/providers/ThemeProvider';
import {
  coaches,
  coachTemplates,
  TONE_OPTIONS,
  COACH_ICONS,
  COACH_COLORS,
  createCoachFromTemplate,
} from '@/constants/coaches';
import { CustomCoach, CoachTemplate } from '@/types';
import Colors from '@/constants/colors';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PENDING_IMPORT_KEY = 'pendingCoachImport';

type CreatorStep = 'choice' | 'template' | 'custom' | 'details';

export default function CoachesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, selectCoach, addCustomCoach, deleteCustomCoach, exportCoach, importCoach } = useApp();
  const { isPro } = useSubscription();
  const { colors } = useTheme();

  const [showCreator, setShowCreator] = useState(false);
  const [creatorStep, setCreatorStep] = useState<CreatorStep>('choice');
  const [selectedTemplate, setSelectedTemplate] = useState<CoachTemplate | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importCode, setImportCode] = useState('');

  const [coachName, setCoachName] = useState('');
  const [coachRole, setCoachRole] = useState('');
  const [coachDescription, setCoachDescription] = useState('');
  const [coachSpecialty, setCoachSpecialty] = useState('');
  const [coachTone, setCoachTone] = useState<CustomCoach['tone']>('calm');
  const [coachIcon, setCoachIcon] = useState('✨');
  const [coachColor, setCoachColor] = useState('#6366F1');
  const [coachPrompt, setCoachPrompt] = useState('');
  const [mazoAccessory, setMazoAccessory] = useState<string>('none');

  const resetCreator = useCallback(() => {
    setCreatorStep('choice');
    setSelectedTemplate(null);
    setCoachName('');
    setCoachRole('');
    setCoachDescription('');
    setCoachSpecialty('');
    setCoachTone('calm');
    setCoachIcon('✨');
    setCoachColor('#6366F1');
    setCoachPrompt('');
    setMazoAccessory('none');
  }, []);

  // Auto-import coach from deep link
  useEffect(() => {
    const checkPendingImport = async () => {
      try {
        const pendingCode = await AsyncStorage.getItem(PENDING_IMPORT_KEY);
        if (pendingCode) {
          await AsyncStorage.removeItem(PENDING_IMPORT_KEY);
          const importedCoach = importCoach(pendingCode);
          if (importedCoach) {
            Alert.alert(
              '🎉 Coach Imported!',
              `"${importedCoach.name}" has been added to your coaches.`,
              [{ text: 'Start Chatting', onPress: () => handleSelectCustomCoach(importedCoach.id) }]
            );
          } else {
            Alert.alert('Import Failed', 'Invalid coach data. Please try again.');
          }
        }
      } catch (error) {
        console.error('Failed to check pending import:', error);
      }
    };
    checkPendingImport();
  }, [importCoach]);

  const handleSelectCoach = useCallback((coachId: string) => {
    const builtInCoach = coaches.find(c => c.id === coachId);

    if (builtInCoach?.isProOnly && !isPro) {
      router.push('/paywall');
      return;
    }

    selectCoach(coachId);
    router.push('/(tabs)/chat');
  }, [isPro, selectCoach, router]);

  const handleSelectCustomCoach = useCallback((coachId: string) => {
    selectCoach(coachId);
    router.push('/(tabs)/chat');
  }, [selectCoach, router]);

  const handleTemplateSelect = useCallback((template: CoachTemplate) => {
    if (template.isProOnly && !isPro) {
      router.push('/paywall');
      return;
    }
    setSelectedTemplate(template);
    const coachData = createCoachFromTemplate(template);
    setCoachName(coachData.name);
    setCoachRole(coachData.role);
    setCoachDescription(coachData.description);
    setCoachSpecialty(coachData.specialty);
    setCoachTone(coachData.tone);
    setCoachIcon(coachData.icon);
    setCoachColor(coachData.color);
    setCoachPrompt(coachData.systemPrompt);
    setCreatorStep('details');
  }, [isPro, router]);

  const handleStartCustom = useCallback(() => {
    setCreatorStep('custom');
  }, []);

  const handleCreateCoach = useCallback(() => {
    if (!coachName.trim() || !coachPrompt.trim()) {
      Alert.alert('Missing Info', 'Please provide a name and coaching instructions.');
      return;
    }

    const newCoach = addCustomCoach({
      name: coachName.trim(),
      role: coachRole.trim() || 'Custom Coach',
      description: coachDescription.trim() || `Your personal ${coachName} coach`,
      tone: coachTone,
      specialty: coachSpecialty.trim() || 'General',
      systemPrompt: coachPrompt.trim(),
      icon: coachIcon,
      color: coachColor,
    });

    setShowCreator(false);
    resetCreator();

    selectCoach(newCoach.id);
    router.push('/(tabs)/chat');
  }, [coachName, coachRole, coachDescription, coachTone, coachSpecialty, coachPrompt, coachIcon, coachColor, addCustomCoach, resetCreator, selectCoach, router]);

  const handleDeleteCoach = useCallback((coachId: string, coachName: string) => {
    Alert.alert(
      'Delete Coach',
      `Are you sure you want to delete "${coachName}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteCustomCoach(coachId),
        },
      ]
    );
  }, [deleteCustomCoach]);

  const handleExportCoach = useCallback(async (coachId: string) => {
    const code = exportCoach(coachId);
    const coach = state.customCoaches.find(c => c.id === coachId);
    if (code && coach) {
      try {
        const { Share } = await import('react-native');

        // Generate deep link with base64 encoded coach data
        const deepLinkData = encodeURIComponent(code);
        const deepLink = `rork-app://import?c=${deepLinkData}`;

        const shareMessage = `🤖 Check out my AI Coach: "${coach.name}"

${coach.description}

📲 Tap to add this coach to Mazo:
${deepLink}

Or manually import with this code:
${code}`;

        await Share.share({
          message: shareMessage,
          title: `Share ${coach.name}`,
        });
      } catch (error) {
        // Fallback to clipboard if share fails
        import('expo-clipboard').then((Clipboard) => {
          Clipboard.setStringAsync(code);
          Alert.alert('Copied!', 'Coach code copied to clipboard.');
        }).catch(() => {
          Alert.alert('Error', 'Unable to share. Please try again.');
        });
      }
    }
  }, [exportCoach, state.customCoaches]);

  const handleImportCoach = useCallback(() => {
    if (!importCode.trim()) {
      Alert.alert('Error', 'Please enter an import code.');
      return;
    }

    const imported = importCoach(importCode.trim());
    if (imported) {
      setShowImportModal(false);
      setImportCode('');
      Alert.alert('Success', `"${imported.name}" has been imported!`);
    } else {
      Alert.alert('Error', 'Invalid import code. Please check and try again.');
    }
  }, [importCode, importCoach]);

  const customCoachCount = state.customCoaches.length;
  const canCreateMore = isPro || customCoachCount < 2;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Coaches</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Choose a coach or create your own
          </Text>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.createButton, { backgroundColor: colors.accent }]}
            onPress={() => {
              if (!canCreateMore) {
                router.push('/paywall');
                return;
              }
              setShowCreator(true);
            }}
          >
            <Plus size={20} color="#FFFFFF" />
            <Text style={styles.createButtonText}>Create Coach</Text>
          </Pressable>

          <Pressable
            style={[styles.importButton, { backgroundColor: colors.accentLight }]}
            onPress={() => setShowImportModal(true)}
          >
            <Download size={18} color={colors.accent} />
          </Pressable>
        </View>

        {!isPro && (
          <View style={[styles.limitBanner, { backgroundColor: colors.warning + '20' }]}>
            <Text style={[styles.limitText, { color: colors.text }]}>
              {customCoachCount}/2 custom coaches • Upgrade for unlimited
            </Text>
          </View>
        )}

        {state.customCoaches.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Your Coaches</Text>
            {state.customCoaches.map((coach) => (
              <Pressable
                key={coach.id}
                style={[styles.customCoachCard, { backgroundColor: colors.surface }]}
                onPress={() => handleSelectCustomCoach(coach.id)}
              >
                <View style={[styles.customCoachIcon, { backgroundColor: coach.color + '20' }]}>
                  <Text style={styles.customCoachIconText}>{coach.icon}</Text>
                </View>
                <View style={styles.customCoachInfo}>
                  <Text style={[styles.customCoachName, { color: colors.text }]}>{coach.name}</Text>
                  <Text style={[styles.customCoachRole, { color: colors.textSecondary }]}>{coach.role}</Text>
                </View>
                <View style={styles.customCoachActions}>
                  <Pressable
                    style={[styles.iconButton, { backgroundColor: colors.backgroundSecondary }]}
                    onPress={() => handleExportCoach(coach.id)}
                    hitSlop={8}
                  >
                    <Share2 size={16} color={colors.textTertiary} />
                  </Pressable>
                  <Pressable
                    style={[styles.iconButton, { backgroundColor: colors.backgroundSecondary }]}
                    onPress={() => handleDeleteCoach(coach.id, coach.name)}
                    hitSlop={8}
                  >
                    <Trash2 size={16} color={colors.error} />
                  </Pressable>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>Built-in Coaches</Text>
          {coaches.map((coach) => (
            <CoachCard
              key={coach.id}
              coach={coach}
              isSelected={state.selectedCoachId === coach.id}
              isPro={isPro}
              onSelect={() => handleSelectCoach(coach.id)}
            />
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.textTertiary }]}>
            Each coach has a unique perspective and approach
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={showCreator}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setShowCreator(false);
          resetCreator();
        }}
      >
        <KeyboardAvoidingView
          style={[styles.modalContainer, { backgroundColor: colors.background }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.modalHeader, { borderBottomColor: colors.borderLight }]}>
            <Pressable
              onPress={() => {
                if (creatorStep === 'choice') {
                  setShowCreator(false);
                  resetCreator();
                } else if (creatorStep === 'details' && selectedTemplate) {
                  setCreatorStep('template');
                } else {
                  setCreatorStep('choice');
                }
              }}
              style={[styles.modalCloseButton, { backgroundColor: colors.backgroundSecondary }]}
            >
              <X size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {creatorStep === 'choice' ? 'Create Coach' :
                creatorStep === 'template' ? 'Choose Template' :
                  creatorStep === 'custom' ? 'Custom Coach' : 'Customize'}
            </Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView
            style={styles.modalContent}
            contentContainerStyle={styles.modalContentInner}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {creatorStep === 'choice' && (
              <>
                <Text style={[styles.choiceSubtitle, { color: colors.textSecondary }]}>
                  How would you like to create your coach?
                </Text>

                <Pressable
                  style={[styles.choiceCard, { backgroundColor: colors.surface }]}
                  onPress={() => setCreatorStep('template')}
                >
                  <View style={[styles.choiceIcon, { backgroundColor: '#E8E4F4' }]}>
                    <Sparkles size={24} color="#8B5CF6" />
                  </View>
                  <View style={styles.choiceInfo}>
                    <Text style={[styles.choiceTitle, { color: colors.text }]}>Start from Template</Text>
                    <Text style={[styles.choiceDescription, { color: colors.textSecondary }]}>
                      Choose from pre-built coach personalities and customize them
                    </Text>
                  </View>
                  <ChevronRight size={20} color={colors.textTertiary} />
                </Pressable>

                <Pressable
                  style={[styles.choiceCard, { backgroundColor: colors.surface }]}
                  onPress={handleStartCustom}
                >
                  <View style={[styles.choiceIcon, { backgroundColor: '#E4F0E8' }]}>
                    <Plus size={24} color="#10B981" />
                  </View>
                  <View style={styles.choiceInfo}>
                    <Text style={[styles.choiceTitle, { color: colors.text }]}>Build from Scratch</Text>
                    <Text style={[styles.choiceDescription, { color: colors.textSecondary }]}>
                      Create a completely custom coach with your own instructions
                    </Text>
                  </View>
                  <ChevronRight size={20} color={colors.textTertiary} />
                </Pressable>
              </>
            )}

            {creatorStep === 'template' && (
              <>
                <Text style={[styles.templateSubtitle, { color: colors.textSecondary }]}>
                  Pick a template to customize
                </Text>

                {coachTemplates.map((template) => (
                  <Pressable
                    key={template.id}
                    style={[styles.templateCard, { backgroundColor: colors.surface }]}
                    onPress={() => handleTemplateSelect(template)}
                  >
                    <View style={[styles.templateIcon, { backgroundColor: template.color + '20' }]}>
                      <Text style={styles.templateIconText}>{template.icon}</Text>
                    </View>
                    <View style={styles.templateInfo}>
                      <View style={styles.templateNameRow}>
                        <Text style={[styles.templateName, { color: colors.text }]}>{template.name}</Text>
                        {template.isProOnly && !isPro && (
                          <View style={[styles.proBadge, { backgroundColor: colors.accent }]}>
                            <Lock size={10} color="#FFFFFF" />
                            <Text style={styles.proBadgeText}>PRO</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[styles.templateDescription, { color: colors.textSecondary }]}>{template.description}</Text>
                    </View>
                    <ChevronRight size={20} color={colors.textTertiary} />
                  </Pressable>
                ))}
              </>
            )}

            {(creatorStep === 'custom' || creatorStep === 'details') && (
              <>
                {/* Mazo Preview Section */}
                <View style={styles.mazoPreviewSection}>
                  <View style={styles.mazoPreviewCircle}>
                    <AIFace expression="happy" size={70} />
                    {/* Accessory overlay */}
                    {mazoAccessory === 'tophat' && (
                      <View style={styles.accessoryOverlay}>
                        <View style={styles.accessoryOverlayIcon}>
                          <GraduationCap size={24} color="#1A1A1A" />
                        </View>
                      </View>
                    )}
                    {mazoAccessory === 'cap' && (
                      <View style={styles.accessoryOverlay}>
                        <View style={styles.accessoryOverlayIcon}>
                          <PartyPopper size={24} color="#F59E0B" />
                        </View>
                      </View>
                    )}
                    {mazoAccessory === 'crown' && (
                      <View style={styles.accessoryOverlay}>
                        <View style={styles.accessoryOverlayIcon}>
                          <Crown size={24} color="#F59E0B" />
                        </View>
                      </View>
                    )}
                    {mazoAccessory === 'headphones' && (
                      <View style={styles.accessoryOverlay}>
                        <View style={styles.accessoryOverlayIcon}>
                          <Headphones size={24} color="#6366F1" />
                        </View>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.mazoPreviewLabel, { color: colors.text }]}>
                    {coachName || 'Your Coach'}
                  </Text>
                  <Text style={[styles.mazoPreviewHint, { color: colors.textTertiary }]}>
                    {coachRole || 'Custom Coach'}
                  </Text>

                  {/* Accessory Selector */}
                  <View style={styles.accessorySelector}>
                    <Text style={[styles.accessorySelectorLabel, { color: colors.textSecondary }]}>
                      Customize Mazo
                    </Text>
                    <View style={styles.accessoryOptions}>
                      <Pressable
                        style={[
                          styles.accessoryOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          mazoAccessory === 'none' && styles.accessoryOptionSelected,
                        ]}
                        onPress={() => setMazoAccessory('none')}
                      >
                        <CircleOff size={18} color={mazoAccessory === 'none' ? '#7C6FA0' : '#9B9B9B'} />
                      </Pressable>
                      <Pressable
                        style={[
                          styles.accessoryOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          mazoAccessory === 'tophat' && styles.accessoryOptionSelected,
                        ]}
                        onPress={() => setMazoAccessory('tophat')}
                      >
                        <GraduationCap size={18} color={mazoAccessory === 'tophat' ? '#7C6FA0' : '#9B9B9B'} />
                      </Pressable>
                      <Pressable
                        style={[
                          styles.accessoryOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          mazoAccessory === 'cap' && styles.accessoryOptionSelected,
                        ]}
                        onPress={() => setMazoAccessory('cap')}
                      >
                        <PartyPopper size={18} color={mazoAccessory === 'cap' ? '#7C6FA0' : '#F59E0B'} />
                      </Pressable>
                      <Pressable
                        style={[
                          styles.accessoryOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          mazoAccessory === 'crown' && styles.accessoryOptionSelected,
                        ]}
                        onPress={() => setMazoAccessory('crown')}
                      >
                        <Crown size={18} color={mazoAccessory === 'crown' ? '#7C6FA0' : '#F59E0B'} />
                      </Pressable>
                      <Pressable
                        style={[
                          styles.accessoryOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          mazoAccessory === 'headphones' && styles.accessoryOptionSelected,
                        ]}
                        onPress={() => setMazoAccessory('headphones')}
                      >
                        <Headphones size={18} color={mazoAccessory === 'headphones' ? '#7C6FA0' : '#6366F1'} />
                      </Pressable>
                    </View>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Name</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderLight }]}
                    value={coachName}
                    onChangeText={setCoachName}
                    placeholder="e.g., Morning Motivator"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Role</Text>
                  <TextInput
                    style={[styles.textInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderLight }]}
                    value={coachRole}
                    onChangeText={setCoachRole}
                    placeholder="e.g., Daily Motivation Coach"
                    placeholderTextColor={colors.textTertiary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Description</Text>
                  <TextInput
                    style={[styles.textInput, styles.textArea, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderLight }]}
                    value={coachDescription}
                    onChangeText={setCoachDescription}
                    placeholder="Brief description of what this coach does..."
                    placeholderTextColor={colors.textTertiary}
                    multiline
                    numberOfLines={2}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Tone</Text>
                  <View style={styles.toneGrid}>
                    {TONE_OPTIONS.map((tone) => (
                      <Pressable
                        key={tone.id}
                        style={[
                          styles.toneOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          coachTone === tone.id && [styles.toneOptionSelected, { backgroundColor: colors.accentLight, borderColor: colors.accent }],
                        ]}
                        onPress={() => setCoachTone(tone.id as CustomCoach['tone'])}
                      >
                        <Text style={[
                          styles.toneLabel,
                          { color: colors.textSecondary },
                          coachTone === tone.id && [styles.toneLabelSelected, { color: colors.accent }],
                        ]}>
                          {tone.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Icon</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.iconGrid}
                  >
                    {COACH_ICONS.map((icon) => (
                      <Pressable
                        key={icon}
                        style={[
                          styles.iconOption,
                          { backgroundColor: colors.surface, borderColor: colors.borderLight },
                          coachIcon === icon && [styles.iconOptionSelected, { backgroundColor: colors.accentLight, borderColor: colors.accent }],
                        ]}
                        onPress={() => setCoachIcon(icon)}
                      >
                        <Text style={styles.iconOptionText}>{icon}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Color</Text>
                  <View style={styles.colorGrid}>
                    {COACH_COLORS.map((color) => (
                      <Pressable
                        key={color}
                        style={[
                          styles.colorOption,
                          { backgroundColor: color },
                          coachColor === color && styles.colorOptionSelected,
                        ]}
                        onPress={() => setCoachColor(color)}
                      >
                        {coachColor === color && (
                          <Check size={16} color="#FFFFFF" />
                        )}
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.inputLabel, { color: colors.text }]}>Coaching Instructions</Text>
                  <Text style={[styles.inputHint, { color: colors.textSecondary }]}>
                    Tell the AI how to behave, what to focus on, and how to respond.
                  </Text>
                  <TextInput
                    style={[styles.textInput, styles.promptInput, { backgroundColor: colors.surface, color: colors.text, borderColor: colors.borderLight }]}
                    value={coachPrompt}
                    onChangeText={setCoachPrompt}
                    placeholder="You are a supportive coach who helps users..."
                    placeholderTextColor={colors.textTertiary}
                    multiline
                    numberOfLines={6}
                    textAlignVertical="top"
                  />
                </View>

                <Pressable
                  style={[
                    styles.createCoachButton,
                    { backgroundColor: colors.accent },
                    (!coachName.trim() || !coachPrompt.trim()) && [styles.createCoachButtonDisabled, { backgroundColor: colors.textTertiary }],
                  ]}
                  onPress={handleCreateCoach}
                  disabled={!coachName.trim() || !coachPrompt.trim()}
                >
                  <Check size={20} color="#FFFFFF" />
                  <Text style={styles.createCoachButtonText}>Create Coach</Text>
                </Pressable>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={showImportModal}
        animationType="fade"
        transparent
        onRequestClose={() => setShowImportModal(false)}
      >
        <Pressable
          style={styles.importOverlay}
          onPress={() => setShowImportModal(false)}
        >
          <Pressable style={[styles.importCard, { backgroundColor: colors.surface }]} onPress={() => { }}>
            <Text style={[styles.importTitle, { color: colors.text }]}>Import Coach</Text>
            <Text style={[styles.importDescription, { color: colors.textSecondary }]}>
              Paste a coach code to import someone else&apos;s coach
            </Text>
            <TextInput
              style={[styles.importInput, { backgroundColor: colors.background, color: colors.text, borderColor: colors.borderLight }]}
              value={importCode}
              onChangeText={setImportCode}
              placeholder="Paste code here..."
              placeholderTextColor={colors.textTertiary}
              multiline
            />
            <View style={styles.importActions}>
              <Pressable
                style={[styles.importCancelButton, { backgroundColor: colors.backgroundSecondary }]}
                onPress={() => {
                  setShowImportModal(false);
                  setImportCode('');
                }}
              >
                <Text style={[styles.importCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.importConfirmButton, { backgroundColor: colors.accent }]}
                onPress={handleImportCoach}
              >
                <Text style={styles.importConfirmText}>Import</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
  },
  // Mazo Preview styles
  mazoPreviewSection: {
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0EE',
  },
  mazoPreviewCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#F8F7F5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C6FA0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },
  mazoPreviewLabel: {
    fontSize: 18,
    fontWeight: '600' as const,
    marginTop: 12,
  },
  mazoPreviewHint: {
    fontSize: 13,
    marginTop: 4,
  },
  // Accessory styles
  accessoryOverlay: {
    position: 'absolute',
    top: -10,
    alignItems: 'center',
  },
  accessoryOverlayIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  accessorySelector: {
    marginTop: 16,
    alignItems: 'center',
    width: '100%',
  },
  accessorySelectorLabel: {
    fontSize: 12,
    fontWeight: '500' as const,
    marginBottom: 10,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  accessoryOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  accessoryOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    minWidth: 44,
    alignItems: 'center',
  },
  accessoryOptionSelected: {
    backgroundColor: '#E8E4F4',
    borderColor: '#7C6FA0',
  },
  accessoryOptionText: {
    fontSize: 14,
  },
  accessoryOptionTextSelected: {
    fontWeight: '600' as const,
  },
  header: {
    marginBottom: 20,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: Colors.text,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  createButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  importButton: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: Colors.accentLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  limitBanner: {
    backgroundColor: Colors.warning + '20',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 20,
  },
  limitText: {
    fontSize: 13,
    color: Colors.text,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  customCoachCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  customCoachIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customCoachIconText: {
    fontSize: 24,
  },
  customCoachInfo: {
    flex: 1,
    marginLeft: 14,
  },
  customCoachName: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  customCoachRole: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  customCoachActions: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    marginTop: 12,
    paddingVertical: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: Colors.textTertiary,
    textAlign: 'center',
    fontStyle: 'italic' as const,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  modalContent: {
    flex: 1,
  },
  modalContentInner: {
    padding: 20,
    paddingBottom: 40,
  },
  choiceSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 24,
    textAlign: 'center',
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  choiceIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  choiceInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  choiceTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  choiceDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  templateSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  templateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 14,
    borderRadius: 14,
    marginBottom: 10,
  },
  templateIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  templateIconText: {
    fontSize: 22,
  },
  templateInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  templateNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  templateName: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 3,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
    color: '#FFFFFF',
  },
  templateDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  inputHint: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top' as const,
  },
  promptInput: {
    minHeight: 140,
  },
  toneGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  toneOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  toneOptionSelected: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
  },
  toneLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  toneLabelSelected: {
    color: Colors.accent,
    fontWeight: '600' as const,
  },
  iconGrid: {
    gap: 8,
  },
  iconOption: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  iconOptionSelected: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
  },
  iconOptionText: {
    fontSize: 22,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  createCoachButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: 14,
    gap: 8,
    marginTop: 12,
  },
  createCoachButtonDisabled: {
    backgroundColor: Colors.textTertiary,
  },
  createCoachButtonText: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
  importOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  importCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 400,
  },
  importTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
    color: Colors.text,
    marginBottom: 8,
  },
  importDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 16,
  },
  importInput: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 14,
    color: Colors.text,
    minHeight: 80,
    textAlignVertical: 'top' as const,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  importActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  importCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.backgroundSecondary,
    alignItems: 'center',
  },
  importCancelText: {
    fontSize: 16,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
  },
  importConfirmButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.accent,
    alignItems: 'center',
  },
  importConfirmText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: '#FFFFFF',
  },
});
