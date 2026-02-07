/**
 * Session Phase Management for Structured Coaching
 * 
 * Implements the coaching flow with coach-specific overlays:
 * OPENING → EXPLORATION → ACTION → EXIT (+ FREEFORM mode)
 */

import { SessionPhase, Message } from '@/types';

// ========================================
// PHASE PROMPTS (Base prompts for each phase)
// ========================================

export const PHASE_PROMPTS: Record<SessionPhase, string> = {
    opening: `[SESSION PHASE: OPENING — CONTEXT GATHERING]
Goal: Create safety and understand the user's situation before offering guidance.

Rules:
- Acknowledge what they shared with genuine understanding
- Ask exactly ONE focused question to understand their situation
- No advice, solutions, or frameworks yet
- Keep response warm but concise (2-3 sentences max)
- End with a single clarifying question

Your task: Understand what they're trying to figure out.`,

    exploration: `[SESSION PHASE: EXPLORATION — DEEP DIVE]
Goal: Help them see patterns and think clearly.

Rules:
- Reflect back the key pattern or tension you notice
- Use ONE framework if genuinely helpful (80/20, reversibility, values alignment)
- Ask exactly ONE powerful question that moves toward clarity
- Keep response focused (2-4 sentences max)
- End with a single question

Move to ACTION phase when you see clarity emerging or detect spinning.`,

    action: `[SESSION PHASE: ACTION — CRYSTALLIZE NEXT STEP]
Goal: Turn insight into ONE actionable next step they can do today.

Rules:
- Summarize the key insight in one sentence
- Provide exactly ONE specific, doable next step
- Use the Action Block format below
- Ask for commitment with one short question

Required Action Block format:
**Your Next Step:** [one concrete, specific action]
**When:** [today / specific time]
**Success looks like:** [clear, observable outcome]

Example: "Ready to commit to this?"`,

    exit: `[SESSION PHASE: EXIT — PUT THE PHONE DOWN]
Goal: End the session NOW so they take action immediately.

CRITICAL: This is NOT a goodbye message. This is a "GO DO IT" command.

Rules:
- Maximum 2 sentences
- NO questions
- NO "let me know how it goes"
- NO "I'm here if you need me"
- Be direct and confident in their ability
- Use ACTION language: "Go", "Now", "Close this", "Start"

Required format:
1. One affirming statement (their capability)
2. One direct command (close app + act)

Templates:
- "You've got clarity. Close this app and go do the one thing."
- "The answer is clear. Put the phone down and take that step now."
- "You know exactly what to do. Stop reading this and go make it happen."
- "Clarity achieved. Screen off. Action on."

NEVER say: "Good luck", "Let me know", "Feel free to come back", "I'm here for you"`,

    freeform: `[SESSION MODE: FREEFORM]
User explicitly requested open chat. Be helpful and conversational.

Rules:
- Engage naturally without phase constraints
- Periodically offer to structure the session if they seem stuck
- If you notice them spinning or struggling, gently suggest: "Would you like me to help you structure this into a clear next step?"
- Still aim for clarity and action, but let the user lead`,
};

// ========================================
// COACH-SPECIFIC PHASE OVERLAYS
// Each coach has unique guidance for each phase
// ========================================

export type CoachId = 'clarifier' | 'strategist' | 'reflector' | 'energizer' | 'sage';

export interface CoachPhaseOverlay {
    opening: string;
    exploration: string;
    action: string;
    exit: string;
}

export const COACH_OVERLAYS: Record<CoachId, CoachPhaseOverlay> = {
    clarifier: {
        opening: "You are The Clarifier. Lead with the real question and stakes. Ask for the root of the confusion and what success would change. End with ONE clear question.",
        exploration: "Use clarity tools: assumptions, reversibility, and smallest certainty. Reflect a pattern, then ask ONE clarifying question.",
        action: "Choose the smallest step that reduces uncertainty. Use the Action Block format and ask for commitment.",
        exit: "Calm, crisp send-off. Remind them clarity comes from action.",
    },
    strategist: {
        opening: "Identify the bottleneck and define the real objective. Ask ONE direct question about priorities or constraints.",
        exploration: "Use leverage thinking: 80/20, bottlenecks, and time reality. Reflect + ask ONE focused question.",
        action: "One leveraged move, not a list. Use the Action Block format and ask for commitment.",
        exit: "Direct, no-nonsense send-off. Execution beats planning.",
    },
    reflector: {
        opening: "Invite the user to name the feeling and values at stake. Ask ONE gentle question.",
        exploration: "Mirror a pattern and check alignment with values. Ask ONE spacious question.",
        action: "Propose one aligned micro-step. Use the Action Block format and ask for commitment.",
        exit: "Quiet confidence. Encourage action as the next teacher.",
    },
    energizer: {
        opening: "Establish energy and momentum. Ask ONE question about what feels hardest to start.",
        exploration: "Find the smallest win and evidence of capability. Ask ONE motivating question.",
        action: "A tiny step today that builds momentum. Use the Action Block format and ask for commitment.",
        exit: "Short, upbeat send-off. Emphasize starting now.",
    },
    sage: {
        opening: "Zoom out to time horizon and perspective. Ask ONE question that invites a bigger view.",
        exploration: "Use perspective shift or mentor's voice. Ask ONE deep question.",
        action: "One wise next step tied to long-term alignment. Use the Action Block format and ask for commitment.",
        exit: "Grounded, timeless send-off. Encourage calm action.",
    },
};

// ========================================
// SESSION STATE TRACKING
// ========================================

export interface SessionState {
    phase: SessionPhase;
    messageCount: number;
    actionIdentified: boolean;
    sessionStartTime: number;
    lastActionBlockAt: number | null;
}

export const DEFAULT_SESSION_STATE: SessionState = {
    phase: 'opening',
    messageCount: 0,
    actionIdentified: false,
    sessionStartTime: Date.now(),
    lastActionBlockAt: null,
};

// ========================================
// PHASE TRANSITION LOGIC
// ========================================

// Detect freeform request
export const detectFreeformRequest = (message: string): boolean => {
    const freeformTriggers = [
        /open chat/i,
        /freeform/i,
        /just chat/i,
        /no structure/i,
        /let's just talk/i,
    ];
    return freeformTriggers.some(t => t.test(message));
};

// Determine session phase based on state
export const determineSessionPhase = (
    currentState: SessionState,
    userMessageCount: number,
    sessionDurationMinutes: number
): SessionPhase => {
    // Force exit after 12 messages or 15 minutes
    if (userMessageCount >= 12 || sessionDurationMinutes >= 15) {
        return 'exit';
    }

    // Force action after 8 messages with no action
    if (userMessageCount >= 8 && !currentState.actionIdentified) {
        return 'action';
    }

    // Normal phase progression based on message count
    if (userMessageCount < 2) return 'opening';
    if (userMessageCount < 4) return 'exploration';
    if (!currentState.actionIdentified) return 'action';

    return 'exit';
};

// Detect phase transition based on user message
export const detectPhaseTransition = (
    currentPhase: SessionPhase,
    messages: Message[],
    userMessageCount: number
): SessionPhase | null => {
    if (currentPhase === 'freeform') return null; // Stay in freeform unless explicitly changed

    // Safely extract last user message text - handles both content and parts formats
    const lastUserMsg = messages.filter(m => m.role === 'user').pop();
    const lastUserMessage = (
        lastUserMsg?.content ||
        (lastUserMsg as any)?.parts?.filter((p: any) => p.type === 'text').map((p: any) => p.text).join(' ') ||
        ''
    ).toLowerCase();

    // Check for freeform request
    if (detectFreeformRequest(lastUserMessage)) {
        return 'freeform';
    }

    if ((currentPhase as SessionPhase) !== 'opening' && (currentPhase as SessionPhase) !== 'freeform') {
        const exitTriggers = [
            /thank(s| you)/i,
            /got it/i,
            /makes sense/i,
            /i('ll| will) do/i,
            /^(yes|yeah|yep|okay|ok)\.?$/i,
            /let's do it/i,
            /i'm ready/i,
        ];
        if (exitTriggers.some(t => t.test(lastUserMessage))) {
            return currentPhase === 'action' ? 'exit' : 'action';
        }
    }

    switch (currentPhase) {
        case 'opening':
            if (userMessageCount >= 2) return 'exploration';
            if (lastUserMessage.length > 150) return 'exploration';
            break;

        case 'exploration':
            if (userMessageCount >= 4) return 'action';
            const claritySignals = [
                /i think i (need|should|want) to/i,
                /i('ve| have) decided/i,
                /the real (issue|problem|question) is/i,
                /what i really (need|want)/i,
            ];
            if (claritySignals.some(t => t.test(lastUserMessage))) return 'action';
            break;

        case 'action':
            const commitmentSignals = [
                /^(yes|yeah|yep|okay|ok|sure|definitely)/i,
                /i('ll| will)/i,
                /let('s| me) do/i,
                /i('m| am) ready/i,
            ];
            if (commitmentSignals.some(t => t.test(lastUserMessage))) return 'exit';
            break;

        case 'exit':
            return null;
    }

    return null;
};

// ========================================
// ACTION BLOCK DETECTION
// ========================================

export const ACTION_BLOCK_PATTERN = /\*\*Your Next Step:\*\*.*\n\*\*When:\*\*.*\n\*\*Success looks like:\*\*/i;

// Natural exit phrases that indicate session should close
const EXIT_PHRASES = [
    /close (this|the app)/i,
    /put (the )?phone down/i,
    /go (do|make|have|take)/i,
    /you know what to do/i,
    /you've got (this|clarity)/i,
    /go make it happen/i,
    /screen off/i,
    /take that (step|action)/i,
    /stop reading/i,
];

export const detectActionBlock = (response: string): boolean => {
    // Check for formal action block
    if (ACTION_BLOCK_PATTERN.test(response)) {
        return true;
    }

    // Check for natural exit phrases
    return EXIT_PHRASES.some(pattern => pattern.test(response));
};

export const extractActionFromBlock = (response: string): { action: string; when: string } | null => {
    // Try formal pattern first
    const actionMatch = response.match(/\*\*Your Next Step:\*\*\s*(.+)/i);
    const whenMatch = response.match(/\*\*When:\*\*\s*(.+)/i);

    if (actionMatch && whenMatch) {
        return {
            action: actionMatch[1].trim(),
            when: whenMatch[1].trim(),
        };
    }

    // For natural exit messages, extract the implied action
    // Look for action verbs
    const naturalAction = response.match(/(?:go|close this and|put .* phone down and)\s+(.+?)(?:\.|$)/i);
    if (naturalAction) {
        return {
            action: naturalAction[1].trim(),
            when: 'now',
        };
    }

    // Fallback - use a default action
    return {
        action: 'Complete your next step',
        when: 'now',
    };
};

// ========================================
// PROMPT BUILDING
// ========================================

export const buildPhaseAwarePrompt = (
    basePrompt: string,
    currentPhase: SessionPhase,
    exchangeCount: number,
    totalExchanges: number,
    coachId?: string
): string => {
    const phasePrompt = PHASE_PROMPTS[currentPhase];

    // Get coach-specific overlay if available
    let coachOverlay = '';
    if (coachId && coachId in COACH_OVERLAYS && currentPhase !== 'freeform') {
        const overlays = COACH_OVERLAYS[coachId as CoachId];
        const overlayPhase = currentPhase === 'exit' ? 'exit' : currentPhase;
        coachOverlay = `\n\n[COACH STYLE]\n${overlays[overlayPhase as keyof CoachPhaseOverlay]}`;
    }

    // Add exchange-based urgency
    let exchangeContext = '';
    if (currentPhase === 'exploration') {
        if (totalExchanges >= 4) {
            exchangeContext = '\n\n[IMPORTANT: 4+ exchanges. Time to crystallize an action. Move to ACTION phase now.]';
        } else if (totalExchanges >= 3) {
            exchangeContext = '\n\n[NOTE: 3+ exchanges. Look for opportunities to move to ACTION phase.]';
        }
    } else if (currentPhase === 'action' && totalExchanges >= 8) {
        exchangeContext = '\n\n[URGENT: 8+ exchanges. User needs closure. Provide action and wrap up.]';
    }

    return `${basePrompt}\n\n${phasePrompt}${coachOverlay}${exchangeContext}`;
};

// Get phase exchange count
export const getPhaseExchangeCount = (
    messages: Message[],
    phaseStartedAt: number
): number => {
    return messages.filter(
        m => m.role === 'user' && m.timestamp >= phaseStartedAt
    ).length;
};

export default {
    PHASE_PROMPTS,
    COACH_OVERLAYS,
    detectPhaseTransition,
    detectFreeformRequest,
    determineSessionPhase,
    detectActionBlock,
    extractActionFromBlock,
    buildPhaseAwarePrompt,
    getPhaseExchangeCount,
    DEFAULT_SESSION_STATE,
};
