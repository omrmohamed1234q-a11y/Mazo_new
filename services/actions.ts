import { createRorkTool } from '@rork-ai/toolkit-sdk';
import { z } from 'zod';
import { Goal, Task, ScheduleItem, Habit, Idea, Problem, Preference, AIActionResult } from '@/types';

export const createCoachTools = (actions: {
  addScheduleItem: (item: Omit<ScheduleItem, 'id' | 'createdAt'>) => ScheduleItem;
  addGoal: (goal: Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>) => AIActionResult;
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => AIActionResult;
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt'>) => AIActionResult;
  addIdea: (idea: Omit<Idea, 'id' | 'createdAt'>) => AIActionResult;
  addProblem: (problem: Omit<Problem, 'id' | 'createdAt'>) => AIActionResult;
  addPreference: (pref: Omit<Preference, 'id' | 'createdAt'>) => AIActionResult;
  completeTaskByTitle: (title: string) => AIActionResult;
  currentDayIndex: number;
}) => ({
  addToSchedule: createRorkTool({
    description: 'Add an item to the user\'s schedule. Use this when the user asks to add something to their schedule, routine, or daily plan. Categories: first_steps (getting started tasks), daily_plan (daily activities), routine (recurring habits), wellness (health/self-care), goals (goal-related tasks).',
    zodSchema: z.object({
      title: z.string().describe('Short title for the schedule item'),
      description: z.string().optional().describe('Optional longer description'),
      category: z.enum(['first_steps', 'daily_plan', 'routine', 'wellness', 'goals']).describe('Category of the schedule item'),
      dayIndex: z.number().optional().describe('Day index (0 for today). Leave empty to use current day.'),
    }),
    execute(input) {
      console.log('AI Tool: Adding to schedule:', input);
      const item = actions.addScheduleItem({
        title: input.title,
        description: input.description,
        category: input.category,
        dayIndex: input.dayIndex ?? actions.currentDayIndex,
        order: Date.now(),
        isCompleted: false,
      });
      return `Added "${input.title}" to your schedule (ID: ${item.id})`;
    },
  }),

  addGoal: createRorkTool({
    description: 'Create a new goal for the user. Use this when the user wants to set a goal, objective, or target they want to achieve.',
    zodSchema: z.object({
      title: z.string().describe('Goal title'),
      description: z.string().describe('Goal description with details'),
      type: z.enum(['short-term', 'long-term']).describe('Whether this is a short-term or long-term goal'),
      priority: z.enum(['high', 'medium', 'low']).describe('Priority level'),
    }),
    execute(input) {
      console.log('AI Tool: Adding goal:', input);
      const result = actions.addGoal({
        title: input.title,
        description: input.description,
        type: input.type,
        priority: input.priority,
        status: 'active',
      });
      return result.message;
    },
  }),

  addTask: createRorkTool({
    description: 'Create a new task for the user. Use this when the user wants to add a task, to-do item, or action item.',
    zodSchema: z.object({
      title: z.string().describe('Task title'),
      description: z.string().optional().describe('Optional task description'),
      priority: z.enum(['high', 'medium', 'low']).describe('Priority level'),
      estimatedMinutes: z.number().optional().describe('Estimated time in minutes'),
    }),
    execute(input) {
      console.log('AI Tool: Adding task:', input);
      const result = actions.addTask({
        title: input.title,
        description: input.description,
        priority: input.priority,
        status: 'pending',
        estimatedMinutes: input.estimatedMinutes,
      });
      return result.message;
    },
  }),

  completeTask: createRorkTool({
    description: 'Mark a task as completed. Use this when the user says they finished or completed a task.',
    zodSchema: z.object({
      taskTitle: z.string().describe('The title or part of the title of the task to complete'),
    }),
    execute(input) {
      console.log('AI Tool: Completing task:', input);
      const result = actions.completeTaskByTitle(input.taskTitle);
      return result.message;
    },
  }),

  addHabit: createRorkTool({
    description: 'Create a new habit for the user to track. Use this when the user wants to build a new habit or routine.',
    zodSchema: z.object({
      title: z.string().describe('Habit title'),
      frequency: z.enum(['daily', 'weekly', 'monthly']).describe('How often the habit should be done'),
    }),
    execute(input) {
      console.log('AI Tool: Adding habit:', input);
      const result = actions.addHabit({
        title: input.title,
        frequency: input.frequency,
      });
      return result.message;
    },
  }),

  saveIdea: createRorkTool({
    description: 'Save an idea or thought the user wants to remember. Use this when the user shares an idea, insight, or thought they want to keep.',
    zodSchema: z.object({
      content: z.string().describe('The idea or thought to save'),
      category: z.string().optional().describe('Optional category for the idea'),
    }),
    execute(input) {
      console.log('AI Tool: Saving idea:', input);
      const result = actions.addIdea({
        content: input.content,
        category: input.category,
      });
      return result.message;
    },
  }),

  trackChallenge: createRorkTool({
    description: 'Track a problem or challenge the user is facing. Use this when the user describes a challenge, obstacle, or problem they need to address.',
    zodSchema: z.object({
      description: z.string().describe('Description of the challenge or problem'),
      urgency: z.enum(['high', 'medium', 'low']).describe('How urgent is this challenge'),
    }),
    execute(input) {
      console.log('AI Tool: Tracking challenge:', input);
      const result = actions.addProblem({
        description: input.description,
        urgency: input.urgency,
        status: 'open',
      });
      return result.message;
    },
  }),

  rememberPreference: createRorkTool({
    description: 'Remember something about the user - their preferences, likes, dislikes, values, or interests. Use this to save things the user mentions about themselves.',
    zodSchema: z.object({
      key: z.string().describe('Short label for what this preference is about'),
      value: z.string().describe('The actual preference or information'),
      category: z.enum(['like', 'dislike', 'value', 'habit', 'interest', 'other']).describe('Category of preference'),
    }),
    execute(input) {
      console.log('AI Tool: Remembering preference:', input);
      const result = actions.addPreference({
        key: input.key,
        value: input.value,
        category: input.category,
      });
      return result.message;
    },
  }),

  suggestCoach: createRorkTool({
    description: 'Suggest switching to a different coach that would be better suited for the current topic. Use this when the user\'s needs align better with another coach\'s expertise.',
    zodSchema: z.object({
      coachId: z.string().describe('ID of the suggested coach'),
      reason: z.string().describe('Brief reason why this coach would be better'),
    }),
    execute(input) {
      return `💡 Coach suggestion: Switch to "${input.coachId}" — ${input.reason}`;
    },
  }),

  suggestQuickQuestion: createRorkTool({
    description: 'Suggest a contextual question with tappable options to quickly gather info from the user. Use when you need specific info before giving advice. Max 4 options.',
    zodSchema: z.object({
      question: z.string().describe('The question to ask'),
      options: z.array(z.string()).describe('2-4 tappable response options'),
    }),
    execute(input) {
      return JSON.stringify({ type: 'quick_question', question: input.question, options: input.options });
    },
  }),

  triggerSelfDiscovery: createRorkTool({
    description: 'Generate a set of customized questions to gather specific data from the user. Use when you need deeper understanding of the user\'s preferences or situation.',
    zodSchema: z.object({
      topic: z.string().describe('What topic these questions are about'),
      questions: z.array(z.object({
        question: z.string(),
        options: z.array(z.string()),
      })).describe('Array of questions with options'),
    }),
    execute(input) {
      return JSON.stringify({ type: 'discovery', topic: input.topic, questions: input.questions });
    },
  }),
});

export const COACH_SYSTEM_PROMPT_ADDON = `

You have access to tools that allow you to directly manage the user's system. When the user asks you to:
- Add something to their schedule/routine → use addToSchedule
- Set a goal or objective → use addGoal  
- Add a task or to-do → use addTask
- Mark something as done → use completeTask
- Build a habit → use addHabit
- Save an idea → use saveIdea
- Track a challenge/problem → use trackChallenge
- Remember something about them → use rememberPreference

- Suggest a better coach for the topic → use suggestCoach
- Need quick info before giving advice → use suggestQuickQuestion (max 4 options)
- Need deeper understanding of user → use triggerSelfDiscovery

COACHING INTELLIGENCE:
- If a user's question is better suited for another coach, use suggestCoach to recommend switching.
- When you need quick context (time preferences, priority, etc.), use suggestQuickQuestion with 2-4 concise options.
- For complex new topics, use triggerSelfDiscovery to understand the user before advising.

IMPORTANT: When the user explicitly asks you to add, create, or save something to their system, USE THE APPROPRIATE TOOL. Don't just talk about it - actually do it.

For example:
- "Add meditation to my morning routine" → Use addToSchedule with category 'routine'
- "I want to learn Spanish" → Use addGoal
- "Remind me to call mom" → Use addTask
- "I finished the report" → Use completeTask
- "I love coffee" → Use rememberPreference

Always confirm what you've added after using a tool. Be conversational and natural.
`;
