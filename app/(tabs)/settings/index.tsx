import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  TextInput,
  Alert,
  Share,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  Brain,
  Users,
  User,
  ChevronRight,
  Heart,
  Target,
  CheckSquare,
  Lightbulb,
  AlertCircle,
  Clock,
  Trash2,
  Edit3,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  Moon,
  Sun,
  Share2,
  Star,
} from 'lucide-react-native';
import { useApp } from '@/providers/AppProvider';
import { coaches } from '@/constants/coaches';
import Colors from '@/constants/colors';
import { AIFace } from '@/components/AIFace';
import { useTheme } from '@/providers/ThemeProvider';

type SettingsSection = 'memory' | 'context' | 'aboutYou';
type MemorySubsection = 'preferences' | 'goals' | 'tasks' | 'ideas' | 'problems' | 'constraints';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    state,
    updateUserContext,
    updatePreference,
    deletePreference,
    deleteGoal,
    deleteTask,
  } = useApp();

  const { isDark, toggleTheme, colors } = useTheme();

  const { memory, userContext, selectedCoachId } = state;

  const [activeSection, setActiveSection] = useState<SettingsSection | null>(null);
  const [expandedMemory, setExpandedMemory] = useState<Record<MemorySubsection, boolean>>({
    preferences: true,
    goals: true,
    tasks: false,
    ideas: false,
    problems: false,
    constraints: false,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const [contextValues, setContextValues] = useState(userContext.values);
  const [contextFocus, setContextFocus] = useState(userContext.currentFocus);
  const [contextConstraints, setContextConstraints] = useState(userContext.constraints);
  const [userName, setUserName] = useState(userContext.name || '');
  const [userAge, setUserAge] = useState(userContext.age || '');

  const toggleMemorySection = useCallback((section: MemorySubsection) => {
    setExpandedMemory((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  }, []);

  const handleEditPreference = useCallback((id: string, currentValue: string) => {
    setEditingId(id);
    setEditValue(currentValue);
  }, []);

  const handleSavePreference = useCallback((id: string) => {
    if (editValue.trim()) {
      updatePreference(id, { value: editValue.trim() });
    }
    setEditingId(null);
    setEditValue('');
  }, [editValue, updatePreference]);

  const handleDeletePreference = useCallback((id: string) => {
    Alert.alert(
      'Delete Memory',
      'Are you sure you want to remove this from your memory?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deletePreference(id) },
      ]
    );
  }, [deletePreference]);

  const handleDeleteGoal = useCallback((id: string) => {
    Alert.alert(
      'Delete Goal',
      'Are you sure you want to remove this goal?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteGoal(id) },
      ]
    );
  }, [deleteGoal]);

  const handleDeleteTask = useCallback((id: string) => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to remove this task?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteTask(id) },
      ]
    );
  }, [deleteTask]);

  const handleContextChange = useCallback((field: 'values' | 'currentFocus' | 'constraints', value: string) => {
    if (field === 'values') setContextValues(value);
    if (field === 'currentFocus') setContextFocus(value);
    if (field === 'constraints') setContextConstraints(value);
    updateUserContext({ [field]: value });
  }, [updateUserContext]);

  const handleAboutYouChange = useCallback((field: 'name' | 'age', value: string) => {
    if (field === 'name') setUserName(value);
    if (field === 'age') setUserAge(value);
    updateUserContext({ [field]: value });
  }, [updateUserContext]);

  const getCategoryLabel = (category?: string) => {
    const labels: Record<string, string> = {
      like: 'Things I Love',
      dislike: 'Things I Avoid',
      value: 'What I Value',
      habit: 'My Habits',
      interest: 'My Interests',
      other: 'Other',
    };
    return labels[category || 'other'] || 'Other';
  };

  const groupedPreferences = memory.preferences.reduce((acc, pref) => {
    const category = pref.category || 'other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(pref);
    return acc;
  }, {} as Record<string, typeof memory.preferences>);

  const memoryCount = memory.preferences.length + memory.goals.length + memory.tasks.length + 
    memory.ideas.length + memory.problems.length + memory.constraints.length;

  const selectedCoach = coaches.find(c => c.id === selectedCoachId);

  const renderMemoryContent = () => (
    <View style={[styles.sectionContent, { backgroundColor: colors.surface }]}>
      {memoryCount === 0 ? (
        <View style={styles.emptyState}>
          <Brain size={40} color={colors.textTertiary} />
          <Text style={[styles.emptyText, { color: colors.text }]}>No memories yet</Text>
          <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>Talk to your coach to build your memory</Text>
        </View>
      ) : (
        <>
          {memory.preferences.length > 0 && (
            <View style={[styles.memorySection, { backgroundColor: colors.backgroundSecondary }]}>
              <Pressable
                style={styles.memorySectionHeader}
                onPress={() => toggleMemorySection('preferences')}
              >
                <Heart size={18} color={colors.accent} />
                <Text style={[styles.memorySectionTitle, { color: colors.text }]}>Preferences & Values</Text>
                <Text style={[styles.memorySectionCount, { backgroundColor: colors.background, color: colors.textTertiary }]}>{memory.preferences.length}</Text>
                {expandedMemory.preferences ? (
                  <ChevronUp size={18} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={colors.textTertiary} />
                )}
              </Pressable>
              
              {expandedMemory.preferences && (
                <View style={styles.memorySectionContent}>
                  {Object.entries(groupedPreferences).map(([category, prefs]) => (
                    <View key={category} style={styles.categoryGroup}>
                      <Text style={[styles.categoryLabel, { color: colors.accent }]}>{getCategoryLabel(category)}</Text>
                      {prefs.map((pref) => (
                        <View key={pref.id} style={[styles.memoryItem, { backgroundColor: colors.background }]}>
                          {editingId === pref.id ? (
                            <View style={styles.editContainer}>
                              <TextInput
                                style={[styles.editInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                                value={editValue}
                                onChangeText={setEditValue}
                                autoFocus
                                multiline
                              />
                              <Pressable
                                style={styles.editButton}
                                onPress={() => handleSavePreference(pref.id)}
                              >
                                <Check size={18} color={colors.success} />
                              </Pressable>
                              <Pressable
                                style={styles.editButton}
                                onPress={() => setEditingId(null)}
                              >
                                <X size={18} color={colors.textTertiary} />
                              </Pressable>
                            </View>
                          ) : (
                            <>
                              <Text style={[styles.memoryText, { color: colors.text }]}>{pref.value}</Text>
                              <View style={styles.memoryActions}>
                                <Pressable
                                  style={styles.actionButton}
                                  onPress={() => handleEditPreference(pref.id, pref.value)}
                                  hitSlop={8}
                                >
                                  <Edit3 size={16} color={colors.textTertiary} />
                                </Pressable>
                                <Pressable
                                  style={styles.actionButton}
                                  onPress={() => handleDeletePreference(pref.id)}
                                  hitSlop={8}
                                >
                                  <Trash2 size={16} color={colors.error} />
                                </Pressable>
                              </View>
                            </>
                          )}
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {memory.goals.length > 0 && (
            <View style={[styles.memorySection, { backgroundColor: colors.backgroundSecondary }]}>
              <Pressable
                style={styles.memorySectionHeader}
                onPress={() => toggleMemorySection('goals')}
              >
                <Target size={18} color={colors.accent} />
                <Text style={[styles.memorySectionTitle, { color: colors.text }]}>Goals</Text>
                <Text style={[styles.memorySectionCount, { backgroundColor: colors.background, color: colors.textTertiary }]}>{memory.goals.length}</Text>
                {expandedMemory.goals ? (
                  <ChevronUp size={18} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={colors.textTertiary} />
                )}
              </Pressable>
              
              {expandedMemory.goals && (
                <View style={styles.memorySectionContent}>
                  {memory.goals.map((goal) => (
                    <View key={goal.id} style={[styles.goalItem, { backgroundColor: colors.background }]}>
                      <View style={styles.goalContent}>
                        <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
                        <Text style={[styles.goalDescription, { color: colors.textSecondary }]}>{goal.description}</Text>
                        <View style={styles.goalMeta}>
                          <View style={[
                            styles.badge,
                            { backgroundColor: isDark ? colors.backgroundSecondary : colors.border },
                            goal.priority === 'high' && { backgroundColor: isDark ? 'rgba(224, 128, 128, 0.15)' : '#FDECEA' },
                            goal.priority === 'medium' && { backgroundColor: isDark ? 'rgba(224, 184, 138, 0.15)' : '#FEF3E2' },
                          ]}>
                            <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{goal.priority}</Text>
                          </View>
                          <View style={[
                            styles.badge,
                            { backgroundColor: isDark ? colors.backgroundSecondary : colors.border },
                            goal.status === 'active' && { backgroundColor: colors.accentLight },
                          ]}>
                            <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{goal.status}</Text>
                          </View>
                        </View>
                      </View>
                      <Pressable
                        style={styles.deleteButton}
                        onPress={() => handleDeleteGoal(goal.id)}
                        hitSlop={8}
                      >
                        <Trash2 size={16} color={colors.error} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {memory.tasks.length > 0 && (
            <View style={[styles.memorySection, { backgroundColor: colors.backgroundSecondary }]}>
              <Pressable
                style={styles.memorySectionHeader}
                onPress={() => toggleMemorySection('tasks')}
              >
                <CheckSquare size={18} color={colors.accent} />
                <Text style={[styles.memorySectionTitle, { color: colors.text }]}>Tasks</Text>
                <Text style={[styles.memorySectionCount, { backgroundColor: colors.background, color: colors.textTertiary }]}>{memory.tasks.length}</Text>
                {expandedMemory.tasks ? (
                  <ChevronUp size={18} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={colors.textTertiary} />
                )}
              </Pressable>
              
              {expandedMemory.tasks && (
                <View style={styles.memorySectionContent}>
                  {memory.tasks.map((task) => (
                    <View key={task.id} style={[styles.taskItem, { backgroundColor: colors.background }]}>
                      <View style={styles.taskContent}>
                        <Text style={[
                          styles.taskTitle,
                          { color: colors.text },
                          task.status === 'completed' && [styles.taskCompleted, { color: colors.textTertiary }],
                        ]}>
                          {task.title}
                        </Text>
                        {task.estimatedMinutes && (
                          <View style={styles.taskMeta}>
                            <Clock size={12} color={colors.textTertiary} />
                            <Text style={[styles.taskMetaText, { color: colors.textSecondary }]}>
                              {task.estimatedMinutes} min
                            </Text>
                          </View>
                        )}
                      </View>
                      <Pressable
                        style={styles.deleteButton}
                        onPress={() => handleDeleteTask(task.id)}
                        hitSlop={8}
                      >
                        <Trash2 size={16} color={colors.error} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {memory.ideas.length > 0 && (
            <View style={[styles.memorySection, { backgroundColor: colors.backgroundSecondary }]}>
              <Pressable
                style={styles.memorySectionHeader}
                onPress={() => toggleMemorySection('ideas')}
              >
                <Lightbulb size={18} color={colors.accent} />
                <Text style={[styles.memorySectionTitle, { color: colors.text }]}>Ideas</Text>
                <Text style={[styles.memorySectionCount, { backgroundColor: colors.background, color: colors.textTertiary }]}>{memory.ideas.length}</Text>
                {expandedMemory.ideas ? (
                  <ChevronUp size={18} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={colors.textTertiary} />
                )}
              </Pressable>
              
              {expandedMemory.ideas && (
                <View style={styles.memorySectionContent}>
                  {memory.ideas.map((idea) => (
                    <View key={idea.id} style={[styles.ideaItem, { backgroundColor: colors.background }]}>
                      <Text style={[styles.ideaText, { color: colors.text }]}>{idea.content}</Text>
                      {idea.category && (
                        <Text style={[styles.ideaCategory, { color: colors.textSecondary }]}>{idea.category}</Text>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {memory.problems.length > 0 && (
            <View style={[styles.memorySection, { backgroundColor: colors.backgroundSecondary }]}>
              <Pressable
                style={styles.memorySectionHeader}
                onPress={() => toggleMemorySection('problems')}
              >
                <AlertCircle size={18} color={colors.warning} />
                <Text style={[styles.memorySectionTitle, { color: colors.text }]}>Challenges</Text>
                <Text style={[styles.memorySectionCount, { backgroundColor: colors.background, color: colors.textTertiary }]}>{memory.problems.length}</Text>
                {expandedMemory.problems ? (
                  <ChevronUp size={18} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={colors.textTertiary} />
                )}
              </Pressable>
              
              {expandedMemory.problems && (
                <View style={styles.memorySectionContent}>
                  {memory.problems.map((problem) => (
                    <View key={problem.id} style={[styles.problemItem, { backgroundColor: colors.background }]}>
                      <Text style={[styles.problemText, { color: colors.text }]}>{problem.description}</Text>
                      <View style={[
                        styles.badge,
                        { backgroundColor: isDark ? colors.backgroundSecondary : colors.border },
                        problem.urgency === 'high' && { backgroundColor: isDark ? 'rgba(224, 128, 128, 0.15)' : '#FDECEA' },
                      ]}>
                        <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{problem.urgency}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {memory.constraints.length > 0 && (
            <View style={[styles.memorySection, { backgroundColor: colors.backgroundSecondary }]}>
              <Pressable
                style={styles.memorySectionHeader}
                onPress={() => toggleMemorySection('constraints')}
              >
                <Clock size={18} color={colors.textSecondary} />
                <Text style={[styles.memorySectionTitle, { color: colors.text }]}>Constraints</Text>
                <Text style={[styles.memorySectionCount, { backgroundColor: colors.background, color: colors.textTertiary }]}>{memory.constraints.length}</Text>
                {expandedMemory.constraints ? (
                  <ChevronUp size={18} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={colors.textTertiary} />
                )}
              </Pressable>
              
              {expandedMemory.constraints && (
                <View style={styles.memorySectionContent}>
                  {memory.constraints.map((constraint) => (
                    <View key={constraint.id} style={[styles.constraintItem, { backgroundColor: colors.background }]}>
                      <Text style={[styles.constraintText, { color: colors.text }]}>{constraint.description}</Text>
                      <View style={[styles.badge, { backgroundColor: isDark ? colors.backgroundSecondary : colors.border }]}>
                        <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{constraint.type}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </>
      )}
    </View>
  );

  const renderContextContent = () => (
    <View style={[styles.sectionContent, { backgroundColor: colors.surface }]}>
      <Text style={[styles.contextIntro, { color: colors.textSecondary }]}>
        Share a bit about yourself to help your guide offer more relevant guidance. This is completely optional.
      </Text>

      <View style={styles.contextField}>
        <Text style={[styles.contextLabel, { color: colors.text }]}>What matters to you?</Text>
        <Text style={[styles.contextHint, { color: colors.textTertiary }]}>Your core values shape the guidance you receive.</Text>
        <TextInput
          style={[styles.contextInput, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, color: colors.text }]}
          value={contextValues}
          onChangeText={(text) => handleContextChange('values', text)}
          placeholder="e.g., Family, creative work, health, learning..."
          placeholderTextColor={colors.textTertiary}
          multiline
          textAlignVertical="top"
        />
      </View>

      <View style={styles.contextField}>
        <Text style={[styles.contextLabel, { color: colors.text }]}>Current focus</Text>
        <Text style={[styles.contextHint, { color: colors.textTertiary }]}>What are you working on or thinking about right now?</Text>
        <TextInput
          style={[styles.contextInput, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, color: colors.text }]}
          value={contextFocus}
          onChangeText={(text) => handleContextChange('currentFocus', text)}
          placeholder="e.g., Launching a project, finding balance..."
          placeholderTextColor={colors.textTertiary}
          multiline
          textAlignVertical="top"
        />
      </View>

      <View style={styles.contextField}>
        <Text style={[styles.contextLabel, { color: colors.text }]}>Any constraints?</Text>
        <Text style={[styles.contextHint, { color: colors.textTertiary }]}>Knowing your limitations helps tailor realistic guidance.</Text>
        <TextInput
          style={[styles.contextInput, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, color: colors.text }]}
          value={contextConstraints}
          onChangeText={(text) => handleContextChange('constraints', text)}
          placeholder="e.g., Limited time, low energy, feeling overwhelmed..."
          placeholderTextColor={colors.textTertiary}
          multiline
          textAlignVertical="top"
        />
      </View>

      <Text style={[styles.contextFooter, { color: colors.textTertiary }]}>
        Your context is saved locally and used to personalize your coaching conversations.
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientMid, colors.background]}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <AIFace expression="happy" size={56} />
            <Text style={[styles.pageTitle, { color: colors.text }]}>Settings</Text>
          </View>
        </View>

        <View style={styles.appearanceSection}>
          <Text style={[styles.appearanceSectionTitle, { color: colors.textSecondary }]}>Appearance</Text>
          <View style={[styles.appearanceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.appearanceRow}>
              <View style={styles.appearanceRowLeft}>
                {isDark ? (
                  <Moon size={20} color={colors.accent} />
                ) : (
                  <Sun size={20} color={colors.accent} />
                )}
                <Text style={[styles.appearanceLabel, { color: colors.text }]}>Dark Mode</Text>
              </View>
              <Pressable onPress={toggleTheme} style={styles.togglePill}>
                <View style={[styles.toggleTrack, isDark && styles.toggleTrackActive, { backgroundColor: isDark ? colors.accent : colors.border }]}>
                  <View style={[styles.toggleThumb, isDark && styles.toggleThumbActive, { backgroundColor: isDark ? colors.background : colors.surface }]} />
                </View>
                <Text style={[styles.toggleText, { color: colors.textSecondary }]}>{isDark ? 'On' : 'Off'}</Text>
              </Pressable>
            </View>
          </View>
        </View>

      <View style={styles.sectionsContainer}>
        <Pressable
          style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }, activeSection === 'memory' && { borderWidth: 1, borderColor: colors.accentLight }]}
          onPress={() => setActiveSection(activeSection === 'memory' ? null : 'memory')}
        >
          <View style={styles.sectionCardHeader}>
            <View style={[styles.sectionCardIcon, { backgroundColor: colors.accentLight }]}>
              <Brain size={22} color={colors.accent} />
            </View>
            <View style={styles.sectionCardInfo}>
              <Text style={[styles.sectionCardTitle, { color: colors.text }]}>Memory</Text>
              <Text style={[styles.sectionCardSubtitle, { color: colors.textSecondary }]}>
                {memoryCount} items stored
              </Text>
            </View>
            <ChevronRight
              size={20}
              color={colors.textTertiary}
              style={activeSection === 'memory' ? { transform: [{ rotate: '90deg' }] } : undefined}
            />
          </View>
        </Pressable>
        {activeSection === 'memory' && renderMemoryContent()}

        <Pressable
          style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.push('/(tabs)/coaches')}
        >
          <View style={styles.sectionCardHeader}>
            <View style={[styles.sectionCardIcon, { backgroundColor: colors.accentLight }]}>
              <Users size={22} color={colors.accent} />
            </View>
            <View style={styles.sectionCardInfo}>
              <Text style={[styles.sectionCardTitle, { color: colors.text }]}>Coaches</Text>
              <Text style={[styles.sectionCardSubtitle, { color: colors.textSecondary }]}>
                {selectedCoach ? `Current: ${selectedCoach.name}` : 'Browse & create coaches'}
              </Text>
            </View>
            <ChevronRight
              size={20}
              color={colors.textTertiary}
            />
          </View>
        </Pressable>

        <Pressable
          style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => router.push('/(tabs)/community')}
        >
          <View style={styles.sectionCardHeader}>
            <View style={[styles.sectionCardIcon, { backgroundColor: colors.accentLight }]}>
              <Users size={22} color={colors.accent} />
            </View>
            <View style={styles.sectionCardInfo}>
              <Text style={[styles.sectionCardTitle, { color: colors.text }]}>Community</Text>
              <Text style={[styles.sectionCardSubtitle, { color: colors.textSecondary }]}>
                Discover community coaches
              </Text>
            </View>
            <ChevronRight
              size={20}
              color={colors.textTertiary}
            />
          </View>
        </Pressable>

        <Pressable
          style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }, activeSection === 'aboutYou' && { borderWidth: 1, borderColor: colors.accentLight }]}
          onPress={() => setActiveSection(activeSection === 'aboutYou' ? null : 'aboutYou')}
        >
          <View style={styles.sectionCardHeader}>
            <View style={[styles.sectionCardIcon, { backgroundColor: colors.accentLight }]}>
              <User size={22} color={colors.accent} />
            </View>
            <View style={styles.sectionCardInfo}>
              <Text style={[styles.sectionCardTitle, { color: colors.text }]}>About You</Text>
              <Text style={[styles.sectionCardSubtitle, { color: colors.textSecondary }]}>
                {userName ? userName : 'Add your name & details'}
              </Text>
            </View>
            <ChevronRight
              size={20}
              color={colors.textTertiary}
              style={activeSection === 'aboutYou' ? { transform: [{ rotate: '90deg' }] } : undefined}
            />
          </View>
        </Pressable>
        {activeSection === 'aboutYou' && (
          <View style={[styles.sectionContent, { backgroundColor: colors.surface }]}>
            <Text style={[styles.contextIntro, { color: colors.textSecondary }]}>
              Help your coach personalize guidance by sharing a bit about yourself.
            </Text>

            <View style={styles.contextField}>
              <Text style={[styles.contextLabel, { color: colors.text }]}>Your Name</Text>
              <Text style={[styles.contextHint, { color: colors.textTertiary }]}>How should your coach address you?</Text>
              <TextInput
                style={[styles.aboutYouInput, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, color: colors.text }]}
                value={userName}
                onChangeText={(text) => handleAboutYouChange('name', text)}
                placeholder="Enter your name"
                placeholderTextColor={colors.textTertiary}
              />
            </View>

            <View style={styles.contextField}>
              <Text style={[styles.contextLabel, { color: colors.text }]}>Your Age (Optional)</Text>
              <Text style={[styles.contextHint, { color: colors.textTertiary }]}>Helps tailor advice to your life stage</Text>
              <TextInput
                style={[styles.aboutYouInput, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border, color: colors.text }]}
                value={userAge}
                onChangeText={(text) => handleAboutYouChange('age', text)}
                placeholder="e.g., 25"
                placeholderTextColor={colors.textTertiary}
                keyboardType="number-pad"
              />
            </View>

            <Text style={[styles.contextFooter, { color: colors.textTertiary }]}>
              This info is stored locally and used to personalize your experience.
            </Text>
          </View>
        )}

        <Pressable
          style={[styles.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }, activeSection === 'context' && { borderWidth: 1, borderColor: colors.accentLight }]}
          onPress={() => setActiveSection(activeSection === 'context' ? null : 'context')}
        >
          <View style={styles.sectionCardHeader}>
            <View style={[styles.sectionCardIcon, { backgroundColor: colors.accentLight }]}>
              <Heart size={22} color={colors.accent} />
            </View>
            <View style={styles.sectionCardInfo}>
              <Text style={[styles.sectionCardTitle, { color: colors.text }]}>Context</Text>
              <Text style={[styles.sectionCardSubtitle, { color: colors.textSecondary }]}>Personal values & focus</Text>
            </View>
            <ChevronRight
              size={20}
              color={colors.textTertiary}
              style={activeSection === 'context' ? { transform: [{ rotate: '90deg' }] } : undefined}
            />
          </View>
        </Pressable>
        {activeSection === 'context' && renderContextContent()}
      </View>

        <View style={styles.aboutSection}>
          <Text style={[styles.aboutSectionTitle, { color: colors.textSecondary }]}>About</Text>
          <Pressable
            style={[styles.aboutCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => Linking.openURL('https://apps.apple.com')}
          >
            <View style={styles.aboutRow}>
              <Star size={20} color={colors.accent} />
              <Text style={[styles.aboutLabel, { color: colors.text }]}>Rate CalmCoach</Text>
              <ChevronRight size={18} color={colors.textSecondary} />
            </View>
          </Pressable>
          <Pressable
            style={[styles.aboutCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => Share.share({ message: 'Check out CalmCoach - your AI thinking partner! https://calmcoach.app' })}
          >
            <View style={styles.aboutRow}>
              <Share2 size={20} color={colors.accent} />
              <Text style={[styles.aboutLabel, { color: colors.text }]}>Share CalmCoach</Text>
              <ChevronRight size={18} color={colors.textSecondary} />
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 200,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
    letterSpacing: -0.5,
  },
  sectionsContainer: {
    gap: 12,
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
  },
  sectionCardActive: {
    borderWidth: 1,
    borderColor: Colors.accentLight,
  },
  sectionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  sectionCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionCardInfo: {
    flex: 1,
  },
  sectionCardTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  sectionCardSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  memorySection: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 12,
    marginBottom: 10,
    overflow: 'hidden',
  },
  memorySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  memorySectionTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    flex: 1,
  },
  memorySectionCount: {
    fontSize: 13,
    color: Colors.textTertiary,
    backgroundColor: Colors.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  memorySectionContent: {
    paddingHorizontal: 14,
    paddingBottom: 14,
  },
  categoryGroup: {
    marginBottom: 12,
  },
  categoryLabel: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: Colors.accent,
    marginBottom: 8,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  memoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  memoryText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  memoryActions: {
    flexDirection: 'row',
    gap: 10,
    marginLeft: 10,
  },
  actionButton: {
    padding: 4,
  },
  editContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 6,
    padding: 8,
    minHeight: 32,
  },
  editButton: {
    padding: 4,
  },
  goalItem: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  goalContent: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 2,
  },
  goalDescription: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
    marginBottom: 6,
  },
  goalMeta: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  badgeHigh: {
    backgroundColor: '#FDECEA',
  },
  badgeMedium: {
    backgroundColor: '#FEF3E2',
  },
  badgeActive: {
    backgroundColor: Colors.accentLight,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '500' as const,
    color: Colors.textSecondary,
    textTransform: 'capitalize' as const,
  },
  deleteButton: {
    padding: 4,
    marginLeft: 8,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 14,
    color: Colors.text,
  },
  taskCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textTertiary,
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  taskMetaText: {
    fontSize: 11,
    color: Colors.textTertiary,
  },
  ideaItem: {
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  ideaText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  ideaCategory: {
    fontSize: 11,
    color: Colors.accent,
    marginTop: 4,
    fontWeight: '500' as const,
  },
  problemItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  problemText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  constraintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 10,
    marginBottom: 6,
  },
  constraintText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
  },
  contextIntro: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },
  contextField: {
    marginBottom: 20,
  },
  contextLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  contextHint: {
    fontSize: 13,
    color: Colors.textTertiary,
    marginBottom: 10,
    lineHeight: 18,
  },
  contextInput: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    fontSize: 14,
    color: Colors.text,
    minHeight: 80,
    lineHeight: 20,
  },
  contextFooter: {
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 18,
    marginTop: 8,
  },
  aboutYouInput: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    fontSize: 16,
    color: Colors.text,
    height: 48,
  },
  appearanceSection: {
    marginBottom: 24,
  },
  appearanceSectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#6B6B6B',
    marginBottom: 10,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  appearanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8E8E6',
  },
  appearanceRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  appearanceRowLeft: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  appearanceLabel: {
    fontSize: 16,
    fontWeight: '500' as const,
    color: '#1A1A1A',
  },
  togglePill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  toggleTrack: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E8E8E6',
    justifyContent: 'center' as const,
    paddingHorizontal: 2,
  },
  toggleTrackActive: {
    backgroundColor: '#7C9A82',
  },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end' as const,
  },
  toggleText: {
    fontSize: 13,
    color: '#6B6B6B',
    fontWeight: '500' as const,
  },
  aboutSection: {
    marginTop: 24,
    marginBottom: 16,
  },
  aboutSectionTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: '#6B6B6B',
    marginBottom: 10,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  aboutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8E8E6',
    marginBottom: 8,
  },
  aboutRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  aboutLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500' as const,
    color: '#1A1A1A',
  },
});
