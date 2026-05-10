# Specification: Chat-Integrated Visualizations

## Overview
This feature integrates high-impact dashboard visualizations directly into the AI chat interface. It allows the AI to provide visual proof and rich context for its advice, enhancing the user's understanding of their financial trajectory.

## Goals
- Allow the AI to proactively show key financial charts (Net Worth, Health Score, etc.).
- Provide a "Financial Summary" at the end of a chat session.
- Ensure visualizations are responsive and fit naturally within the chat flow.
- Maintain consistency with the "Resonant Stark" aesthetic of Dashboard V2.

## Selected Visualizations
Based on the existing Dashboard V2 components, the following are selected for chat integration:
1. **Health Score**: A circular gauge showing overall financial health (0-100).
2. **Net Worth Hero**: The projected retirement wealth number and current progress.
3. **Cash Flow Sankey**: A flow diagram showing how income splits into expenses and savings.
4. **FIRE Gauge**: Progress towards Financial Independence / Retire Early.
5. **Radical Budget**: A breakdown of monthly expenses.
6. **Milestone Timeline**: A horizontal timeline of future financial goals.
7. **Debt Payoff**: A progress bar or chart showing the debt payoff journey.

## Technical Architecture

### 1. Data Model Updates
Update `ChatMessage` in `src/lib/types.ts`:
```typescript
export interface ChatMessage {
    id: string;
    role: 'ai' | 'user';
    text: string;
    quickReplies?: string[];
    source?: 'gemini' | 'template';
    visualization?: {
        type: 'health-score' | 'net-worth' | 'cash-flow' | 'fire-gauge' | 'budget' | 'timeline' | 'debt';
    };
}
```
*Note: We don't need to pass data because the client already has the `ProfileContext` and can compute the `model` locally.*

### 2. New Component: `ChatVisualization`
A dispatcher component in `src/components/chat/ChatVisualization.tsx` that:
- Takes a `type` prop.
- Consumes `ProfileContext`.
- Builds the `DashboardProjectionModel` using `buildDashboardProjectionModel`.
- Renders the appropriate V2 component with chat-optimized styling (e.g., smaller padding, hidden labels if redundant).

### 3. Update `MessageBubble`
Modify `src/components/chat/MessageBubble.tsx` to:
- Check for `message.visualization`.
- Render `<ChatVisualization type={message.visualization.type} />` below the text content.

### 4. AI Tooling (MCP)
Add new tools to the Gemini API (`src/server/tools/`):
- `show_visualization(type: string)`: Explicitly triggers a specific chart.
- `show_financial_summary()`: Triggers a summary state that might include multiple charts or the health score.

### 5. AI Prompting
Update `FREEFORM_SYSTEM_PROMPT` in `app/api/chat/route.ts`:
- Instruct the AI to use `show_visualization` when a user asks about a specific metric.
- Instruct the AI to use `show_financial_summary` when the user asks for a summary or at the conclusion of a deep dive.

## User Experience
- **Smooth Transitions**: Visualizations should fade in or slide down within the chat bubble.
- **Interactivity**: Charts should maintain their tooltips and basic interactivity.
- **Mobile First**: Ensure charts scale down correctly for mobile chat windows.
