import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  TextInput,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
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
  Brain,
  Compass,
} from 'lucide-react-native';
import { useApp } from '@/providers/AppProvider';
import { LifeAtlas } from '@/components/LifeAtlas';
import Colors from '@/constants/colors';
import { useTheme } from '@/providers/ThemeProvider';

type MemorySection = 'preferences' | 'goals' | 'tasks' | 'ideas' | 'problems' | 'constraints';

export default function MemoryScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const {
    state,
    updatePreference,
    deletePreference,
    deleteGoal,
    deleteTask,
    updateUserContext,
  } = useApp();
  const { memory, userContext } = state;

  const [expandedSections, setExpandedSections] = useState<Record<MemorySection, boolean>>({
    preferences: true,
    goals: true,
    tasks: false,
    ideas: false,
    problems: false,
    constraints: false,
  });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const [isEditingValues, setIsEditingValues] = useState(false);
  const [valuesInput, setValuesInput] = useState(userContext.values || '');

  const toggleSection = useCallback((section: MemorySection) => {
    setExpandedSections((prev) => ({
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

  const handleSaveValues = useCallback(() => {
    updateUserContext({ values: valuesInput.trim() });
    setIsEditingValues(false);
  }, [valuesInput, updateUserContext]);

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

  const isEmpty =
    memory.preferences.length === 0 &&
    memory.goals.length === 0 &&
    memory.tasks.length === 0 &&
    memory.ideas.length === 0 &&
    memory.problems.length === 0 &&
    memory.constraints.length === 0 &&
    !userContext.values;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>Memory</Text>
        <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>
          Everything your coach knows about you. Edit or remove anything here.
        </Text>
      </View>

      <LifeAtlas
        values={userContext.values || ''}
        goals={memory.goals}
        habits={memory.habits}
        tasks={memory.tasks}
      />

      <View style={[styles.valuesSection, { backgroundColor: colors.surface, borderColor: colors.accentLight }]}>
        <View style={styles.valuesSectionHeader}>
          <Compass size={20} color={colors.accent} />
          <Text style={[styles.valuesSectionTitle, { color: colors.text }]}>My Core Values</Text>
          {!isEditingValues && (
            <Pressable
              style={styles.valuesEditButton}
              onPress={() => {
                setValuesInput(userContext.values || '');
                setIsEditingValues(true);
              }}
            >
              <Edit3 size={16} color={colors.accent} />
            </Pressable>
          )}
        </View>

        {isEditingValues ? (
          <View style={styles.valuesEditContainer}>
            <TextInput
              style={[styles.valuesInput, { color: colors.text, backgroundColor: colors.backgroundSecondary }]}
              value={valuesInput}
              onChangeText={setValuesInput}
              placeholder="What principles guide your life? (e.g., Intentional living, Deep work, Family first...)"
              placeholderTextColor={colors.textTertiary}
              multiline
              autoFocus
            />
            <View style={styles.valuesActions}>
              <Pressable style={styles.valuesCancelBtn} onPress={() => setIsEditingValues(false)}>
                <X size={18} color={colors.textSecondary} />
                <Text style={[styles.valuesCancelText, { color: colors.textSecondary }]}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.valuesSaveBtn, { backgroundColor: colors.accent }]} onPress={handleSaveValues}>
                <Check size={18} color={colors.textInverse} />
                <Text style={[styles.valuesSaveText, { color: colors.textInverse }]}>Save</Text>
              </Pressable>
            </View>
          </View>
        ) : userContext.values ? (
          <Text style={[styles.valuesText, { color: colors.text }]}>{userContext.values}</Text>
        ) : (
          <Pressable style={[styles.valuesEmptyState, { backgroundColor: colors.backgroundSecondary, borderColor: colors.border }]} onPress={() => setIsEditingValues(true)}>
            <Text style={[styles.valuesEmptyText, { color: colors.textTertiary }]}>
              Tap to add your core values and principles. Your coach will use these to give you more aligned guidance.
            </Text>
          </Pressable>
        )}
      </View>

      {isEmpty ? (
        <View style={styles.emptyState}>
          <Brain size={48} color={colors.textTertiary} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Memory is empty</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Start talking with your coach about your goals, preferences, and challenges. Your memory will build automatically.
          </Text>
        </View>
      ) : (
        <>
          {memory.preferences.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection('preferences')}
              >
                <Heart size={20} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferences & Values</Text>
                <Text style={[styles.sectionCount, { color: colors.textTertiary, backgroundColor: colors.backgroundSecondary }]}>{memory.preferences.length}</Text>
                {expandedSections.preferences ? (
                  <ChevronUp size={20} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={colors.textTertiary} />
                )}
              </Pressable>

              {expandedSections.preferences && (
                <View style={styles.sectionContent}>
                  {Object.entries(groupedPreferences).map(([category, prefs]) => (
                    <View key={category} style={styles.categoryGroup}>
                      <Text style={[styles.categoryLabel, { color: colors.accent }]}>{getCategoryLabel(category)}</Text>
                      {prefs.map((pref) => (
                        <View key={pref.id} style={[styles.memoryItem, { backgroundColor: colors.backgroundSecondary }]}>
                          {editingId === pref.id ? (
                            <View style={styles.editContainer}>
                              <TextInput
                                style={[styles.editInput, { color: colors.text, backgroundColor: colors.background }]}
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
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection('goals')}
              >
                <Target size={20} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Goals</Text>
                <Text style={[styles.sectionCount, { color: colors.textTertiary, backgroundColor: colors.backgroundSecondary }]}>{memory.goals.length}</Text>
                {expandedSections.goals ? (
                  <ChevronUp size={20} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={colors.textTertiary} />
                )}
              </Pressable>

              {expandedSections.goals && (
                <View style={styles.sectionContent}>
                  {memory.goals.map((goal) => (
                    <View key={goal.id} style={[styles.goalItem, { backgroundColor: colors.backgroundSecondary }]}>
                      <View style={styles.goalContent}>
                        <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
                        <Text style={[styles.goalDescription, { color: colors.textSecondary }]}>{goal.description}</Text>
                        <View style={styles.goalMeta}>
                          <View style={[
                            styles.badge,
                            { backgroundColor: colors.border },
                            goal.priority === 'high' && styles.badgeHigh,
                            goal.priority === 'medium' && styles.badgeMedium,
                          ]}>
                            <Text style={[styles.badgeText, { color: colors.textSecondary }]}>{goal.priority}</Text>
                          </View>
                          <View style={[
                            styles.badge,
                            { backgroundColor: colors.border },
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
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection('tasks')}
              >
                <CheckSquare size={20} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Tasks</Text>
                <Text style={[styles.sectionCount, { color: colors.textTertiary, backgroundColor: colors.backgroundSecondary }]}>{memory.tasks.length}</Text>
                {expandedSections.tasks ? (
                  <ChevronUp size={20} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={colors.textTertiary} />
                )}
              </Pressable>

              {expandedSections.tasks && (
                <View style={styles.sectionContent}>
                  {memory.tasks.map((task) => (
                    <View key={task.id} style={[styles.taskItem, { backgroundColor: colors.backgroundSecondary }]}>
                      <View style={styles.taskContent}>
                        <Text style={[
                          styles.taskTitle,
                          { color: colors.text },
                          task.status === 'completed' && { textDecorationLine: 'line-through' as const, color: colors.textTertiary },
                        ]}>
                          {task.title}
                        </Text>
                        {task.estimatedMinutes && (
                          <View style={styles.taskMeta}>
                            <Clock size={12} color={colors.textTertiary} />
                            <Text style={[styles.taskMetaText, { color: colors.textTertiary }]}>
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
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection('ideas')}
              >
                <Lightbulb size={20} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Ideas</Text>
                <Text style={[styles.sectionCount, { color: colors.textTertiary, backgroundColor: colors.backgroundSecondary }]}>{memory.ideas.length}</Text>
                {expandedSections.ideas ? (
                  <ChevronUp size={20} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={colors.textTertiary} />
                )}
              </Pressable>

              {expandedSections.ideas && (
                <View style={styles.sectionContent}>
                  {memory.ideas.map((idea) => (
                    <View key={idea.id} style={[styles.ideaItem, { backgroundColor: colors.backgroundSecondary }]}>
                      <Text style={[styles.ideaText, { color: colors.text }]}>{idea.content}</Text>
                      {idea.category && (
                        <Text style={[styles.ideaCategory, { color: colors.accent }]}>{idea.category}</Text>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {memory.problems.length > 0 && (
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection('problems')}
              >
                <AlertCircle size={20} color={colors.warning} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Challenges</Text>
                <Text style={[styles.sectionCount, { color: colors.textTertiary, backgroundColor: colors.backgroundSecondary }]}>{memory.problems.length}</Text>
                {expandedSections.problems ? (
                  <ChevronUp size={20} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={colors.textTertiary} />
                )}
              </Pressable>

              {expandedSections.problems && (
                <View style={styles.sectionContent}>
                  {memory.problems.map((problem) => (
                    <View key={problem.id} style={[styles.problemItem, { backgroundColor: colors.backgroundSecondary }]}>
                      <Text style={[styles.problemText, { color: colors.text }]}>{problem.description}</Text>
                      <View style={[
                        styles.badge,
                        { backgroundColor: colors.border },
                        problem.urgency === 'high' && styles.badgeHigh,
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
            <View style={[styles.section, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.sectionHeader}
                onPress={() => toggleSection('constraints')}
              >
                <Clock size={20} color={colors.textSecondary} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Constraints</Text>
                <Text style={[styles.sectionCount, { color: colors.textTertiary, backgroundColor: colors.backgroundSecondary }]}>{memory.constraints.length}</Text>
                {expandedSections.constraints ? (
                  <ChevronUp size={20} color={colors.textTertiary} />
                ) : (
                  <ChevronDown size={20} color={colors.textTertiary} />
                )}
              </Pressable>

              {expandedSections.constraints && (
                <View style={styles.sectionContent}>
                  {memory.constraints.map((constraint) => (
                    <View key={constraint.id} style={[styles.constraintItem, { backgroundColor: colors.backgroundSecondary }]}>
                      <Text style={[styles.constraintText, { color: colors.text }]}>{constraint.description}</Text>
                      <View style={[styles.badge, { backgroundColor: colors.border }]}>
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '700' as const,
    color: Colors.text,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600' as const,
    color: Colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    marginBottom: 20,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    flex: 1,
  },
  sectionCount: {
    fontSize: 14,
    color: Colors.textTertiary,
    backgroundColor: Colors.backgroundSecondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  sectionContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  categoryGroup: {
    marginBottom: 16,
  },
  categoryLabel: {
    fontSize: 13,
    fontWeight: '500' as const,
    color: Colors.accent,
    marginBottom: 8,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  memoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  memoryText: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  memoryActions: {
    flexDirection: 'row',
    gap: 12,
    marginLeft: 12,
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
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.background,
    borderRadius: 8,
    padding: 8,
    minHeight: 36,
  },
  editButton: {
    padding: 6,
  },
  goalItem: {
    flexDirection: 'row',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  goalContent: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 4,
  },
  goalDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  goalMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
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
    fontSize: 11,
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
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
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
    fontSize: 12,
    color: Colors.textTertiary,
  },
  ideaItem: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  ideaText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  ideaCategory: {
    fontSize: 12,
    color: Colors.accent,
    marginTop: 6,
    fontWeight: '500' as const,
  },
  problemItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  problemText: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  constraintItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  constraintText: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    lineHeight: 22,
  },
  valuesSection: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.accentLight,
  },
  valuesSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  valuesSectionTitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: Colors.text,
    flex: 1,
  },
  valuesEditButton: {
    padding: 4,
  },
  valuesText: {
    fontSize: 15,
    color: Colors.text,
    lineHeight: 24,
  },
  valuesEmptyState: {
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 16,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  valuesEmptyText: {
    fontSize: 14,
    color: Colors.textTertiary,
    lineHeight: 20,
    textAlign: 'center',
  },
  valuesEditContainer: {
    gap: 12,
  },
  valuesInput: {
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  valuesActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  valuesCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 6,
  },
  valuesCancelText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  valuesSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  valuesSaveText: {
    fontSize: 14,
    color: Colors.textInverse,
    fontWeight: '600' as const,
  },
});
