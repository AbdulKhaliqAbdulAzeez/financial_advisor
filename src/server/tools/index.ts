// ============================================================
//  src/server/tools/index.ts — MCP Tool Registry
//  Central registry that exports all tool declarations and handlers
// ============================================================

import { declaration as marketNewsDecl, handler as marketNewsHandler } from './marketNews';
import { declaration as marketDataDecl, handler as marketDataHandler } from './marketData';
import { declaration as housingDecl, handler as housingHandler } from './housingPrices';
import { declaration as taxDecl, handler as taxHandler } from './taxCalculator';
import { declaration as mortgageDecl, handler as mortgageHandler } from './mortgageRates';
import { declaration as insuranceDecl, handler as insuranceHandler } from './insuranceQuotes';
import { declaration as jobDecl, handler as jobHandler } from './jobMarketData';
import { declaration as rentVsBuyDecl, handler as rentVsBuyHandler } from './rentVsBuy';
import { declaration as eduDecl, handler as eduHandler } from './financialEducation';
import {
    declaration as visualizationDecl,
    handler as visualizationHandler,
    summaryDeclaration as visualizationSummaryDecl,
    summaryHandler as visualizationSummaryHandler,
} from './visualizations';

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
    visualizationDecl,
    visualizationSummaryDecl,
];

/**
 * Map of tool name → handler function.
 */
 
export const toolHandlers: Record<string, (args: any) => Promise<unknown>> = {
    [marketNewsDecl.name]: marketNewsHandler,
    [marketDataDecl.name]: marketDataHandler,
    [housingDecl.name]: housingHandler,
    [taxDecl.name]: taxHandler,
    [mortgageDecl.name]: mortgageHandler,
    [insuranceDecl.name]: insuranceHandler,
    [jobDecl.name]: jobHandler,
    [rentVsBuyDecl.name]: rentVsBuyHandler,
    [eduDecl.name]: eduHandler,
    [visualizationDecl.name]: visualizationHandler,
    [visualizationSummaryDecl.name]: visualizationSummaryHandler,
};

/**
 * Execute a tool by name with args. Returns the result object.
 */
export async function executeTool(name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
    const handler = toolHandlers[name];
    if (!handler) {
        return { code: 'unknown_tool', error: `Unknown tool: ${name}` };
    }
    try {
        const result = await handler(args || {});
        return result as Record<string, unknown>;
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[MCP:${name}] Error:`, message);
        return { code: 'tool_failed', error: `Tool ${name} failed: ${message}` };
    }
}
