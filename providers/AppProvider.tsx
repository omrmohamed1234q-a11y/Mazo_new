import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { AppState, UserContext, Session, Message, Memory, Goal, Task, Preference, SchedulingData, GeneratedSchedule, QuestionsSession, AIQuestion, ScheduleItem, Habit, Idea, Problem, AIActionResult, CustomCoach } from '@/types';
import { FREE_MESSAGE_LIMIT } from '@/constants/coaches';
import { extractMemoryFromConversation, generateDailyPlan, generateWeeklyDirection } from '@/services/memory';
import { detectIntentFromMessage, generateSchedule, parseScheduleFromResponse } from '@/services/intent';

const STORAGE_KEY = 'coach_app_state';

const defaultUserContext: UserContext = {
  name: '',
  age: '',
  values: '',
  beliefs: '',
  currentProjects: '',
  currentFocus: '',
  constraints: '',
  workStyle: '',
  energyLevel: '',
  lastUpdated: Date.now(),
};

const defaultMemory: Memory = {
  goals: [],
  tasks: [],
  habits: [],
  ideas: [],
  problems: [],
  constraints: [],
  preferences: [],
  schedules: [],
  scheduleItems: [],
  currentDayIndex: 0,
  lastExtractedAt: 0,
};

const defaultSchedulingData: SchedulingData = {
  isComplete: false,
};

const defaultAppState: AppState = {
  selectedCoachId: null,
  userContext: defaultUserContext,
  sessions: {},
  memory: defaultMemory,
  freeMessagesUsed: 0,
  onboardingComplete: false,
  preferredTone: 'balanced',
  detectedIntents: [],
  schedulingData: defaultSchedulingData,
  pendingSchedule: null,
  questionsSession: null,
  showQuestionsPrompt: false,
  hasSeenSystemReady: false,
  showSystemReadyScreen: false,
  customCoaches: [],
  showCelebration: false,
  celebrationTaskTitle: null,
};

export const [AppProvider, useApp] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AppState>(defaultAppState);
  const [isLoaded, setIsLoaded] = useState(false);

  const { data: storedState } = useQuery({
    queryKey: ['appState'],
    queryFn: async () => {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as AppState;
        return {
          ...defaultAppState,
          ...parsed,
          memory: { ...defaultMemory, ...parsed.memory },
        };
      }
      return defaultAppState;
    },
    staleTime: Infinity,
  });

  useEffect(() => {
    if (storedState) {
      setState(storedState);
      setIsLoaded(true);
    }
  }, [storedState]);

  const persistMutation = useMutation({
    mutationFn: async (newState: AppState) => {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
      return newState;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appState'] });
    },
  });

  const { mutate: persistState } = persistMutation;

  const updateState = useCallback((updates: Partial<AppState>) => {
    setState((prev) => {
      const newState = { ...prev, ...updates };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const selectCoach = useCallback((coachId: string) => {
    updateState({ selectedCoachId: coachId });
  }, [updateState]);

  const updateUserContext = useCallback((context: Partial<UserContext>) => {
    setState((prev) => {
      const newContext = {
        ...prev.userContext,
        ...context,
        lastUpdated: Date.now(),
      };
      const newState = { ...prev, userContext: newContext };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const addMessage = useCallback((coachId: string, message: Message) => {
    setState((prev) => {
      const now = Date.now();
      const existingSession = prev.sessions[coachId] || {
        coachId,
        messages: [],
        lastMessageAt: now,
        currentPhase: 'opening' as const,
        phaseHistory: ['opening' as const],
        phaseStartedAt: now,
        actionIdentified: false,
        sessionStartTime: now,
        lastActionBlockAt: null,
        sessionLocked: false,
        pendingActionTaskId: null,
      };

      const newSession: Session = {
        ...existingSession,
        messages: [...existingSession.messages, message],
        lastMessageAt: now,
        // Preserve phase fields if they exist, otherwise initialize
        currentPhase: existingSession.currentPhase || 'opening',
        phaseHistory: existingSession.phaseHistory || ['opening'],
        phaseStartedAt: existingSession.phaseStartedAt || now,
        actionIdentified: existingSession.actionIdentified || false,
        sessionStartTime: existingSession.sessionStartTime || now,
        lastActionBlockAt: existingSession.lastActionBlockAt || null,
        sessionLocked: existingSession.sessionLocked || false,
        pendingActionTaskId: existingSession.pendingActionTaskId || null,
      };

      const newFreeMessagesUsed = message.role === 'user'
        ? prev.freeMessagesUsed + 1
        : prev.freeMessagesUsed;

      const newState = {
        ...prev,
        sessions: { ...prev.sessions, [coachId]: newSession },
        freeMessagesUsed: newFreeMessagesUsed,
      };

      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const getSession = useCallback((coachId: string): Session | null => {
    return state.sessions[coachId] || null;
  }, [state.sessions]);

  const clearSession = useCallback((coachId: string) => {
    setState((prev) => {
      const newSessions = { ...prev.sessions };
      delete newSessions[coachId];
      const newState = { ...prev, sessions: newSessions };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  // Update session phase for structured coaching flow
  const updateSessionPhase = useCallback((coachId: string, newPhase: Session['currentPhase']) => {
    setState((prev) => {
      const existingSession = prev.sessions[coachId];
      if (!existingSession) return prev;

      const newSession: Session = {
        ...existingSession,
        currentPhase: newPhase,
        phaseHistory: [...(existingSession.phaseHistory || []), newPhase],
        phaseStartedAt: Date.now(),
      };

      const newState = {
        ...prev,
        sessions: { ...prev.sessions, [coachId]: newSession },
      };

      persistState(newState);
      return newState;
    });
  }, [persistState]);

  // Mark that an action block was identified in the session
  const markActionIdentified = useCallback((coachId: string) => {
    setState((prev) => {
      const existingSession = prev.sessions[coachId];
      if (!existingSession) return prev;

      const newSession: Session = {
        ...existingSession,
        actionIdentified: true,
        lastActionBlockAt: Date.now(),
      };

      const newState = {
        ...prev,
        sessions: { ...prev.sessions, [coachId]: newSession },
      };

      persistState(newState);
      return newState;
    });
  }, [persistState]);

  // Lock session until task is completed (hard close)
  const lockSession = useCallback((coachId: string, taskId: string) => {
    setState((prev) => {
      const existingSession = prev.sessions[coachId];
      if (!existingSession) return prev;

      const newSession: Session = {
        ...existingSession,
        sessionLocked: true,
        pendingActionTaskId: taskId,
        currentPhase: 'exit',
      };

      const newState = {
        ...prev,
        sessions: { ...prev.sessions, [coachId]: newSession },
      };

      persistState(newState);
      return newState;
    });
  }, [persistState]);

  // Unlock session when task is completed
  const unlockSession = useCallback((coachId: string) => {
    setState((prev) => {
      const existingSession = prev.sessions[coachId];
      if (!existingSession) return prev;

      // Reset session for fresh start
      const now = Date.now();
      const newSession: Session = {
        ...existingSession,
        sessionLocked: false,
        pendingActionTaskId: null,
        currentPhase: 'opening',
        actionIdentified: false,
        sessionStartTime: now,
        phaseStartedAt: now,
      };

      const newState = {
        ...prev,
        sessions: { ...prev.sessions, [coachId]: newSession },
      };

      persistState(newState);
      return newState;
    });
  }, [persistState]);

  // Trigger celebration when task is completed
  const triggerCelebration = useCallback((taskTitle?: string) => {
    setState((prev) => ({
      ...prev,
      showCelebration: true,
      celebrationTaskTitle: taskTitle || null,
    }));
  }, []);

  // Dismiss celebration modal
  const dismissCelebration = useCallback(() => {
    setState((prev) => ({
      ...prev,
      showCelebration: false,
      celebrationTaskTitle: null,
    }));
  }, []);

  const extractMemoryMutation = useMutation({
    mutationFn: async (conversationText: string) => {
      return extractMemoryFromConversation(conversationText, state.memory);
    },
    onSuccess: (extracted) => {
      setState((prev) => {
        const newMemory: Memory = {
          ...prev.memory,
          goals: [...prev.memory.goals, ...(extracted.goals || [])],
          tasks: [...prev.memory.tasks, ...(extracted.tasks || [])],
          habits: [...prev.memory.habits, ...(extracted.habits || [])],
          ideas: [...prev.memory.ideas, ...(extracted.ideas || [])],
          problems: [...prev.memory.problems, ...(extracted.problems || [])],
          constraints: [...prev.memory.constraints, ...(extracted.constraints || [])],
          lastExtractedAt: extracted.lastExtractedAt || Date.now(),
        };
        const newState = { ...prev, memory: newMemory };
        persistState(newState);
        return newState;
      });
    },
  });

  const { mutate: extractMemory } = extractMemoryMutation;

  const updateMemory = useCallback((updates: Partial<Memory>) => {
    setState((prev) => {
      const newMemory = { ...prev.memory, ...updates };
      const newState = { ...prev, memory: newMemory };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const updateGoal = useCallback((goalId: string, updates: Partial<Goal>) => {
    setState((prev) => {
      const newGoals = prev.memory.goals.map((g) =>
        g.id === goalId ? { ...g, ...updates, updatedAt: Date.now() } : g
      );
      const newState = {
        ...prev,
        memory: { ...prev.memory, goals: newGoals },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const updateTask = useCallback((taskId: string, updates: Partial<Task>) => {
    setState((prev) => {
      const newTasks = prev.memory.tasks.map((t) =>
        t.id === taskId ? { ...t, ...updates } : t
      );
      const newState = {
        ...prev,
        memory: { ...prev.memory, tasks: newTasks },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const generatePlanMutation = useMutation({
    mutationFn: async (availableTime?: string) => {
      return generateDailyPlan(state.memory, availableTime);
    },
    onSuccess: (plan) => {
      if (plan) {
        updateMemory({ dailyPlan: plan });
      }
    },
  });

  const generateWeeklyMutation = useMutation({
    mutationFn: async () => {
      return generateWeeklyDirection(state.memory);
    },
    onSuccess: (direction) => {
      if (direction) {
        updateMemory({ weeklyDirection: direction });
      }
    },
  });

  const detectIntentMutation = useMutation({
    mutationFn: async ({ message, context }: { message: string; context: string }) => {
      return detectIntentFromMessage(message, context);
    },
    onSuccess: (result) => {
      if (result.extractedPreferences.length > 0) {
        const now = Date.now();
        const newPreferences: Preference[] = result.extractedPreferences.map((p, i) => ({
          id: `pref-${now}-${i}`,
          key: p.key,
          value: p.value,
          category: p.category as Preference['category'],
          createdAt: now,
        }));

        setState((prev) => {
          const existingKeys = prev.memory.preferences.map(p => p.value.toLowerCase());
          const uniquePrefs = newPreferences.filter(p => !existingKeys.includes(p.value.toLowerCase()));

          if (uniquePrefs.length === 0) return prev;

          const newState = {
            ...prev,
            memory: {
              ...prev.memory,
              preferences: [...prev.memory.preferences, ...uniquePrefs],
            },
          };
          persistState(newState);
          return newState;
        });
      }

      if (result.action) {
        setState((prev) => {
          const existingIds = prev.detectedIntents.map(i => i.type);
          if (existingIds.includes(result.action!.type)) return prev;

          const newState = {
            ...prev,
            detectedIntents: [...prev.detectedIntents.slice(-4), result.action!],
          };
          persistState(newState);
          return newState;
        });
      }

      if (result.schedulingInfo && Object.keys(result.schedulingInfo).length > 0) {
        setState((prev) => {
          const newSchedulingData: SchedulingData = {
            ...prev.schedulingData,
            availableTime: result.schedulingInfo.availableTime || prev.schedulingData.availableTime,
            activities: result.schedulingInfo.activities || prev.schedulingData.activities,
            constraints: result.schedulingInfo.constraints || prev.schedulingData.constraints,
            isComplete: !!(result.schedulingInfo.availableTime && result.schedulingInfo.activities?.length),
          };
          const newState = { ...prev, schedulingData: newSchedulingData };
          persistState(newState);
          return newState;
        });
      }
    },
  });

  const generateScheduleMutation = useMutation({
    mutationFn: async () => {
      return generateSchedule(state.schedulingData, state.memory);
    },
    onSuccess: (schedule) => {
      if (schedule) {
        setState((prev) => {
          const newState = {
            ...prev,
            memory: {
              ...prev.memory,
              schedules: [...prev.memory.schedules, schedule],
            },
            schedulingData: {
              ...prev.schedulingData,
              generatedSchedule: schedule,
            },
          };
          persistState(newState);
          return newState;
        });
      }
    },
  });

  const completeOnboarding = useCallback((preferredTone: 'direct' | 'supportive' | 'balanced') => {
    updateState({ onboardingComplete: true, preferredTone });
  }, [updateState]);

  const clearIntent = useCallback((intentId: string) => {
    setState((prev) => {
      const newState = {
        ...prev,
        detectedIntents: prev.detectedIntents.filter(i => i.id !== intentId),
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const updatePreference = useCallback((prefId: string, updates: Partial<Preference>) => {
    setState((prev) => {
      const newPreferences = prev.memory.preferences.map((p) =>
        p.id === prefId ? { ...p, ...updates } : p
      );
      const newState = {
        ...prev,
        memory: { ...prev.memory, preferences: newPreferences },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const deletePreference = useCallback((prefId: string) => {
    setState((prev) => {
      const newPreferences = prev.memory.preferences.filter((p) => p.id !== prefId);
      const newState = {
        ...prev,
        memory: { ...prev.memory, preferences: newPreferences },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const deleteGoal = useCallback((goalId: string) => {
    setState((prev) => {
      const newGoals = prev.memory.goals.filter((g) => g.id !== goalId);
      const newState = {
        ...prev,
        memory: { ...prev.memory, goals: newGoals },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => {
      const newTasks = prev.memory.tasks.filter((t) => t.id !== taskId);
      const newState = {
        ...prev,
        memory: { ...prev.memory, tasks: newTasks },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const resetSchedulingData = useCallback(() => {
    setState((prev) => {
      const newState = { ...prev, schedulingData: defaultSchedulingData };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const parseScheduleMutation = useMutation({
    mutationFn: async (response: string) => {
      return parseScheduleFromResponse(response);
    },
    onSuccess: (schedule) => {
      if (schedule) {
        setState((prev) => {
          const newState = { ...prev, pendingSchedule: schedule };
          return newState;
        });
      }
    },
  });

  const setPendingSchedule = useCallback((schedule: GeneratedSchedule | null) => {
    setState((prev) => ({ ...prev, pendingSchedule: schedule }));
  }, []);

  const approveSchedule = useCallback(() => {
    setState((prev) => {
      if (!prev.pendingSchedule) return prev;

      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          schedules: [...prev.memory.schedules, prev.pendingSchedule],
        },
        schedulingData: {
          ...prev.schedulingData,
          generatedSchedule: prev.pendingSchedule,
        },
        pendingSchedule: null,
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const rejectSchedule = useCallback(() => {
    setState((prev) => ({ ...prev, pendingSchedule: null }));
  }, []);

  const addScheduleItem = useCallback((item: Omit<ScheduleItem, 'id' | 'createdAt'>) => {
    const newItem: ScheduleItem = {
      ...item,
      id: `schedule-item-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: Date.now(),
    };
    setState((prev) => {
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          scheduleItems: [...prev.memory.scheduleItems, newItem],
        },
      };
      persistState(newState);
      return newState;
    });
    return newItem;
  }, [persistState]);

  const toggleScheduleItemCompletion = useCallback((itemId: string) => {
    setState((prev) => {
      const newItems = prev.memory.scheduleItems.map((item) =>
        item.id === itemId
          ? {
            ...item,
            isCompleted: !item.isCompleted,
            completedAt: !item.isCompleted ? Date.now() : undefined,
          }
          : item
      );
      const newState = {
        ...prev,
        memory: { ...prev.memory, scheduleItems: newItems },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const setCurrentDayIndex = useCallback((dayIndex: number) => {
    setState((prev) => {
      const newState = {
        ...prev,
        memory: { ...prev.memory, currentDayIndex: dayIndex },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const deleteScheduleItem = useCallback((itemId: string) => {
    setState((prev) => {
      const newItems = prev.memory.scheduleItems.filter((item) => item.id !== itemId);
      const newState = {
        ...prev,
        memory: { ...prev.memory, scheduleItems: newItems },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const addGoal = useCallback((goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>): AIActionResult => {
    const now = Date.now();
    const newGoal: Goal = {
      ...goal,
      id: `goal-${now}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => {
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          goals: [...prev.memory.goals, newGoal],
        },
      };
      persistState(newState);
      return newState;
    });
    console.log('Added goal:', newGoal.title);
    return { success: true, message: `Goal "${newGoal.title}" added successfully`, data: { id: newGoal.id } };
  }, [persistState]);

  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt'>): AIActionResult => {
    const now = Date.now();
    const newTask: Task = {
      ...task,
      id: `task-${now}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
    };
    setState((prev) => {
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          tasks: [...prev.memory.tasks, newTask],
        },
      };
      persistState(newState);
      return newState;
    });
    console.log('Added task:', newTask.title);
    return { success: true, message: `Task "${newTask.title}" added successfully`, data: { id: newTask.id } };
  }, [persistState]);

  const addHabit = useCallback((habit: Omit<Habit, 'id' | 'createdAt'>): AIActionResult => {
    const now = Date.now();
    const newHabit: Habit = {
      ...habit,
      id: `habit-${now}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
    };
    setState((prev) => {
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          habits: [...prev.memory.habits, newHabit],
        },
      };
      persistState(newState);
      return newState;
    });
    console.log('Added habit:', newHabit.title);
    return { success: true, message: `Habit "${newHabit.title}" added successfully`, data: { id: newHabit.id } };
  }, [persistState]);

  const addIdea = useCallback((idea: Omit<Idea, 'id' | 'createdAt'>): AIActionResult => {
    const now = Date.now();
    const newIdea: Idea = {
      ...idea,
      id: `idea-${now}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
    };
    setState((prev) => {
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          ideas: [...prev.memory.ideas, newIdea],
        },
      };
      persistState(newState);
      return newState;
    });
    console.log('Added idea:', newIdea.content);
    return { success: true, message: `Idea saved successfully`, data: { id: newIdea.id } };
  }, [persistState]);

  const addProblem = useCallback((problem: Omit<Problem, 'id' | 'createdAt'>): AIActionResult => {
    const now = Date.now();
    const newProblem: Problem = {
      ...problem,
      id: `problem-${now}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
    };
    setState((prev) => {
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          problems: [...prev.memory.problems, newProblem],
        },
      };
      persistState(newState);
      return newState;
    });
    console.log('Added problem:', newProblem.description);
    return { success: true, message: `Challenge tracked successfully`, data: { id: newProblem.id } };
  }, [persistState]);

  const addPreference = useCallback((pref: Omit<Preference, 'id' | 'createdAt'>): AIActionResult => {
    const now = Date.now();
    const newPreference: Preference = {
      ...pref,
      id: `pref-${now}-${Math.random().toString(36).substr(2, 9)}`,
      createdAt: now,
    };
    setState((prev) => {
      const existingKeys = prev.memory.preferences.map(p => p.value.toLowerCase());
      if (existingKeys.includes(newPreference.value.toLowerCase())) {
        return prev;
      }
      const newState = {
        ...prev,
        memory: {
          ...prev.memory,
          preferences: [...prev.memory.preferences, newPreference],
        },
      };
      persistState(newState);
      return newState;
    });
    console.log('Added preference:', newPreference.value);
    return { success: true, message: `Preference saved to memory`, data: { id: newPreference.id } };
  }, [persistState]);

  const completeTaskByTitle = useCallback((title: string): AIActionResult => {
    let found = false;
    setState((prev) => {
      const newTasks = prev.memory.tasks.map((t) => {
        if (t.title.toLowerCase().includes(title.toLowerCase()) && t.status !== 'completed') {
          found = true;
          return { ...t, status: 'completed' as const };
        }
        return t;
      });
      if (!found) return prev;
      const newState = {
        ...prev,
        memory: { ...prev.memory, tasks: newTasks },
      };
      persistState(newState);
      return newState;
    });
    if (found) {
      console.log('Completed task:', title);
      return { success: true, message: `Task marked as completed` };
    }
    return { success: false, message: `Task not found` };
  }, [persistState]);

  const showQuestionsPrompt = useCallback(() => {
    setState((prev) => ({ ...prev, showQuestionsPrompt: true }));
  }, []);

  const hideQuestionsPrompt = useCallback(() => {
    setState((prev) => ({ ...prev, showQuestionsPrompt: false }));
  }, []);

  const startQuestionsSession = useCallback((questions: AIQuestion[]) => {
    const session: QuestionsSession = {
      questions,
      currentIndex: 0,
      answers: {},
      isActive: true,
    };
    setState((prev) => ({
      ...prev,
      questionsSession: session,
      showQuestionsPrompt: false,
    }));
  }, []);

  const answerQuestion = useCallback((questionId: string, optionId: string) => {
    setState((prev) => {
      if (!prev.questionsSession) return prev;

      const newAnswers = {
        ...prev.questionsSession.answers,
        [questionId]: optionId,
      };

      const newIndex = prev.questionsSession.currentIndex + 1;
      const isComplete = newIndex >= prev.questionsSession.questions.length;

      const newSession: QuestionsSession = {
        ...prev.questionsSession,
        answers: newAnswers,
        currentIndex: newIndex,
        isActive: !isComplete,
      };

      return { ...prev, questionsSession: isComplete ? null : newSession };
    });
  }, []);

  const completeQuestionsSession = useCallback(() => {
    setState((prev) => {
      if (!prev.questionsSession) return prev;

      const answers = prev.questionsSession.answers;
      const questions = prev.questionsSession.questions;
      const now = Date.now();

      const newPreferences: Preference[] = Object.entries(answers).map(([qId, optionId], i) => {
        const question = questions.find(q => q.id === qId);
        const option = question?.options.find(o => o.id === optionId);
        return {
          id: `pref-q-${now}-${i}`,
          key: question?.question || 'Unknown',
          value: option?.text || 'Unknown',
          category: question?.category === 'preferences' ? 'value' : 'other' as Preference['category'],
          createdAt: now,
        };
      });

      const newState = {
        ...prev,
        questionsSession: null,
        memory: {
          ...prev.memory,
          preferences: [...prev.memory.preferences, ...newPreferences],
        },
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const cancelQuestionsSession = useCallback(() => {
    setState((prev) => ({ ...prev, questionsSession: null }));
  }, []);

  const triggerSystemReadyScreen = useCallback(() => {
    setState((prev) => {
      if (prev.hasSeenSystemReady) return prev;
      return { ...prev, showSystemReadyScreen: true };
    });
  }, []);

  const dismissSystemReadyScreen = useCallback(() => {
    setState((prev) => {
      const newState = {
        ...prev,
        showSystemReadyScreen: false,
        hasSeenSystemReady: true,
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const addCustomCoach = useCallback((coach: Omit<CustomCoach, 'id' | 'createdAt' | 'updatedAt' | 'isCustom'>): CustomCoach => {
    const now = Date.now();
    const newCoach: CustomCoach = {
      ...coach,
      id: `custom-coach-${now}-${Math.random().toString(36).substr(2, 9)}`,
      isCustom: true,
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => {
      const newState = {
        ...prev,
        customCoaches: [...prev.customCoaches, newCoach],
      };
      persistState(newState);
      return newState;
    });
    console.log('Added custom coach:', newCoach.name);
    return newCoach;
  }, [persistState]);

  const updateCustomCoach = useCallback((coachId: string, updates: Partial<Omit<CustomCoach, 'id' | 'createdAt' | 'isCustom'>>) => {
    setState((prev) => {
      const newCoaches = prev.customCoaches.map((c) =>
        c.id === coachId ? { ...c, ...updates, updatedAt: Date.now() } : c
      );
      const newState = {
        ...prev,
        customCoaches: newCoaches,
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const deleteCustomCoach = useCallback((coachId: string) => {
    setState((prev) => {
      const newCoaches = prev.customCoaches.filter((c) => c.id !== coachId);
      const newSessions = { ...prev.sessions };
      delete newSessions[coachId];
      const newState = {
        ...prev,
        customCoaches: newCoaches,
        sessions: newSessions,
        selectedCoachId: prev.selectedCoachId === coachId ? null : prev.selectedCoachId,
      };
      persistState(newState);
      return newState;
    });
  }, [persistState]);

  const getCustomCoachById = useCallback((coachId: string): CustomCoach | undefined => {
    return state.customCoaches.find((c) => c.id === coachId);
  }, [state.customCoaches]);

  const exportCoach = useCallback((coachId: string): string | null => {
    const coach = state.customCoaches.find((c) => c.id === coachId);
    if (!coach) return null;
    const exportData = {
      name: coach.name,
      role: coach.role,
      description: coach.description,
      tone: coach.tone,
      specialty: coach.specialty,
      systemPrompt: coach.systemPrompt,
      icon: coach.icon,
      color: coach.color,
    };
    return btoa(unescape(encodeURIComponent(JSON.stringify(exportData))));
  }, [state.customCoaches]);

  const importCoach = useCallback((code: string): CustomCoach | null => {
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(code))));
      if (!data.name || !data.systemPrompt) return null;
      const now = Date.now();
      const newCoach: CustomCoach = {
        id: `custom-coach-${now}-${Math.random().toString(36).substr(2, 9)}`,
        name: data.name,
        role: data.role || 'Custom Coach',
        description: data.description || '',
        tone: data.tone || 'balanced',
        specialty: data.specialty || 'General',
        systemPrompt: data.systemPrompt,
        icon: data.icon || '✨',
        color: data.color || '#6366F1',
        isCustom: true,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => {
        const newState = {
          ...prev,
          customCoaches: [...prev.customCoaches, newCoach],
        };
        persistState(newState);
        return newState;
      });
      return newCoach;
    } catch (e) {
      console.error('Failed to import coach:', e);
      return null;
    }
  }, [persistState]);

  const hasReachedFreeLimit = useMemo(() => {
    return state.freeMessagesUsed >= FREE_MESSAGE_LIMIT;
  }, [state.freeMessagesUsed]);

  const remainingFreeMessages = useMemo(() => {
    return Math.max(0, FREE_MESSAGE_LIMIT - state.freeMessagesUsed);
  }, [state.freeMessagesUsed]);

  return {
    state,
    isLoaded,
    selectCoach,
    updateUserContext,
    addMessage,
    getSession,
    clearSession,
    updateSessionPhase,
    markActionIdentified,
    lockSession,
    unlockSession,
    hasReachedFreeLimit,
    remainingFreeMessages,
    extractMemory,
    updateMemory,
    updateGoal,
    updateTask,
    generateDailyPlan: generatePlanMutation.mutate,
    generateWeeklyDirection: generateWeeklyMutation.mutate,
    isGeneratingPlan: generatePlanMutation.isPending,
    isGeneratingWeekly: generateWeeklyMutation.isPending,
    completeOnboarding,
    detectIntent: detectIntentMutation.mutate,
    isDetectingIntent: detectIntentMutation.isPending,
    clearIntent,
    updatePreference,
    deletePreference,
    deleteGoal,
    deleteTask,
    generateSchedule: generateScheduleMutation.mutate,
    isGeneratingSchedule: generateScheduleMutation.isPending,
    resetSchedulingData,
    parseScheduleFromResponse: parseScheduleMutation.mutate,
    isParsingSchedule: parseScheduleMutation.isPending,
    approveSchedule,
    rejectSchedule,
    setPendingSchedule,
    showQuestionsPrompt,
    hideQuestionsPrompt,
    startQuestionsSession,
    answerQuestion,
    completeQuestionsSession,
    cancelQuestionsSession,
    triggerSystemReadyScreen,
    dismissSystemReadyScreen,
    addScheduleItem,
    toggleScheduleItemCompletion,
    setCurrentDayIndex,
    deleteScheduleItem,
    addGoal,
    addTask,
    addHabit,
    addIdea,
    addProblem,
    addPreference,
    completeTaskByTitle,
    addCustomCoach,
    updateCustomCoach,
    deleteCustomCoach,
    getCustomCoachById,
    exportCoach,
    importCoach,
    triggerCelebration,
    dismissCelebration,
  };
});
