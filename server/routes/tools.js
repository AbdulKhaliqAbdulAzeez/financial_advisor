// ============================================================
//  server/routes/tools.js — Direct MCP Tool Invocation Route
//  GET /api/tools/:toolName?params=<JSON>
//  Bypasses Gemini inference entirely — returns raw tool JSON.
//  Used by the dashboard for fast, AI-free data prefetching.
// ============================================================

import { executeTool } from '../tools/index.js';

/**
 * GET /api/tools/:toolName
 * Query params:
 *   params — URL-encoded JSON object of tool arguments. Optional.
 *
 * Example:
 *   GET /api/tools/get_job_market_data?params={"career":"software engineer","city":"Austin TX","currentSalary":85000}
 */
export async function handleToolCall(req, res) {
    const { toolName } = req.params;
    let args = {};

    if (req.query.params) {
        try {
            args = JSON.parse(req.query.params);
        } catch {
            return res.status(400).json({ error: 'Invalid params JSON' });
        }
    }

    const result = await executeTool(toolName, args);

    if (result?.error) {
        return res.status(404).json(result);
    }

    res.json(result);
}
