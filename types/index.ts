export interface Coach {
  id: string;
  name: string;
  role: string;
  tone: string;
  description: string;
  systemPrompt: string;
  isProOnly: boolean;
}

export interface CustomCoach {
  id: string;
  name: string;
  role: string;
  description: string;
  tone: 'calm' | 'direct' | 'warm' | 'wise' | 'reflective';
  specialty: string;
  systemPrompt: string;
  icon: string;
  color: string;
  isCustom: true;
  createdAt: number;
  updatedAt: number;
}

export interface CoachTemplate {
  id: string;
  name: string;
  role: string;
  description: string;
  tone: 'calm' | 'direct' | 'warm' | 'wise' | 'reflective';
  specialty: string;
  icon: string;
  color: string;
  systemPromptTemplate: string;
  isProOnly: boolean;
}

export interface UserContext {
  name?: string;
  age?: string;
  values: string;
  beliefs: string;           // Core beliefs and principles
  currentProjects: string;   // Active projects/goals they're working on
  currentFocus: string;
  constraints: string;
  workStyle: 'morning' | 'evening' | 'flexible' | '';  // When they work best
  energyLevel: 'high' | 'medium' | 'low' | '';         // Current energy state
  lastUpdated: number;
  customCoach?: CustomCoach;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  isVoice?: boolean;
}

// Session phases for structured coaching flow
export type SessionPhase = 'opening' | 'exploration' | 'action' | 'exit' | 'freeform';

export interface Session {
  coachId: string;
  messages: Message[];
  lastMessageAt: number;
  currentPhase: SessionPhase;           // Current coaching phase
  phaseHistory: SessionPhase[];         // Track phase transitions
  phaseStartedAt: number;               // When current phase started
  actionIdentified: boolean;            // Whether action block was provided
  sessionStartTime: number;             // When session started (for timeout)
  lastActionBlockAt: number | null;     // When last action was given
  sessionLocked: boolean;               // Whether chat is locked until task completion
  pendingActionTaskId: string | null;   // ID of task that must be completed to unlock
}

export interface SubscriptionState {
  isPro: boolean;
  entitlements: string[];
  lastCheckedAt: number;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  type: 'short-term' | 'long-term';
  priority: 'high' | 'medium' | 'low';
  status: 'active' | 'completed' | 'paused';
  createdAt: number;
  updatedAt: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  goalId?: string;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'in_progress' | 'completed';
  dueDate?: number;
  estimatedMinutes?: number;
  createdAt: number;
}

export interface Habit {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  createdAt: number;
}

export interface Idea {
  id: string;
  content: string;
  category?: string;
  createdAt: number;
}

export interface Problem {
  id: string;
  description: string;
  urgency: 'high' | 'medium' | 'low';
  status: 'open' | 'resolved';
  createdAt: number;
}

export interface Constraint {
  id: string;
  type: 'time' | 'energy' | 'deadline' | 'other';
  description: string;
  createdAt: number;
}

export interface Preference {
  id: string;
  key: string;
  value: string;
  category?: 'like' | 'dislike' | 'value' | 'habit' | 'interest' | 'other';
  createdAt: number;
}

export type DetectedIntent =
  | 'scheduling'
  | 'goal_setting'
  | 'reflection'
  | 'preference_sharing'
  | 'problem_solving'
  | 'planning'
  | 'general';

export interface IntentAction {
  id: string;
  type: DetectedIntent;
  label: string;
  description: string;
  isReady: boolean;
  data?: Record<string, unknown>;
}

export interface SchedulingData {
  availableTime?: string;
  preferredDays?: string[];
  constraints?: string[];
  activities?: string[];
  isComplete: boolean;
  generatedSchedule?: GeneratedSchedule;
}

export interface GeneratedSchedule {
  id: string;
  title: string;
  timeBlocks: TimeBlock[];
  notes: string;
  generatedAt: number;
}

export interface ScheduleItem {
  id: string;
  title: string;
  description?: string;
  category: 'first_steps' | 'daily_plan' | 'routine' | 'wellness' | 'goals';
  icon?: string;
  isCompleted: boolean;
  completedAt?: number;
  dayIndex: number;
  order: number;
  createdAt: number;
}

export interface TimeBlock {
  id: string;
  startTime: string;
  endTime: string;
  activity: string;
  priority: 'high' | 'medium' | 'low';
}

export interface DailyPlan {
  date: string;
  focus: string;
  tasks: Task[];
  insights: string[];
  generatedAt: number;
}

export interface WeeklyDirection {
  weekStart: string;
  mainGoals: string[];
  priorities: string[];
  insights: string[];
  generatedAt: number;
}

export interface Memory {
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
  ideas: Idea[];
  problems: Problem[];
  constraints: Constraint[];
  preferences: Preference[];
  dailyPlan?: DailyPlan;
  weeklyDirection?: WeeklyDirection;
  schedules: GeneratedSchedule[];
  scheduleItems: ScheduleItem[];
  currentDayIndex: number;
  lastExtractedAt: number;
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface AIQuestion {
  id: string;
  question: string;
  description: string;
  options: QuestionOption[];
  category: 'preferences' | 'goals' | 'lifestyle' | 'personality' | 'general';
}

export interface QuestionsSession {
  questions: AIQuestion[];
  currentIndex: number;
  answers: Record<string, string>;
  isActive: boolean;
}

export interface AppState {
  selectedCoachId: string | null;
  userContext: UserContext;
  sessions: Record<string, Session>;
  memory: Memory;
  freeMessagesUsed: number;
  onboardingComplete: boolean;
  preferredTone: 'direct' | 'supportive' | 'balanced';
  detectedIntents: IntentAction[];
  schedulingData: SchedulingData;
  pendingSchedule: GeneratedSchedule | null;
  questionsSession: QuestionsSession | null;
  showQuestionsPrompt: boolean;
  hasSeenSystemReady: boolean;
  showSystemReadyScreen: boolean;
  customCoaches: CustomCoach[];
  // Celebration state for task completion
  showCelebration: boolean;
  celebrationTaskTitle: string | null;
}

export type AIActionType =
  | 'add_schedule_item'
  | 'add_goal'
  | 'add_task'
  | 'complete_task'
  | 'add_preference'
  | 'add_habit'
  | 'add_idea'
  | 'add_problem';

export interface AIActionResult {
  success: boolean;
  message: string;
  data?: Record<string, unknown>;
}

export type MazoEyeStyle = 'neutral' | 'focused' | 'soft' | 'closed';
export type MazoMouthStyle = 'neutral' | 'slight_smile' | 'calm' | 'thinking';
export type MazoAccessory = 'none' | 'cap' | 'visor' | 'glasses';
export type MazoState = 'idle' | 'listening' | 'thinking' | 'responding' | 'memory_save' | 'plan_ready' | 'happy' | 'empathetic' | 'encouraging' | 'celebrating';

export interface MazoConfig {
  eyeStyle: MazoEyeStyle;
  mouthStyle: MazoMouthStyle;
  accessory: MazoAccessory;
  accentColor?: string;
}

export interface MazoUserPreferences {
  eyeStyle?: MazoEyeStyle;
  accessoryEnabled?: boolean;
}
