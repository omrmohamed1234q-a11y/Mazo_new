import React, { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  Pressable,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Target,
  CheckSquare,
  Lightbulb,
  AlertCircle,
  Clock,
  Sparkles,
  ChevronRight,
  Calendar,
  Heart,
  Brain,
  Zap,
  X,
  CalendarClock,
  MessageCircle,
  Flame,
  CheckCircle2,
  TrendingUp,
} from 'lucide-react-native';
import { useApp } from '@/providers/AppProvider';
import { useSubscription } from '@/providers/SubscriptionProvider';
import { useTheme } from '@/providers/ThemeProvider';
import { DetectedIntent } from '@/types';
import Colors from '@/constants/colors';
import { PersonalizedReadyScreen } from '@/components/PersonalizedReadyScreen';
import { AIFace } from '@/components/AIFace';
import { GrowthTimeline, TimelineItem } from '@/components/GrowthTimeline';

function getGreeting(): { greeting: string; subtitle: string } {
  const hour = new Date().getHours();
  if (hour < 6) return { greeting: 'Night owl mode', subtitle: 'Burning the midnight oil' };
  if (hour < 12) return { greeting: 'Good morning', subtitle: 'Starting fresh today' };
  if (hour < 17) return { greeting: 'Good afternoon', subtitle: 'Keep the momentum going' };
  if (hour < 21) return { greeting: 'Good evening', subtitle: 'Winding down the day' };
  return { greeting: 'Evening review', subtitle: 'Reflecting on today' };
}

function getEnergyLevel(memory: any): number {
  let energy = 40;
  if (memory.goals?.length > 0) energy += 10;
  if (memory.tasks?.length > 0) energy += 10;
  const completedTasks = memory.tasks?.filter((t: any) => t.status === 'completed')?.length || 0;
  const totalTasks = memory.tasks?.length || 0;
  if (totalTasks > 0) energy += Math.round((completedTasks / totalTasks) * 20);
  if (memory.preferences?.length > 0) energy += 5;
  if (memory.ideas?.length > 0) energy += 5;
  if (memory.dailyPlan) energy += 10;
  return Math.min(energy, 100);
}

function getFaceExpression(energy: number): 'happy' | 'curious' | 'thinking' | 'proud' {
  if (energy >= 80) return 'proud';
  if (energy >= 60) return 'happy';
  if (energy >= 40) return 'curious';
  return 'thinking';
}

function EnergyRing({ energy, size, colors }: { energy: number; size: number; colors: any }) {
  const ringAnim1 = useRef(new Animated.Value(0.15)).current;
  const ringAnim2 = useRef(new Animated.Value(0.1)).current;
  const ringAnim3 = useRef(new Animated.Value(0.06)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const breathe = (anim: Animated.Value, base: number, peak: number, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: peak, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(anim, { toValue: base, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );

    const s = Animated.loop(
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.02, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1, duration: 2500, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );

    const a1 = breathe(ringAnim1, 0.12, 0.22, 2000);
    const a2 = breathe(ringAnim2, 0.08, 0.15, 2800);
    const a3 = breathe(ringAnim3, 0.04, 0.1, 3500);

    a1.start(); a2.start(); a3.start(); s.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); s.stop(); };
  }, []);

  const ringColor = colors.accent;

  return (
    <Animated.View style={[styles.energyRingContainer, { transform: [{ scale: scaleAnim }] }]}>
      <Animated.View style={[styles.ring, { width: size + 100, height: size + 100, borderRadius: (size + 100) / 2, backgroundColor: ringColor, opacity: ringAnim3 }]} />
      <Animated.View style={[styles.ring, { width: size + 60, height: size + 60, borderRadius: (size + 60) / 2, backgroundColor: ringColor, opacity: ringAnim2 }]} />
      <Animated.View style={[styles.ring, { width: size + 28, height: size + 28, borderRadius: (size + 28) / 2, backgroundColor: ringColor, opacity: ringAnim1 }]} />
      <AIFace expression={getFaceExpression(energy)} size={size} />
    </Animated.View>
  );
}

export default function SystemScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    state,
    generateDailyPlan,
    generateWeeklyDirection,
    isGeneratingPlan,
    isGeneratingWeekly,
    updateTask,
    clearIntent,
    generateSchedule,
    isGeneratingSchedule,
    triggerSystemReadyScreen,
    dismissSystemReadyScreen,
    triggerCelebration,
    unlockSession,
  } = useApp();
  const { isPro } = useSubscription();
  const { colors } = useTheme();

  const { memory, detectedIntents, schedulingData, showSystemReadyScreen, hasSeenSystemReady, sessions, selectedCoachId } = state;
  const activeGoals = memory.goals.filter((g) => g.status === 'active');
  const pendingTasks = memory.tasks.filter((t) => t.status === 'pending');
  const completedTasks = memory.tasks.filter((t) => t.status === 'completed');
  const openProblems = memory.problems.filter((p) => p.status === 'open');

  const totalInsights = memory.preferences.length + memory.goals.length + memory.tasks.length;
  const personalizedTopic = memory.goals.length > 0
    ? 'your goals'
    : memory.preferences.length > 0
      ? 'your journey'
      : 'your experience';

  const isEmpty =
    activeGoals.length === 0 &&
    pendingTasks.length === 0 &&
    memory.ideas.length === 0 &&
    openProblems.length === 0;

  const energy = useMemo(() => getEnergyLevel(memory), [memory]);
  const { greeting, subtitle } = useMemo(() => getGreeting(), []);

  useEffect(() => {
    if (!hasSeenSystemReady && totalInsights >= 3) {
      triggerSystemReadyScreen();
    }
  }, [hasSeenSystemReady, totalInsights, triggerSystemReadyScreen]);

  const getIntentIcon = (type: DetectedIntent) => {
    const icons: Record<DetectedIntent, React.ReactNode> = {
      scheduling: <Calendar size={18} color={colors.textInverse} />,
      goal_setting: <Target size={18} color={colors.textInverse} />,
      reflection: <Brain size={18} color={colors.textInverse} />,
      preference_sharing: <Heart size={18} color={colors.textInverse} />,
      problem_solving: <AlertCircle size={18} color={colors.textInverse} />,
      planning: <Lightbulb size={18} color={colors.textInverse} />,
      general: <Sparkles size={18} color={colors.textInverse} />,
    };
    return icons[type];
  };

  const handleIntentAction = useCallback((intentId: string, type: DetectedIntent) => {
    if (type === 'scheduling') {
      if (schedulingData.isComplete) {
        generateSchedule(undefined);
      } else {
        router.push('/(tabs)/chat');
      }
    } else if (type === 'preference_sharing') {
      router.push('/(tabs)/memory');
    } else {
      router.push('/(tabs)/chat');
    }
    clearIntent(intentId);
  }, [schedulingData.isComplete, generateSchedule, clearIntent, router]);

  const handleRefresh = useCallback(() => {
    generateDailyPlan(undefined);
    generateWeeklyDirection(undefined);
  }, [generateDailyPlan, generateWeeklyDirection]);

  const handleGeneratePlan = useCallback(() => {
    if (!isPro && !memory.dailyPlan) {
      generateDailyPlan(undefined);
    } else if (isPro) {
      generateDailyPlan(undefined);
    } else {
      router.push('/paywall');
    }
  }, [isPro, memory.dailyPlan, generateDailyPlan, router]);

  const handleToggleTask = useCallback(
    (taskId: string, currentStatus: string) => {
      const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
      const task = memory.tasks.find(t => t.id === taskId);
      updateTask(taskId, { status: newStatus as 'pending' | 'completed' });

      if (newStatus === 'completed' && selectedCoachId) {
        const currentSession = sessions[selectedCoachId];
        if (currentSession?.sessionLocked && currentSession?.pendingActionTaskId) {
          if (task?.title) {
            triggerCelebration(task.title);
            unlockSession(selectedCoachId);
          }
        }
      }
    },
    [updateTask, selectedCoachId, sessions, memory.tasks, triggerCelebration, unlockSession]
  );

  if (showSystemReadyScreen) {
    return (
      <PersonalizedReadyScreen
        preferencesCount={totalInsights}
        personalizedTopic={personalizedTopic}
        onContinue={dismissSystemReadyScreen}
      />
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isGeneratingPlan || isGeneratingWeekly}
          onRefresh={handleRefresh}
          tintColor={colors.accent}
        />
      }
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={[styles.headerLabel, { color: colors.textTertiary }]}>YOUR JOURNEY</Text>
          <Text style={[styles.headerGreeting, { color: colors.text }]}>{greeting}</Text>
          <Text style={[styles.headerSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: energy >= 60 ? `${colors.accent}18` : `${colors.warning}18` }]}>
          <View style={[styles.statusDot, { backgroundColor: energy >= 60 ? colors.accent : colors.warning }]} />
          <Text style={[styles.statusText, { color: energy >= 60 ? colors.accent : colors.warning }]}>
            {energy >= 80 ? 'Thriving' : energy >= 60 ? 'Active' : energy >= 40 ? 'Building' : 'Starting'}
          </Text>
        </View>
      </View>

      {/* Energy Ring */}
      <View style={styles.energySection}>
        <EnergyRing energy={energy} size={120} colors={colors} />
        <View style={[styles.energyLabel, { backgroundColor: colors.surface }]}>
          <Text style={[styles.energyTitle, { color: colors.textSecondary }]}>GROWTH ENERGY</Text>
          <Text style={[styles.energyValue, { color: colors.text }]}>{energy}%</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Pressable
          style={[styles.actionChip, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
          onPress={() => router.push('/(tabs)/chat')}
        >
          <MessageCircle size={16} color={colors.accent} />
          <Text style={[styles.actionChipText, { color: colors.text }]}>Check In</Text>
        </Pressable>
        <Pressable
          style={[styles.actionChip, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
          onPress={() => router.push('/(tabs)/chat')}
        >
          <Target size={16} color={colors.accent} />
          <Text style={[styles.actionChipText, { color: colors.text }]}>New Goal</Text>
        </Pressable>
        <Pressable
          style={[styles.actionChip, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
          onPress={() => router.push('/(tabs)/chat')}
        >
          <Brain size={16} color={colors.accent} />
          <Text style={[styles.actionChipText, { color: colors.text }]}>Reflect</Text>
        </Pressable>
        <Pressable
          style={[styles.actionChip, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}
          onPress={() => router.push('/(tabs)/chat')}
        >
          <Sparkles size={16} color={colors.accent} />
          <Text style={[styles.actionChipText, { color: colors.text }]}>Zen Mode</Text>
        </Pressable>
      </View>

      {/* Actions Available */}
      {detectedIntents.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Zap size={18} color={colors.accent} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Actions Available</Text>
          </View>
          {detectedIntents.map((intent) => (
            <View key={intent.id} style={[styles.actionCard, { backgroundColor: colors.surface }]}>
              <Pressable
                style={styles.actionButton}
                onPress={() => handleIntentAction(intent.id, intent.type)}
              >
                <View style={[styles.actionIconContainer, { backgroundColor: colors.accent }]}>
                  {getIntentIcon(intent.type)}
                </View>
                <View style={styles.actionContent}>
                  <Text style={[styles.actionLabel, { color: colors.text }]}>{intent.label}</Text>
                  <Text style={[styles.actionDesc, { color: colors.textSecondary }]}>{intent.description}</Text>
                </View>
                <ChevronRight size={18} color={colors.textTertiary} />
              </Pressable>
              <Pressable style={styles.dismissBtn} onPress={() => clearIntent(intent.id)} hitSlop={8}>
                <X size={14} color={colors.textTertiary} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {/* Stats Row */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.accent}15` }]}>
            <Target size={18} color={colors.accent} />
          </View>
          <Text style={[styles.statValue, { color: colors.text }]}>{activeGoals.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Goals</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.accent}15` }]}>
            <CheckSquare size={18} color={colors.accent} />
          </View>
          <Text style={[styles.statValue, { color: colors.text }]}>{pendingTasks.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Tasks</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.accent}15` }]}>
            <Lightbulb size={18} color={colors.accent} />
          </View>
          <Text style={[styles.statValue, { color: colors.text }]}>{memory.ideas.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Ideas</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.statIcon, { backgroundColor: `${colors.accent}15` }]}>
            <CheckCircle2 size={18} color={colors.accent} />
          </View>
          <Text style={[styles.statValue, { color: colors.text }]}>{completedTasks.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Done</Text>
        </View>
      </View>

      {/* Quick Access Cards */}
      <View style={styles.quickAccessRow}>
        <Pressable
          style={[styles.quickAccessCard, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/(tabs)/schedules')}
        >
          <View style={[styles.quickAccessIconWrap, { backgroundColor: `${colors.accent}12` }]}>
            <CalendarClock size={20} color={colors.accent} />
          </View>
          <View style={styles.quickAccessContent}>
            <Text style={[styles.quickAccessTitle, { color: colors.text }]}>Schedule</Text>
            <Text style={[styles.quickAccessSub, { color: colors.textSecondary }]}>
              {memory.scheduleItems.length > 0
                ? `${memory.scheduleItems.filter(i => !i.isCompleted).length} items pending`
                : 'Plan your day'}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textTertiary} />
        </Pressable>

        <Pressable
          style={[styles.quickAccessCard, { backgroundColor: colors.surface }]}
          onPress={() => router.push('/(tabs)/memory')}
        >
          <View style={[styles.quickAccessIconWrap, { backgroundColor: `${colors.cardHighlight}15` }]}>
            <Brain size={20} color={colors.cardHighlight} />
          </View>
          <View style={styles.quickAccessContent}>
            <Text style={[styles.quickAccessTitle, { color: colors.text }]}>Memory</Text>
            <Text style={[styles.quickAccessSub, { color: colors.textSecondary }]}>
              {memory.preferences.length + memory.goals.length > 0
                ? `${memory.preferences.length + memory.goals.length} insights stored`
                : 'Your context'}
            </Text>
          </View>
          <ChevronRight size={16} color={colors.textTertiary} />
        </Pressable>
      </View>

      {/* Empty State */}
      {isEmpty && detectedIntents.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Your Journey Starts Here</Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Start a coaching session and I'll organize your goals, tasks, and insights here automatically.
          </Text>
          <Pressable
            style={[styles.startBtn, { backgroundColor: colors.text }]}
            onPress={() => router.push('/(tabs)/chat')}
          >
            <MessageCircle size={18} color={colors.background} />
            <Text style={[styles.startBtnText, { color: colors.background }]}>Start Coaching</Text>
          </Pressable>
        </View>
      ) : !isEmpty ? (
        <>
          {/* Today's Focus */}
          {memory.dailyPlan && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Flame size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Today's Focus</Text>
              </View>
              <View style={[styles.focusCard, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
                <Text style={[styles.focusText, { color: colors.text }]}>{memory.dailyPlan.focus}</Text>
                {memory.dailyPlan.insights.length > 0 && (
                  <View style={styles.insightsWrap}>
                    {memory.dailyPlan.insights.map((insight: string, index: number) => (
                      <View key={index} style={styles.insightRow}>
                        <Lightbulb size={13} color={colors.accent} />
                        <Text style={[styles.insightText, { color: colors.textSecondary }]}>{insight}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* This Week */}
          {memory.weeklyDirection && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <TrendingUp size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>This Week</Text>
              </View>
              <View style={[styles.weeklyCard, { backgroundColor: colors.surface }]}>
                {memory.weeklyDirection.mainGoals.map((goal: string, index: number) => (
                  <View key={index} style={styles.weeklyGoal}>
                    <View style={[styles.weeklyDot, { backgroundColor: colors.accent }]} />
                    <Text style={[styles.weeklyGoalText, { color: colors.text }]}>{goal}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Generate Plan */}
          {!memory.dailyPlan && (
            <Pressable
              style={[styles.generateBtn, { backgroundColor: colors.accent }]}
              onPress={handleGeneratePlan}
              disabled={isGeneratingPlan}
            >
              <Sparkles size={18} color={colors.textInverse} />
              <Text style={[styles.generateBtnText, { color: colors.textInverse }]}>
                {isGeneratingPlan ? 'Generating...' : 'Generate Daily Plan'}
              </Text>
            </Pressable>
          )}

          {/* Active Goals */}
          {activeGoals.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Target size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Active Goals</Text>
                <View style={[styles.countBadge, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={[styles.countText, { color: colors.textTertiary }]}>{activeGoals.length}</Text>
                </View>
              </View>
              {activeGoals.slice(0, 5).map((goal) => (
                <View key={goal.id} style={[styles.goalItem, { backgroundColor: colors.surface }]}>
                  <View style={styles.goalContent}>
                    <Text style={[styles.goalTitle, { color: colors.text }]}>{goal.title}</Text>
                    <Text style={[styles.goalDesc, { color: colors.textSecondary }]} numberOfLines={2}>
                      {goal.description}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.priorityBadge,
                      { backgroundColor: colors.backgroundSecondary },
                      goal.priority === 'high' && { backgroundColor: `${colors.error}18` },
                      goal.priority === 'medium' && { backgroundColor: `${colors.warning}18` },
                    ]}
                  >
                    <Text style={[styles.priorityText, { color: colors.textSecondary }]}>{goal.priority}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Pending Tasks */}
          {pendingTasks.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <CheckSquare size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Tasks</Text>
                <View style={[styles.countBadge, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={[styles.countText, { color: colors.textTertiary }]}>{pendingTasks.length}</Text>
                </View>
              </View>
              {pendingTasks.slice(0, 6).map((task) => (
                <Pressable
                  key={task.id}
                  style={[styles.taskItem, { backgroundColor: colors.surface }]}
                  onPress={() => handleToggleTask(task.id, task.status)}
                >
                  <View
                    style={[
                      styles.taskCheckbox,
                      { borderColor: colors.border },
                      task.status === 'completed' && { backgroundColor: colors.accent, borderColor: colors.accent },
                    ]}
                  />
                  <View style={styles.taskContent}>
                    <Text
                      style={[
                        styles.taskTitle,
                        { color: colors.text },
                        task.status === 'completed' && { textDecorationLine: 'line-through', color: colors.textTertiary },
                      ]}
                    >
                      {task.title}
                    </Text>
                    {task.estimatedMinutes && (
                      <View style={styles.taskMeta}>
                        <Clock size={11} color={colors.textTertiary} />
                        <Text style={[styles.taskMetaText, { color: colors.textTertiary }]}>
                          {task.estimatedMinutes} min
                        </Text>
                      </View>
                    )}
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* Ideas */}
          {memory.ideas.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Lightbulb size={18} color={colors.accent} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Ideas</Text>
                <View style={[styles.countBadge, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={[styles.countText, { color: colors.textTertiary }]}>{memory.ideas.length}</Text>
                </View>
              </View>
              {memory.ideas.slice(0, 4).map((idea) => (
                <View key={idea.id} style={[styles.ideaItem, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.ideaText, { color: colors.text }]}>{idea.content}</Text>
                  {idea.category && (
                    <Text style={[styles.ideaCategory, { color: colors.accent }]}>{idea.category}</Text>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Open Challenges */}
          {openProblems.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <AlertCircle size={18} color={colors.warning} />
                <Text style={[styles.sectionTitle, { color: colors.text }]}>Open Challenges</Text>
                <View style={[styles.countBadge, { backgroundColor: colors.backgroundSecondary }]}>
                  <Text style={[styles.countText, { color: colors.textTertiary }]}>{openProblems.length}</Text>
                </View>
              </View>
              {openProblems.slice(0, 4).map((problem) => (
                <View key={problem.id} style={[styles.problemItem, { backgroundColor: colors.surface }]}>
                  <Text style={[styles.problemText, { color: colors.text }]}>{problem.description}</Text>
                  <View
                    style={[
                      styles.urgencyBadge,
                      { backgroundColor: colors.backgroundSecondary },
                      problem.urgency === 'high' && { backgroundColor: `${colors.error}18` },
                    ]}
                  >
                    <Text style={[styles.urgencyText, { color: colors.textSecondary }]}>{problem.urgency}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Growth Timeline */}
          {(() => {
            const timelineItems: TimelineItem[] = [
              ...memory.goals.slice(0, 3).map(g => ({
                id: g.id || `goal-${g.title}`,
                icon: '🎯',
                title: g.title,
                date: 'Goal',
                type: 'goal' as const,
              })),
              ...memory.preferences.slice(0, 3).map((p, i) => ({
                id: `insight-${i}`,
                icon: '💡',
                title: p.value,
                date: 'Insight',
                type: 'insight' as const,
              })),
            ];
            if (timelineItems.length > 0) {
              return (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <TrendingUp size={18} color={colors.accent} />
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Journey</Text>
                  </View>
                  <GrowthTimeline items={timelineItems} />
                </View>
              );
            }
            return null;
          })()}

          {/* Chat Prompt */}
          <Pressable
            style={[styles.chatPrompt, { borderColor: colors.borderLight }]}
            onPress={() => router.push('/(tabs)/chat')}
          >
            <Text style={[styles.chatPromptText, { color: colors.accent }]}>
              Tell your coach about your day
            </Text>
            <ChevronRight size={18} color={colors.accent} />
          </Pressable>
        </>
      ) : null}

      {isGeneratingSchedule && (
        <View style={[styles.loadingOverlay, { backgroundColor: colors.surface }]}>
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Generating your schedule...</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  headerLeft: {
    flex: 1,
  },
  headerLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  headerGreeting: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: '400',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 6,
    marginTop: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  energySection: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 4,
  },
  energyRingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 240,
    height: 240,
  },
  ring: {
    position: 'absolute',
  },
  energyLabel: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 16,
    marginTop: -8,
    // @ts-ignore
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  energyTitle: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  energyValue: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
    flexWrap: 'wrap',
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
  },
  actionChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  countText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 6,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  quickAccessRow: {
    gap: 10,
    marginBottom: 24,
  },
  quickAccessCard: {
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  quickAccessIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickAccessContent: {
    flex: 1,
  },
  quickAccessTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  quickAccessSub: {
    fontSize: 12,
  },
  actionCard: {
    borderRadius: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  actionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContent: {
    flex: 1,
  },
  actionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  actionDesc: {
    fontSize: 12,
  },
  dismissBtn: {
    padding: 14,
  },
  emptyCard: {
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
  },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 24,
    gap: 10,
  },
  startBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  focusCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
  },
  focusText: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
  },
  insightsWrap: {
    marginTop: 14,
    gap: 8,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  insightText: {
    fontSize: 13,
    flex: 1,
    lineHeight: 19,
  },
  weeklyCard: {
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  weeklyGoal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weeklyDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  weeklyGoalText: {
    fontSize: 14,
    flex: 1,
  },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 10,
    marginBottom: 24,
  },
  generateBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  goalItem: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  goalContent: {
    flex: 1,
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 3,
  },
  goalDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  taskItem: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  taskCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
  },
  taskContent: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  taskMetaText: {
    fontSize: 11,
  },
  ideaItem: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
  },
  ideaText: {
    fontSize: 14,
    lineHeight: 21,
  },
  ideaCategory: {
    fontSize: 11,
    marginTop: 6,
    fontWeight: '600',
  },
  problemItem: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  problemText: {
    fontSize: 14,
    flex: 1,
    lineHeight: 21,
  },
  urgencyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  urgencyText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  chatPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 6,
    marginTop: 4,
    borderTopWidth: 1,
  },
  chatPromptText: {
    fontSize: 14,
    fontWeight: '500',
  },
  loadingOverlay: {
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginTop: 20,
  },
  loadingText: {
    fontSize: 14,
  },
});
