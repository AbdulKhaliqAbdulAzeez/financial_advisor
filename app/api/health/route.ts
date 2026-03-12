// ============================================================
//  app/api/health/route.ts — Health check endpoint
//  GET /api/health → { status, gemini, timestamp }
// ============================================================

import { NextResponse } from 'next/server';

const hasGemini = !!process.env.GEMINI_API_KEY
    && process.env.GEMINI_API_KEY !== 'your_api_key_here';

export async function GET() {
    return NextResponse.json({
        status: 'ok',
        gemini: hasGemini,
        timestamp: new Date().toISOString(),
    });
}
