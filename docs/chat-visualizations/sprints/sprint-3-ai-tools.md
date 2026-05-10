# Sprint 3 — AI Intelligence & MCP Tools

**Status:** Proposed  
**Goal:** Enable the AI to programmatically trigger visualizations via function calling.

## Scope
- Define MCP tools for visualizations.
- Update the Gemini proxy to handle visualization metadata.
- Enhance the AI's system prompt to understand when to show charts.

## Tasks
1. **Create `src/server/tools/visualizations.ts`**: Define `show_visualization` tool with parameters for chart type.
2. **Register Tool**: Add to `src/server/tools/index.ts`.
3. **Update `app/api/chat/route.ts`**: 
    - Modify the tool loop to extract `show_visualization` calls.
    - Return visualization metadata in the final JSON response alongside text.
4. **Update `FREEFORM_SYSTEM_PROMPT`**: 
    - Explain available charts and their purposes.
    - Give rules for *when* to show a chart (e.g., "Show the Health Score when summarizing their status").

## Acceptance Criteria
- Gemini can call `show_visualization` during a chat session.
- The API response contains both the AI's explanation and the visualization metadata.
- The chat frontend renders the chart triggered by the AI.

## Verification
- Test via `curl` or Postman: Send a question that should trigger a chart and verify the JSON response includes the `visualization` object.
