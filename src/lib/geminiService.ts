'use client';
// ============================================================
//  geminiService.ts — Frontend client for the Gemini chat proxy
//  Calls POST /api/chat and falls back to template on failure
// ============================================================

import type { UserProfile, StepId, ChatMessage } from './types';
import { buildApiUrl, logApiError, logApiHttpError } from './apiConfig';

const INTAKE_TIMEOUT_MS = 8000;
const FREEFORM_TIMEOUT_MS = 15000; // Tools may need more time

export interface ChatResponse {
    message: string;
    source: 'gemini' | 'template';
    toolsUsed?: string[];
    visualization?: ChatMessage['visualization'];
    visualizations?: ChatMessage['visualizations'];
    quickReplies?: string[];
}

/**
 * Sends the current step context to the Gemini backend proxy (intake mode).
 * Returns the AI-generated message, or the template message on failure.
 */
export async function generateAIResponse(
    stepId: StepId,
    userMessage: string,
    templateMessage: string,
    profile: Partial<UserProfile>,
    history: ChatMessage[],
): Promise<ChatResponse> {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

        const res = await fetch(buildApiUrl('/api/chat'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
                stepId,
                userMessage,
                templateMessage,
                profile,
                mode: 'intake',
                history: history.slice(-10).map(m => ({
                    role: m.role,
                    text: m.text,
                })),
            }),
        });

        clearTimeout(timer);
        if (!res.ok) {
            logApiHttpError('POST /api/chat (intake)', res);
            return { message: templateMessage, source: 'template' };
        }
        return await res.json();
    } catch (err) {
        logApiError('POST /api/chat (intake)', err);
        return { message: templateMessage, source: 'template' };
    }
}

/**
 * Sends a freeform question to Gemini with full profile context and MCP tool access.
 * Used in the post-intake chat component.
 */
export async function generateFreeformResponse(
    userMessage: string,
    profile: Partial<UserProfile>,
    history: ChatMessage[],
): Promise<ChatResponse> {
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), FREEFORM_TIMEOUT_MS);

        const res = await fetch(buildApiUrl('/api/chat'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
                userMessage,
                profile,
                mode: 'freeform',
                history: history.slice(-12).map(m => ({
                    role: m.role,
                    text: m.text,
                })),
            }),
        });

        clearTimeout(timer);
        if (!res.ok) {
            logApiHttpError('POST /api/chat (freeform)', res);
            return {
                message: 'I had trouble connecting. Please try again in a moment!',
                source: 'template',
            };
        }
        return await res.json();
    } catch (err) {
        logApiError('POST /api/chat (freeform)', err);
        return {
            message: 'I\'m having trouble reaching my data sources right now. Try asking again!',
            source: 'template',
        };
    }
}
