import { generateObject } from '@rork-ai/toolkit-sdk';
import { z } from 'zod';
import { Memory, DailyPlan, WeeklyDirection } from '@/types';

const extractionSchema = z.object({
  goals: z.array(z.object({
    title: z.string(),
    description: z.string(),
    type: z.enum(['short-term', 'long-term']),
    priority: z.enum(['high', 'medium', 'low']),
  })).optional(),
  tasks: z.array(z.object({
    title: z.string(),
    description: z.string().optional(),
    priority: z.enum(['high', 'medium', 'low']),
    estimatedMinutes: z.number().optional(),
  })).optional(),
  habits: z.array(z.object({
    title: z.string(),
    frequency: z.enum(['daily', 'weekly', 'monthly']),
  })).optional(),
  ideas: z.array(z.object({
    content: z.string(),
    category: z.string().optional(),
  })).optional(),
  problems: z.array(z.object({
    description: z.string(),
    urgency: z.enum(['high', 'medium', 'low']),
  })).optional(),
  constraints: z.array(z.object({
    type: z.enum(['time', 'energy', 'deadline', 'other']),
    description: z.string(),
  })).optional(),
  preferences: z.array(z.object({
    key: z.string(),
    value: z.string(),
  })).optional(),
});

export const extractMemoryFromConversation = async (
  conversationText: string,
  existingMemory: Memory
): Promise<Partial<Memory>> => {
  const prompt = `Analyze this conversation and extract any meaningful information about the user's life. Only extract NEW information not already present.

Existing goals: ${existingMemory.goals.map(g => g.title).join(', ') || 'None'}
Existing tasks: ${existingMemory.tasks.map(t => t.title).join(', ') || 'None'}

Conversation:
${conversationText}

Extract any of the following if mentioned (only new items):
- Goals (things they want to achieve)
- Tasks (specific things to do)
- Habits (recurring behaviors they want to build)
- Ideas (thoughts, concepts, inspirations)
- Problems (challenges, frustrations)
- Constraints (time limits, energy levels, deadlines)
- Preferences (likes, dislikes, values)

Only include items explicitly or clearly implied from the conversation. Do not invent or assume.`;

  try {
    const result = await generateObject({
      messages: [{ role: 'user', content: prompt }],
      schema: extractionSchema,
    });

    const now = Date.now();
    const extracted: Partial<Memory> = { lastExtractedAt: now };

    if (result.goals?.length) {
      extracted.goals = result.goals.map((g, i) => ({
        id: `goal-${now}-${i}`,
        title: g.title,
        description: g.description,
        type: g.type,
        priority: g.priority,
        status: 'active' as const,
        createdAt: now,
        updatedAt: now,
      }));
    }

    if (result.tasks?.length) {
      extracted.tasks = result.tasks.map((t, i) => ({
        id: `task-${now}-${i}`,
        title: t.title,
        description: t.description,
        priority: t.priority,
        status: 'pending' as const,
        estimatedMinutes: t.estimatedMinutes,
        createdAt: now,
      }));
    }

    if (result.habits?.length) {
      extracted.habits = result.habits.map((h, i) => ({
        id: `habit-${now}-${i}`,
        title: h.title,
        frequency: h.frequency,
        createdAt: now,
      }));
    }

    if (result.ideas?.length) {
      extracted.ideas = result.ideas.map((idea, i) => ({
        id: `idea-${now}-${i}`,
        content: idea.content,
        category: idea.category,
        createdAt: now,
      }));
    }

    if (result.problems?.length) {
      extracted.problems = result.problems.map((p, i) => ({
        id: `problem-${now}-${i}`,
        description: p.description,
        urgency: p.urgency,
        status: 'open' as const,
        createdAt: now,
      }));
    }

    if (result.constraints?.length) {
      extracted.constraints = result.constraints.map((c, i) => ({
        id: `constraint-${now}-${i}`,
        type: c.type,
        description: c.description,
        createdAt: now,
      }));
    }

    return extracted;
  } catch (error) {
    console.log('Error extracting memory:', error);
    return { lastExtractedAt: Date.now() };
  }
};

const dailyPlanSchema = z.object({
  focus: z.string(),
  suggestedTasks: z.array(z.object({
    title: z.string(),
    reason: z.string(),
    estimatedMinutes: z.number(),
  })),
  insights: z.array(z.string()),
});

export const generateDailyPlan = async (
  memory: Memory,
  availableTime?: string
): Promise<DailyPlan | null> => {
  const activeGoals = memory.goals.filter(g => g.status === 'active');
  const pendingTasks = memory.tasks.filter(t => t.status === 'pending');
  const openProblems = memory.problems.filter(p => p.status === 'open');

  const prompt = `Based on this user's current situation, create a focused daily plan.

Goals: ${activeGoals.map(g => `${g.title} (${g.priority} priority)`).join(', ') || 'None set'}
Pending tasks: ${pendingTasks.map(t => `${t.title} (${t.priority})`).join(', ') || 'None'}
Current problems: ${openProblems.map(p => p.description).join(', ') || 'None'}
Constraints: ${memory.constraints.map(c => c.description).join(', ') || 'None'}
${availableTime ? `Available time today: ${availableTime}` : ''}

Create a realistic, focused daily plan. Prioritize what moves them forward most. Be concise and practical.`;

  try {
    const result = await generateObject({
      messages: [{ role: 'user', content: prompt }],
      schema: dailyPlanSchema,
    });

    const now = Date.now();
    const today = new Date().toISOString().split('T')[0];

    return {
      date: today,
      focus: result.focus,
      tasks: result.suggestedTasks.map((t, i) => ({
        id: `daily-task-${now}-${i}`,
        title: t.title,
        description: t.reason,
        priority: 'medium' as const,
        status: 'pending' as const,
        estimatedMinutes: t.estimatedMinutes,
        createdAt: now,
      })),
      insights: result.insights,
      generatedAt: now,
    };
  } catch (error) {
    console.log('Error generating daily plan:', error);
    return null;
  }
};

const weeklyDirectionSchema = z.object({
  mainGoals: z.array(z.string()),
  priorities: z.array(z.string()),
  insights: z.array(z.string()),
});

export const generateWeeklyDirection = async (
  memory: Memory
): Promise<WeeklyDirection | null> => {
  const activeGoals = memory.goals.filter(g => g.status === 'active');

  const prompt = `Based on this user's goals and situation, provide weekly direction.

Goals: ${activeGoals.map(g => `${g.title}: ${g.description}`).join('\n') || 'None set'}
Current problems: ${memory.problems.filter(p => p.status === 'open').map(p => p.description).join(', ') || 'None'}
Constraints: ${memory.constraints.map(c => c.description).join(', ') || 'None'}

Provide clear weekly direction with 2-3 main goals for the week, key priorities to focus on, and strategic insights. Be concise and actionable.`;

  try {
    const result = await generateObject({
      messages: [{ role: 'user', content: prompt }],
      schema: weeklyDirectionSchema,
    });

    const now = Date.now();
    const weekStart = getWeekStart();

    return {
      weekStart,
      mainGoals: result.mainGoals,
      priorities: result.priorities,
      insights: result.insights,
      generatedAt: now,
    };
  } catch (error) {
    console.log('Error generating weekly direction:', error);
    return null;
  }
};

const getWeekStart = (): string => {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.setDate(diff));
  return monday.toISOString().split('T')[0];
};
