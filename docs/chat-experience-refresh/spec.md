# Specification: Chat Experience Refresh

## Overview
This feature refreshes the post-intake chat experience with a stronger above-the-fold product message, a reliable reset-plan workflow, and clickable follow-up options when the AI asks clarifying questions.

## Goals
- Replace the compact chat header with a visual hero that explains Wealthwise AI.
- Let users reset their saved financial profile and restart intake from chat.
- Let AI follow-up questions show actionable quick replies.
- Ensure clicked quick replies always appear as visible user messages.
- Keep the chat usable on desktop and mobile without hiding the message flow.

## UX Summary
- The first viewport of `/chat` shows a finance/planning image with a dark overlay and concise product copy.
- Primary hero action focuses the advisor input.
- Secondary hero action opens a confirmation modal before resetting the plan.
- Follow-up choices appear as buttons under the AI message when the response needs more user input.
- Clicking a follow-up button sends that exact text and renders it as a user bubble.

## Reset Plan Flow
1. User clicks **Reset Plan** in the chat hero.
2. A confirmation dialog explains that saved profile data will be cleared.
3. Confirming clears the profile via `clearProfile()`, clears chat prefill state, and routes to `/intake`.
4. `/intake` renders the existing `IntakeClient` and starts the planning intake.

## Hero Visual Design
- Uses the existing locally stored bitmap asset at `public/landing-bg.png`.
- The visual is a full-width hero band with text over the image.
- The hero remains app-like and keeps the chat visible below it.

## Follow-Up Options Contract
`/api/chat` may return:

```ts
{
  message: string;
  source: 'gemini' | 'template';
  toolsUsed?: string[];
  visualization?: { type: ChatVisualizationType };
  visualizations?: Array<{ type: ChatVisualizationType }>;
  quickReplies?: string[];
}
```

`quickReplies` is optional. It is returned only when deterministic server-side inference detects that the AI is asking for clarification or presenting a clear decision.

## Accessibility Requirements
- Hero actions are keyboard-focusable buttons.
- Reset confirmation uses `role="dialog"` and `aria-modal="true"`.
- Quick reply groups retain their existing accessible group label.
- No blank user messages are rendered.

## Verification
```bash
npm run lint
npm run build
npx vitest run src/components/chat app/api/chat
npm test
```
