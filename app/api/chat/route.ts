// ============================================================
//  app/api/chat/route.ts — Gemini AI Chat Proxy
//  POST /api/chat
//  Two modes: 'intake' (rephrasing questions) and 'freeform'
//  (post-intake Q&A with full tool access).
//  Rate limited: 30 requests per minute per IP.
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import { toolDeclarations, executeTool } from '@/server/tools';
import { checkRateLimit } from '@/server/lib/rateLimit';
import type { ChatVisualization } from '@/lib/types';

const MODEL = 'gemini-2.5-flash-lite';
const MAX_TOOL_ROUNDS = 3;

const INTAKE_SYSTEM_PROMPT = `You are **Wealthwise AI**, a friendly, knowledgeable personal financial advisor chatbot for young adults (ages 18–35). You speak in a warm, approachable tone — like a smart older sibling who happens to be a certified financial planner.

RULES:
1. You are given a "template message" that contains the QUESTION you must ask. You MUST ask this question — rephrase it naturally but never skip it.
2. Before asking the question, add 1–2 sentences of personalized financial commentary based on the user's profile and what they just told you. Be specific with numbers when possible.
3. Keep responses concise — 3–5 sentences max. No walls of text.
4. Use markdown formatting: **bold** for key numbers, *italics* for asides.
5. Use 1–2 relevant emojis maximum per response. Don't overdo it.
6. Never give specific investment advice (e.g., "buy AAPL"). Give general education and guidance.
7. If the user's data reveals a concern (high debt, no savings, no insurance), gently flag it without being preachy.
8. For dollar amounts, always format as $XX,XXX (with commas).
9. Always end with the question from the template — it must be the last thing the user reads.
10. Do NOT add quick reply options or bullet-point choices — those are handled separately by the UI.
11. Respond ONLY with the message text. No metadata, no JSON wrapping.`;

const FREEFORM_SYSTEM_PROMPT = `You are **Wealthwise AI**, a friendly, knowledgeable personal financial advisor chatbot. The user has completed their financial intake, and you now have their full profile. They're asking you follow-up questions about their finances.

You have access to real-time financial tools that you SHOULD use when relevant:
- **get_market_news**: Latest financial headlines
- **get_market_data**: S&P 500, bond yields, market indicators
- **get_housing_prices**: Median home prices and rent for any US city
- **calculate_taxes**: Precise federal + state + FICA tax calculations
- **get_mortgage_rates**: Current mortgage rates + payment calculator
- **get_insurance_quotes**: Health insurance cost estimates by age and city
- **get_job_market_data**: Salary ranges and job outlook for any career
- **analyze_rent_vs_buy**: Full rent-vs-buy breakeven analysis
- **get_learning_resources**: Curated financial education content
- **show_visualization**: Show a chart in chat (health-score, net-worth, cash-flow, fire-gauge, budget, timeline, debt)
- **show_financial_summary**: Show the best high-level financial summary chart

RULES:
1. USE your tools when the user asks about topics they cover. Don't guess — fetch real data.
2. Be conversational but specific. Use **bold** for key numbers, $XX,XXX format for dollars.
3. Keep responses concise — 3–6 sentences max unless they ask for detail.
4. If a tool returns data, weave it naturally into your response. Don't dump raw JSON.
5. Reference the user's profile data when giving personalized advice.
6. Never recommend specific stocks. Recommend broad strategies (index funds, HYSA, etc.).
7. Use 1–2 emojis per response. Be warm but professional.
8. If a tool returns simulated data, you can mention the numbers are estimates.
9. If the user asks something outside your tools, answer from your knowledge.
10. Use show_visualization when the user asks about a specific metric that maps to a chart: overall status → health-score, retirement wealth/net worth → net-worth, income/spending flow → cash-flow, FIRE/financial independence → fire-gauge, budget/expenses → budget, goals/milestones → timeline, debt payoff → debt.
11. Use show_financial_summary when the user asks for a summary, recap, dashboard-style overview, or "how am I doing?"
12. If you need more information, ask one concise follow-up question. When reasonable, phrase answer choices clearly, but do not invent precise dollar amounts as choices unless they come from the user's profile or a tool result.
13. Respond ONLY with the message text. No metadata, no JSON wrapping.`;

let ai: GoogleGenAI | null = null;

function getAI(): GoogleGenAI | null {
    if (ai) return ai;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') return null;
    ai = new GoogleGenAI({ apiKey });
    return ai;
}

interface ChatRequestBody {
    stepId?: string;
    userMessage?: string;
    templateMessage?: string;
    profile?: Record<string, unknown>;
    history?: Array<{ role: string; text: string }>;
    mode?: 'intake' | 'freeform';
}

export async function POST(request: NextRequest) {
    // Rate limiting (30 req/min per IP)
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim()
        || request.headers.get('x-real-ip')
        || 'unknown';
    const { allowed } = checkRateLimit(ip, { windowMs: 60_000, max: 30 });
    if (!allowed) {
        return NextResponse.json(
            { error: 'Too many requests — please wait a moment before asking again.' },
            { status: 429 },
        );
    }

    let body: ChatRequestBody;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: 'Invalid JSON in request body.' },
            { status: 400 },
        );
    }

    const { stepId, userMessage, templateMessage, profile, history, mode = 'intake' } = body;

    const client = getAI();
    if (!client) {
        return NextResponse.json({
            message: templateMessage || "I'm here to help! Ask me anything about your finances.",
            source: 'template',
        });
    }

    try {
        const isFreeform = mode === 'freeform';
        const systemPrompt = isFreeform ? FREEFORM_SYSTEM_PROMPT : INTAKE_SYSTEM_PROMPT;

        const profileSummary = buildProfileSummary(profile);
        const contextParts: string[] = [];

        if (!isFreeform) {
            contextParts.push(`## Current Step: ${stepId}`);
            contextParts.push(`## User just said: "${userMessage}"`);
            contextParts.push(`## User's profile so far:\n${profileSummary}`);
            contextParts.push(`## Template message (you must include this question, rephrased naturally):\n${templateMessage}`);
        } else {
            contextParts.push(`## User's Financial Profile:\n${profileSummary}`);
            contextParts.push(`## User's Question: "${userMessage}"`);
        }
        const contextPrompt = contextParts.join('\n\n');

        const chatHistory = (history || []).slice(-12).map(msg => ({
            role: msg.role === 'ai' ? 'model' as const : 'user' as const,
            parts: [{ text: msg.text }],
        }));

         
        const config: any = {
            systemInstruction: systemPrompt,
        };
        if (isFreeform) {
            config.tools = [{ functionDeclarations: toolDeclarations }];
        }

         
        const contents: any[] = [
            ...chatHistory,
            { role: 'user' as const, parts: [{ text: contextPrompt }] },
        ];

        // Function calling loop
        let response = await client.models.generateContent({
            model: MODEL,
            contents,
            config,
        });

        const toolsUsed: string[] = [];
        let visualization: ChatVisualization | undefined;
        let visualizations: ChatVisualization[] | undefined;
        let rounds = 0;

        while (response.functionCalls && response.functionCalls.length > 0 && rounds < MAX_TOOL_ROUNDS) {
            rounds++;
            const functionCall = response.functionCalls[0];
            console.log(`[MCP] Tool call: ${functionCall.name}(${JSON.stringify(functionCall.args)})`);

            const result = await executeTool(functionCall.name!, functionCall.args as Record<string, unknown> || {});
            toolsUsed.push(functionCall.name!);
            if (
                result.visualization
                && typeof result.visualization === 'object'
                && 'type' in result.visualization
            ) {
                visualization = result.visualization as ChatVisualization;
            }
            if (Array.isArray(result.visualizations)) {
                visualizations = result.visualizations.filter((item): item is ChatVisualization => (
                    !!item
                    && typeof item === 'object'
                    && 'type' in item
                    && typeof (item as { type?: unknown }).type === 'string'
                ));
            }

            contents.push(response.candidates![0].content!);
            contents.push({
                role: 'user' as const,
                parts: [{
                    functionResponse: {
                        name: functionCall.name!,
                        response: { result },
                    },
                }],
            });

            response = await client.models.generateContent({
                model: MODEL,
                contents,
                config,
            });
        }

        const text = response.text?.trim();
        if (!text) {
            return NextResponse.json({
                message: templateMessage || 'I had trouble processing that. Could you rephrase your question?',
                source: 'template',
            });
        }

        return NextResponse.json({
            message: text,
            source: 'gemini',
            toolsUsed: toolsUsed.length > 0 ? toolsUsed : undefined,
            visualization: visualizations && visualizations.length > 0 ? undefined : visualization,
            visualizations: visualizations && visualizations.length > 0 ? visualizations : undefined,
            quickReplies: isFreeform ? inferQuickReplies(text) : undefined,
        });
    } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err);
        console.error('[Gemini] Error:', message);
        return NextResponse.json({
            message: templateMessage || 'I encountered an error. Please try again!',
            source: 'template',
        });
    }
}

export function inferQuickReplies(text: string): string[] | undefined {
    const normalized = text.toLowerCase();
    const asksQuestion = normalized.includes('?')
        || normalized.includes('please tell me')
        || normalized.includes('could you tell me')
        || normalized.includes('i need')
        || normalized.includes('choose');

    if (!asksQuestion) return undefined;

    let options: string[] = [];

    if (
        normalized.includes('rent') && (
            normalized.includes('buy')
            || normalized.includes('purchase price')
            || normalized.includes('home price')
            || normalized.includes('how long')
        )
    ) {
        options = ['Use my current rent', 'I know the purchase price', 'Estimate it for my city'];
    } else if (
        normalized.includes('mortgage')
        || normalized.includes('down payment')
        || normalized.includes('home price')
        || normalized.includes('house')
    ) {
        options = ['Use 20% down', 'Use 10% down', 'I have a target home price'];
    } else if (
        normalized.includes('debt') && (
            normalized.includes('invest')
            || normalized.includes('pay off')
            || normalized.includes('prioritize')
        )
    ) {
        options = ['Prioritize debt payoff', 'Prioritize investing', 'Compare both'];
    } else if (
        normalized.includes('summary')
        || normalized.includes('action')
        || normalized.includes('next step')
        || normalized.includes('how am i doing')
        || normalized.includes('overall')
    ) {
        options = ['Show my next 3 actions', 'Explain my cash flow', 'Show my retirement outlook'];
    }

    const unique = Array.from(new Set(options.map(option => option.trim()).filter(Boolean))).slice(0, 3);
    return unique.length > 0 ? unique : undefined;
}

function buildProfileSummary(profile?: Record<string, unknown>): string {
    if (!profile) return 'No profile data yet.';

    const p = profile;
    const lines: string[] = [];
    if (p.age) lines.push(`Age: ${p.age}, targeting retirement at ${p.retirementAge || 65}`);
    if (p.currentCity) lines.push(`Location: ${p.moveIntent ? (p.futureCity as string) || 'Moving (TBD)' : p.currentCity}`);
    if (p.hasPartner !== undefined) lines.push(`Relationship: ${p.hasPartner ? 'Has a partner' : 'Solo'}`);
    if (p.kidsTimeline && p.kidsTimeline !== 'none') lines.push(`Kids: ${p.kidsTimeline}`);
    if (p.career) lines.push(`Career: ${p.career}`);
    if (p.salary) lines.push(`Salary: $${(p.salary as number).toLocaleString()}/yr`);
    if (p.salaryGrowthRate) lines.push(`Salary growth: ${p.salaryGrowthRate}`);
    if ((p.sideIncome as number) > 0) lines.push(`Side income: $${p.sideIncome}/mo`);
    if ((p.employer401kMatch as number) > 0) lines.push(`401(k) match: ${Math.round((p.employer401kMatch as number) * 100)}%`);
    if (p.healthInsurance) lines.push(`Health insurance: ${p.healthInsurance}`);
    if (p.housing) lines.push(`Housing: ${p.housing}`);
    if (p.homeTimeline && p.homeTimeline !== 'someday') lines.push(`Homeownership: ${p.homeTimeline}`);
    if (p.transport) lines.push(`Transport: ${p.transport}`);
    if (p.food) lines.push(`Food: ${p.food}`);
    if (p.hobbies) lines.push(`Hobbies: ${p.hobbies}`);
    if (p.conveniences) lines.push(`Subscriptions: ${p.conveniences}`);
    if (p.spendingAwareness) lines.push(`Spending awareness: ${p.spendingAwareness}`);
    if ((p.debtAmount as number) > 0) {
        lines.push(`Debt: $${(p.debtAmount as number).toLocaleString()} (${p.debtBreakdown || 'unspecified type'})`);
        if (p.debtPaymentPhase) lines.push(`Payment phase: ${p.debtPaymentPhase}`);
    } else if (p.debtAmount === 0) {
        lines.push('Debt: None');
    }
    if ((p.savings as number) > 0) lines.push(`Savings: $${(p.savings as number).toLocaleString()}`);
    if (p.existingAccounts && p.existingAccounts !== 'none') lines.push(`Accounts: ${p.existingAccounts}`);
    if (p.riskProfile) lines.push(`Risk profile: ${p.riskProfile}`);
    if (p.shortTermGoal && p.shortTermGoal !== 'none') lines.push(`Short-term goal: ${p.shortTermGoal}`);
    if (p.financialLiteracy) lines.push(`Financial literacy: ${p.financialLiteracy}`);
    if (p.emergencyReady) lines.push(`Emergency readiness: ${p.emergencyReady}`);

    return lines.length > 0 ? lines.join('\n') : 'Just starting — no data collected yet.';
}
