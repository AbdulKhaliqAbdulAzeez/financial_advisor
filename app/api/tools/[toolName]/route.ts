// ============================================================
//  app/api/tools/[toolName]/route.ts — Direct MCP Tool Invocation
//  GET /api/tools/:toolName?params=<JSON>
//  Bypasses Gemini — returns raw tool JSON.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { executeTool } from '@/server/tools';
import { checkRateLimit } from '@/server/lib/rateLimit';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ toolName: string }> },
) {
    // Rate limiting (60 req/min per IP)
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim()
        || request.headers.get('x-real-ip')
        || 'unknown';
    const { allowed } = checkRateLimit(ip, { windowMs: 60_000, max: 60 });
    if (!allowed) {
        return NextResponse.json(
            { error: 'Too many requests — please wait a moment.' },
            { status: 429 },
        );
    }

    const { toolName } = await params;
    let args: Record<string, unknown> = {};

    const url = new URL(request.url);
    const paramsStr = url.searchParams.get('params');
    if (paramsStr) {
        try {
            args = JSON.parse(paramsStr);
        } catch {
            return NextResponse.json({ error: 'Invalid params JSON' }, { status: 400 });
        }
    }

    try {
        const result = await executeTool(toolName, args);

        if (result?.error) {
            const status = result.code === 'unknown_tool' ? 404 : 502;
            console.warn(`[API/tools] ${toolName} -> ${status}: ${result.error}`);
            return NextResponse.json(result, { status });
        }

        return NextResponse.json(result);
    } catch (err) {
        console.error(`[API/tools] ${toolName} unhandled error:`, err);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 },
        );
    }
}
