# Sprint 3 — AI Follow-Up Options

**Status:** Implemented  
**Goal:** Show clickable options when the freeform AI asks for clarification.

## Scope
- Extend chat API responses with `quickReplies`.
- Infer common follow-up option sets server-side.
- Render options with the existing `QuickReplies` component.
- Ensure clicked options become visible user messages.

## Tasks
1. Add `quickReplies?: string[]` to `ChatResponse`.
2. Add `inferQuickReplies(text)` in `app/api/chat/route.ts`.
3. Return inferred quick replies for freeform responses.
4. Include `response.quickReplies` on AI messages in `PostIntakeChat`.
5. Clear stale quick replies from previous messages before sending a new user message.
6. Harden `handleSend()` to use explicit clicked text via `text ?? input`.

## Acceptance Criteria
- Clarifying rent-vs-buy, mortgage, debt/invest, and summary/action responses can show 2-3 options.
- Clicking an option renders that option as a user bubble.
- Empty clicked/typed values do not send blank messages.
- Previous quick replies are cleared after a new user message is sent.

## Verification
```bash
npx vitest run app/api/chat src/components/chat
```

