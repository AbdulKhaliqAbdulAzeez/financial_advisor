// ============================================================
//  chat.js — Gemini AI proxy route with MCP tool support
//  Two modes:
//    1. 'intake' — rephrases template questions during intake flow
//    2. 'freeform' — post-intake Q&A with full tool access
//  Falls back to template messages if Gemini is unavailable.
// ============================================================

import { GoogleGenAI } from '@google/genai';
import { toolDeclarations, executeTool } from '../tools/index.js';

const MODEL = 'gemini-3.0-flash';
const MAX_TOOL_ROUNDS = 3; // Prevent infinite tool loops

// System prompt for INTAKE mode (rephrasing questions)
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

// System prompt for FREEFORM mode (post-intake Q&A with tools)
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
10. Respond ONLY with the message text. No metadata, no JSON wrapping.`;

let ai = null;

function getAI() {
    if (ai) return ai;
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'your_api_key_here') return null;
    ai = new GoogleGenAI({ apiKey });
    return ai;
}

/**
 * POST /api/chat
 * Body: { stepId, userMessage, templateMessage, profile, history, mode }
 * mode: 'intake' (default during intake) or 'freeform' (post-intake Q&A)
 */
export async function handleChat(req, res) {
    const { stepId, userMessage, templateMessage, profile, history, mode = 'intake' } = req.body;

    const client = getAI();
    if (!client) {
        return res.json({ message: templateMessage || 'I\'m here to help! Ask me anything about your finances.', source: 'template' });
    }

    try {
        const isFreeform = mode === 'freeform';
        const systemPrompt = isFreeform ? FREEFORM_SYSTEM_PROMPT : INTAKE_SYSTEM_PROMPT;

        // Build context prompt
        const profileSummary = buildProfileSummary(profile);
        const contextParts = [];

        if (!isFreeform) {
            // Intake mode: rephrasing questions
            contextParts.push(`## Current Step: ${stepId}`);
            contextParts.push(`## User just said: "${userMessage}"`);
            contextParts.push(`## User's profile so far:\n${profileSummary}`);
            contextParts.push(`## Template message (you must include this question, rephrased naturally):\n${templateMessage}`);
        } else {
            // Freeform mode: full Q&A
            contextParts.push(`## User's Financial Profile:\n${profileSummary}`);
            contextParts.push(`## User's Question: "${userMessage}"`);
        }
        const contextPrompt = contextParts.join('\n\n');

        // Build chat history
        const chatHistory = (history || []).slice(-12).map(msg => ({
            role: msg.role === 'ai' ? 'model' : 'user',
            parts: [{ text: msg.text }],
        }));

        // Config — include tools only in freeform mode
        const config = {
            systemInstruction: systemPrompt,
        };
        if (isFreeform) {
            config.tools = [{ functionDeclarations: toolDeclarations }];
        }

        // Build contents with history
        const contents = [
            ...chatHistory,
            { role: 'user', parts: [{ text: contextPrompt }] },
        ];

        // === Function calling loop ===
        let response = await client.models.generateContent({
            model: MODEL,
            contents,
            config,
        });

        const toolsUsed = [];
        let rounds = 0;

        while (response.functionCalls && response.functionCalls.length > 0 && rounds < MAX_TOOL_ROUNDS) {
            rounds++;
            const functionCall = response.functionCalls[0];
            console.log(`[MCP] Tool call: ${functionCall.name}(${JSON.stringify(functionCall.args)})`);

            // Execute the tool
            const result = await executeTool(functionCall.name, functionCall.args);
            toolsUsed.push(functionCall.name);

            // Feed result back to Gemini
            contents.push(response.candidates[0].content);
            contents.push({
                role: 'user',
                parts: [{
                    functionResponse: {
                        name: functionCall.name,
                        response: { result },
                    },
                }],
            });

            // Get next response (may call another tool or return text)
            response = await client.models.generateContent({
                model: MODEL,
                contents,
                config,
            });
        }

        const text = response.text?.trim();
        if (!text) {
            return res.json({
                message: templateMessage || 'I had trouble processing that. Could you rephrase your question?',
                source: 'template',
            });
        }

        return res.json({
            message: text,
            source: 'gemini',
            toolsUsed: toolsUsed.length > 0 ? toolsUsed : undefined,
        });
    } catch (err) {
        console.error('[Gemini] Error:', err.message || err);
        return res.json({
            message: templateMessage || 'I encountered an error. Please try again!',
            source: 'template',
        });
    }
}

/**
 * Builds a human-readable summary of the user's profile for Gemini context.
 */
function buildProfileSummary(profile) {
    if (!profile) return 'No profile data yet.';

    const lines = [];
    if (profile.age) lines.push(`Age: ${profile.age}, targeting retirement at ${profile.retirementAge || 65}`);
    if (profile.currentCity) lines.push(`Location: ${profile.moveIntent ? profile.futureCity || 'Moving (TBD)' : profile.currentCity}`);
    if (profile.hasPartner !== undefined) lines.push(`Relationship: ${profile.hasPartner ? 'Has a partner' : 'Solo'}`);
    if (profile.kidsTimeline && profile.kidsTimeline !== 'none') lines.push(`Kids: ${profile.kidsTimeline}`);
    if (profile.career) lines.push(`Career: ${profile.career}`);
    if (profile.salary) lines.push(`Salary: $${profile.salary.toLocaleString()}/yr`);
    if (profile.salaryGrowthRate) lines.push(`Salary growth: ${profile.salaryGrowthRate}`);
    if (profile.sideIncome > 0) lines.push(`Side income: $${profile.sideIncome}/mo`);
    if (profile.employer401kMatch > 0) lines.push(`401(k) match: ${Math.round(profile.employer401kMatch * 100)}%`);
    if (profile.healthInsurance) lines.push(`Health insurance: ${profile.healthInsurance}`);
    if (profile.housing) lines.push(`Housing: ${profile.housing}`);
    if (profile.homeTimeline && profile.homeTimeline !== 'someday') lines.push(`Homeownership: ${profile.homeTimeline}`);
    if (profile.transport) lines.push(`Transport: ${profile.transport}`);
    if (profile.food) lines.push(`Food: ${profile.food}`);
    if (profile.hobbies) lines.push(`Hobbies: ${profile.hobbies}`);
    if (profile.conveniences) lines.push(`Subscriptions: ${profile.conveniences}`);
    if (profile.spendingAwareness) lines.push(`Spending awareness: ${profile.spendingAwareness}`);
    if (profile.debtAmount > 0) {
        lines.push(`Debt: $${profile.debtAmount.toLocaleString()} (${profile.debtBreakdown || 'unspecified type'})`);
        if (profile.debtPaymentPhase) lines.push(`Payment phase: ${profile.debtPaymentPhase}`);
    } else if (profile.debtAmount === 0) {
        lines.push('Debt: None');
    }
    if (profile.savings > 0) lines.push(`Savings: $${profile.savings.toLocaleString()}`);
    if (profile.existingAccounts && profile.existingAccounts !== 'none') lines.push(`Accounts: ${profile.existingAccounts}`);
    if (profile.riskProfile) lines.push(`Risk profile: ${profile.riskProfile}`);
    if (profile.shortTermGoal && profile.shortTermGoal !== 'none') lines.push(`Short-term goal: ${profile.shortTermGoal}`);
    if (profile.financialLiteracy) lines.push(`Financial literacy: ${profile.financialLiteracy}`);
    if (profile.emergencyReady) lines.push(`Emergency readiness: ${profile.emergencyReady}`);

    return lines.length > 0 ? lines.join('\n') : 'Just starting — no data collected yet.';
}
