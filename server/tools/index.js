// ============================================================
//  server/tools/index.js — MCP Tool Registry
//  Central registry that exports all tool declarations and handlers
// ============================================================

import { declaration as marketNewsDecl, handler as marketNewsHandler } from './marketNews.js';
import { declaration as marketDataDecl, handler as marketDataHandler } from './marketData.js';
import { declaration as housingDecl, handler as housingHandler } from './housingPrices.js';
import { declaration as taxDecl, handler as taxHandler } from './taxCalculator.js';
import { declaration as mortgageDecl, handler as mortgageHandler } from './mortgageRates.js';
import { declaration as insuranceDecl, handler as insuranceHandler } from './insuranceQuotes.js';
import { declaration as jobDecl, handler as jobHandler } from './jobMarketData.js';
import { declaration as rentVsBuyDecl, handler as rentVsBuyHandler } from './rentVsBuy.js';
import { declaration as eduDecl, handler as eduHandler } from './financialEducation.js';

/**
 * All function declarations for Gemini tool use.
 */
export const toolDeclarations = [
    marketNewsDecl,
    marketDataDecl,
    housingDecl,
    taxDecl,
    mortgageDecl,
    insuranceDecl,
    jobDecl,
    rentVsBuyDecl,
    eduDecl,
];

/**
 * Map of tool name → handler function.
 */
export const toolHandlers = {
    [marketNewsDecl.name]: marketNewsHandler,
    [marketDataDecl.name]: marketDataHandler,
    [housingDecl.name]: housingHandler,
    [taxDecl.name]: taxHandler,
    [mortgageDecl.name]: mortgageHandler,
    [insuranceDecl.name]: insuranceHandler,
    [jobDecl.name]: jobHandler,
    [rentVsBuyDecl.name]: rentVsBuyHandler,
    [eduDecl.name]: eduHandler,
};

/**
 * Execute a tool by name with args. Returns the result object.
 */
export async function executeTool(name, args) {
    const handler = toolHandlers[name];
    if (!handler) {
        return { error: `Unknown tool: ${name}` };
    }
    try {
        return await handler(args || {});
    } catch (err) {
        console.error(`[MCP:${name}] Error:`, err.message);
        return { error: `Tool ${name} failed: ${err.message}` };
    }
}
