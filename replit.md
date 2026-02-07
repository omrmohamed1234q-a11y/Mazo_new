# CalmCoach

## Overview
CalmCoach is an AI-powered coaching app built with Expo (React Native) for web. It provides personalized coaching sessions with structured coaching modes (Decision, Clarity, Planning, Reflection, Free Talk), action-focused output with Exit Cards, multiple coach personalities, dark mode, community coaches, enhanced chat UI, and AI intelligence upgrades.

## Project Architecture
- **Framework**: Expo SDK 54 with React Native Web
- **Language**: TypeScript
- **Package Manager**: Bun
- **Bundler**: Metro (with watchman for file watching)
- **Router**: expo-router (file-based routing)
- **State Management**: Zustand
- **Data Fetching**: TanStack React Query
- **UI**: React Native Web with lucide-react-native icons

## Directory Structure
- `app/` - File-based routing (expo-router)
  - `(tabs)/` - Tab-based navigation (3 visible tabs: Coach, Journey, Settings)
    - Hidden routes accessible via internal links: coaches, community, schedules, memory, context
  - `_layout.tsx` - Root layout with ThemeProvider, ToastProvider, ErrorBoundary, NetworkStatus
  - `mazo-intro.tsx` - Mazo character intro with typewriter animation (plays before first-launch)
  - `first-launch.tsx` - First-time user experience (introduces "Mazo" character)
  - `paywall.tsx` - Subscription paywall with comparison table
- `components/` - Reusable UI components
  - `AIFace.tsx` - Shared Mazo face component with 12 expressions, pupils, highlights, breathing animation
  - `ExitCard.tsx` - Session exit card with Mazo face and "Go Do It" CTA
  - `MazoButton.tsx` - Animated send button with Mazo face
  - `ModeSelect.tsx` - Coaching mode selector (Decision/Clarity/Planning/Reflection/Free Talk)
  - `Toast.tsx` - Toast notification system with ToastProvider context
  - `ErrorBoundary.tsx` - Error boundary with Mazo face recovery UI
  - `NetworkStatus.tsx` - Offline detection banner (web platform)
  - `MessageBubble.tsx` - Chat message bubble with copy/reactions
  - `ChatInput.tsx` - Chat input with inline mic button
  - `InlineQuickAnswers.tsx` - Tappable quick answer chips
  - `ScrollToBottom.tsx` - Scroll-to-bottom FAB for chat (themed)
  - `TypingIndicator.tsx` - AI typing indicator dots (themed)
  - `SystemPulse.tsx` - Breathing animation for System tab empty state
  - `GrowthTimeline.tsx` - Growth timeline visualization
  - `SkeletonLoader.tsx` - Loading skeleton placeholder
- `constants/` - App constants (colors, coaches, coaching modes, community coaches)
  - `coaching-modes.ts` - Decision, Clarity, Planning, Reflection modes with structured phases
  - `community-coaches.ts` - 6 featured community coaches with profiles
  - `colors.ts` - lightColors and darkColors palettes
- `providers/` - React context providers
  - `ThemeProvider.tsx` - Dark/light theme with AsyncStorage persistence
- `services/` - Business logic (AI, actions, intent, memory)
  - `actions.ts` - AI tools including suggestCoach, suggestQuickQuestion, triggerSelfDiscovery
- `types/` - TypeScript type definitions
- `utils/` - Utility functions
- `assets/` - Images and static assets

## Coaching Modes
- **Decision Mode** - Structured decision-making: Context → Options → Trade-offs → Commitment
- **Clarity Mode** - Progressive questioning: Surface → Dig → Core → Action
- **Planning Mode** - Goal breakdown: Goal → Obstacles → Steps → First Move
- **Reflection Mode** - Deep thinking: Pause → Explore → Connect → Integrate
- **Free Talk** - Unstructured coaching conversation

## Dark Mode
- All screens consume `useTheme()` colors from ThemeProvider
- Toggle in Settings → Appearance section
- Persisted via AsyncStorage
- Both light and dark color palettes defined in `constants/colors.ts`

## Running the App
- Dev server: `bunx expo start --web --port 5000`
- The app runs on port 5000 in web mode

## Key Dependencies
- `@rork-ai/toolkit-sdk` - Rork AI toolkit integration
- `react-native-purchases` - RevenueCat for subscriptions
- `expo-av` - Audio/video (deprecated in SDK 54)
- `zod` - Schema validation

## Environment Variables
- `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY` - RevenueCat test API key
- `EXPO_PUBLIC_REVENUECAT_IOS_API_KEY` - RevenueCat iOS API key
- `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY` - RevenueCat Android API key

## Deployment
- Build: `bunx expo export --platform web` (outputs to `dist/`)
- Deployment target: Static site serving from `dist/` directory
- The deployment is configured as a static site export

## Innovation Features
- **Session Depth Meter** (`components/SessionDepthMeter.tsx`) - Real-time visual indicator showing conversation depth (Surface → Exploring → Deep → Breakthrough). Analyzes user message patterns, length, phase, and emotional content to calculate depth score. Animated bar with glow effect at breakthrough level.
- **Breakthrough Detection** (`components/BreakthroughMoment.tsx`) - Detects "aha moments" from user text patterns (e.g., "I just realized", "everything clicked", "now I see"). Triggers particle burst celebration animation with haptic feedback. Saves insight text.
- **Session Insights / Emotional Arc** (`components/SessionInsights.tsx`) - Post-session visualization showing the emotional journey through coaching. Analyzes sentiment across message chunks, displays animated bar chart with emotion labels, session stats (duration, message count, growth direction), and journey summary arrow.
- **Reflection Pauses** (`components/ReflectionPause.tsx`) - Contextual breathing breaks that appear when the AI detects heavy/deep emotional content. Guided breathing animation (in/hold/out) with timer and skip option. The AI knows when NOT to talk.

## Chat Memory System
The chat now has full memory persistence:
- **Message Persistence**: Chat messages are saved to AsyncStorage per coach (key: `chat_messages_{coachId}`). Last 50 messages preserved. Restored when returning to a coach.
- **Auto Memory Extraction**: Every 4 user messages, the system extracts goals, tasks, habits, ideas, problems, constraints, and preferences from the conversation using AI (via `services/memory.ts`).
- **Session-End Extraction**: When user starts a new conversation, memory is extracted from the ending conversation before clearing.
- **Context Injection**: All extracted memory (goals, tasks, habits, ideas, challenges, constraints, preferences, past conversation topics) is injected into the AI system prompt so the coach remembers the user across sessions.
- **Dual Persistence**: Messages saved both to AsyncStorage (for UI restoration) and to AppProvider sessions (for session history and topic summaries).
- **Race Condition Guards**: Coach ID refs prevent stale async restores when switching coaches quickly.

## Recent Changes
- Added chat memory: message persistence, auto memory extraction, context injection into AI prompts
- Added 4 innovation features: SessionDepthMeter, BreakthroughMoment, SessionInsights, ReflectionPause
- Integrated all innovation features into chat screen with proper state management
- Redesigned ModeSelect: replaced strategist/cheerleader/critic with Decision/Clarity/Planning/Reflection/Free Talk
- Wired coaching modes into AI system prompt (mode-specific instructions sent to AI)
- Full dark mode support across ALL screens (Chat, System, Schedule, Community, Settings, tab bar, root layout)
- Redesigned System tab empty state with SystemPulse breathing animation
- Added GrowthTimeline "Your Journey" section to System tab
- Integrated TypingIndicator and ScrollToBottom into chat screen
- Themed all chat components for dark mode support
- Added ThemeProvider, ToastProvider, ErrorBoundary, NetworkStatus to root layout
- Added mazo-intro.tsx with typewriter animation sequence
- Enhanced chat components: MessageBubble, ChatInput, InlineQuickAnswers, ScrollToBottom, TypingIndicator
- Added AI intelligence tools: suggestCoach, suggestQuickQuestion, triggerSelfDiscovery
- Created community coaches feature with 6 featured coaches and browse/search/import flow
- Enhanced Settings with dark mode toggle, Rate App, Share CalmCoach
- Consolidated to 3 minimalist visible tabs: Coach, Journey, Settings (Community/Coaches accessible via Settings)
- Added Quick 5-Minute Check-in feature on Coach tab for pocket-sized sessions
- Added Daily Coaching Prompt (rotates daily) on Coach tab for immediate value
- Updated onboarding copy to align with brief: "Your minimalist AI coach, always in your pocket"
- Polished mobile-first spacing and typography for tighter, cleaner layout

## Notes
- Watchman (installed via nix) is required for Metro file watching on this environment
- Metro config includes blockList for android/ios native directories to reduce watcher load
- RevenueCat errors are expected without API keys configured
