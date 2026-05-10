'use client';
// ============================================================
//  PostIntakeChat.tsx — Freeform AI Chat (Post-Intake)
//  Full-featured chat with Gemini + MCP tool access.
//  Themed to match the V2 Resonant Stark dashboard.
// ============================================================

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { ChatMessage } from '../lib/types';
import { generateFreeformResponse, type ChatResponse } from '../lib/geminiService';
import { MessageBubble } from './chat/MessageBubble';
import { TypingIndicator } from './chat/TypingIndicator';
import { useProfile } from '../contexts/ProfileContext';
import './ChatIntake.css';
import './PostIntakeChat.css';

// Props removed — PostIntakeChat now consumes ProfileContext directly

const SUGGESTED_QUESTIONS = [
    'Should I rent or buy in my city?',
    'What mortgage can I afford?',
    'How does my salary compare to market rate?',
    'Should I pay off debt or invest first?',
    "What's happening in the stock market?",
    'How much will health insurance cost me?',
    'Where should I start learning about investing?',
    'How much tax will I owe this year?',
];

export function PostIntakeChat() {
    const { profile: profileOrNull, clearProfile } = useProfile();
    // Profile is guaranteed non-null by the chat page guard
    const profile = profileOrNull!;
    const pathname = usePathname();
    const router = useRouter();
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 'welcome',
            role: 'ai',
            text: `Welcome back! 💎 I've got your full financial profile loaded and I have access to live market data, housing prices, tax calculators, and more. Ask me anything about your finances — I'm here to help!`,
        },
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [lastToolsUsed, setLastToolsUsed] = useState<string[]>([]);
    /** true when the last AI response came from the fallback template (Gemini unreachable) */
    const [aiFallback, setAiFallback] = useState(false);
    const [showResetConfirm, setShowResetConfirm] = useState(false);

    useEffect(() => {
        const prefill = sessionStorage.getItem('chat_prefill');
        if (prefill) {
            sessionStorage.removeItem('chat_prefill');
            setInput(prefill);
            // Clear the state so a refresh doesn't re-prefill
            window.history.replaceState({}, '', pathname);
        }
     
    }, []);

    // Handle user editing a previously sent message.
    // Trims everything after the edited message and re-sends to AI.
    const handleEdit = useCallback(async (msgId: string, newText: string) => {
        // Build trimmed history up to (and including) the edited message
        const msgIdx = messages.findIndex(m => m.id === msgId);
        if (msgIdx === -1) return;
        const trimmedHistory: ChatMessage[] = [
            ...messages.slice(0, msgIdx),
            { ...messages[msgIdx], text: newText },
        ];
        setMessages(trimmedHistory);
        setIsTyping(true);
        setLastToolsUsed([]);
        try {
            const response = await generateFreeformResponse(newText, profile, trimmedHistory);
            setLastToolsUsed(response.toolsUsed || []);
            setAiFallback(response.source === 'template');
            setMessages(prev => [...prev, { id: `ai-${Date.now()}`, role: 'ai', text: response.message, source: response.source, visualization: response.visualization, visualizations: response.visualizations, quickReplies: response.quickReplies }]);
        } catch {
            setAiFallback(true);
            setMessages(prev => [...prev, { id: `err-${Date.now()}`, role: 'ai', text: 'Sorry, I had trouble with that edit. Please try again!', source: 'template' }]);
        } finally {
            setIsTyping(false);
            inputRef.current?.focus();
        }
    }, [messages, profile]);
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    const scrollToChat = useCallback(() => {
        const body = document.querySelector('.pc-body');
        body?.scrollIntoView({ behavior: 'smooth' });
    }, []);

    // Auto-scroll on new messages
    useEffect(() => {
        if (messages.length > 1 || isTyping) {
            // Scroll the window to the bottom since we use natural scroll
            window.scrollTo({
                top: document.documentElement.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [messages, isTyping]);

    // Tool name → friendly label
    const toolLabels: Record<string, string> = useMemo(() => ({
        get_market_news:      'Market News',
        get_market_data:      'Market Data',
        get_housing_prices:   'Housing Prices',
        calculate_taxes:      'Tax Calculator',
        get_mortgage_rates:   'Mortgage Rates',
        get_insurance_quotes: 'Insurance Quotes',
        get_job_market_data:  'Job Market Data',
        analyze_rent_vs_buy:  'Rent vs Buy',
        get_learning_resources: 'Learning Resources',
        show_visualization: 'Visualization',
        show_financial_summary: 'Financial Summary',
    }), []);

    const handleSend = useCallback(async (text?: string) => {
        const msg = (text ?? input).trim();
        if (!msg || isTyping) return;

        setInput('');
        const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: msg };
        setMessages(prev => [...prev.map(message => ({ ...message, quickReplies: undefined })), userMsg]);
        setIsTyping(true);
        setLastToolsUsed([]);

        try {
            const allMessages = [...messages, userMsg];
            const response: ChatResponse = await generateFreeformResponse(msg, profile, allMessages);

            setLastToolsUsed(response.toolsUsed || []);
            setAiFallback(response.source === 'template');
            const aiMsg: ChatMessage = {
                id: `ai-${Date.now()}`,
                role: 'ai',
                text: response.message,
                source: response.source,
                visualization: response.visualization,
                visualizations: response.visualizations,
                quickReplies: response.quickReplies,
            };
            setMessages(prev => [...prev, aiMsg]);
        } catch {
            setAiFallback(true);
            setMessages(prev => [...prev, {
                id: `err-${Date.now()}`,
                role: 'ai',
                text: 'Sorry, I had trouble processing that. Please try again!',
                source: 'template',
            }]);
        } finally {
            setIsTyping(false);
            inputRef.current?.focus();
        }
    }, [input, isTyping, messages, profile]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    return (
        <div className="pc-shell">
            {/* Ambient gradient blobs */}
            <div className="pc-ambient" aria-hidden="true">
                <div className="pc-blob pc-blob--teal" />
                <div className="pc-blob pc-blob--purple" />
            </div>

            {/* Sticky/Floating Reset Button */}
            <button 
                type="button" 
                className="pc-floating-reset" 
                onClick={() => setShowResetConfirm(true)}
                title="Reset Plan"
                aria-label="Reset Plan"
            >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                    <path d="M3 3v5h5" />
                </svg>
            </button>

            <section className="pc-hero" aria-labelledby="chat-hero-title">
                <div className="pc-hero__media" aria-hidden="true" />
                <div className="pc-hero__overlay" aria-hidden="true" />
                <div className="pc-hero__content">
                    <div className="pc-hero__topline">
                        <p className="pc-hero__eyebrow">AI Financial Advisor</p>
                        <span className="pc-hero__user">Local plan activated</span>
                    </div>
                    <h1 id="chat-hero-title" className="pc-hero__title">Build a financial plan you can actually use.</h1>
                    <p className="pc-hero__subtitle">
                        Wealthwise AI turns your profile into projections, action steps, live data checks,
                        and an advisor chat that can explain every tradeoff.
                    </p>
                    <div className="pc-hero__pills" aria-label="Advisor capabilities">
                        <span>Live market data</span>
                        <span>Tax and housing tools</span>
                        <span>Personal projections</span>
                    </div>
                </div>

                {/* Scroll hint */}
                <button type="button" className="pc-hero__scroll-hint" onClick={scrollToChat} aria-label="Scroll to chat">
                    <span className="pc-hero__scroll-text">Start chatting</span>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M7 13l5 5 5-5M7 6l5 5 5-5" />
                    </svg>
                </button>
            </section>

            {showResetConfirm && (
                <div className="pc-reset-modal" role="dialog" aria-modal="true" aria-labelledby="pc-reset-title">
                    <div className="pc-reset-modal__panel">
                        <h2 id="pc-reset-title">Reset your plan?</h2>
                        <p>This clears your saved financial profile and restarts the planning flow.</p>
                        <div className="pc-reset-modal__actions">
                            <button type="button" className="pc-reset-modal__cancel" onClick={() => setShowResetConfirm(false)}>
                                Cancel
                            </button>
                            <button type="button" className="pc-reset-modal__confirm" onClick={handleResetPlan}>
                                Reset Plan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Body */}
            <div className="pc-body">
                <div className="pc-inner">
                    {/* AI unavailable banner */}
                    {aiFallback && (
                        <div className="pc-fallback" role="alert">
                            <p>
                                <strong>AI unavailable</strong> — responses are from a built-in fallback.
                                Ensure the server is running and your <code>GEMINI_API_KEY</code> is set.
                            </p>
                            <button
                                type="button"
                                className="pc-fallback__close"
                                onClick={() => setAiFallback(false)}
                                aria-label="Dismiss warning"
                            >
                                ×
                            </button>
                        </div>
                    )}

                    {/* Messages */}
                    <div className="pc-messages" ref={scrollRef} aria-live="polite" aria-label="Chat messages">
                        {messages.map(msg => (
                            <MessageBubble
                                key={msg.id}
                                message={msg}
                                onQuickReply={(text) => handleSend(text)}
                                chipsDisabled={isTyping}
                                onEdit={msg.id !== 'welcome' ? handleEdit : undefined}
                            />
                        ))}

                        {/* Tool-use badges */}
                        {lastToolsUsed.length > 0 && !isTyping && (
                            <div className="pc-tools" aria-label="Tools used">
                                {lastToolsUsed.map((tool, i) => (
                                    <span key={i} className="pc-tool-badge">{toolLabels[tool] || tool}</span>
                                ))}
                            </div>
                        )}

                        {/* Suggested questions — shown only on the welcome message */}
                        {messages.length === 1 && !isTyping && (
                            <div className="pc-suggestions">
                                <p className="pc-suggestions__label">Try asking</p>
                                <div className="pc-suggestions__grid">
                                    {SUGGESTED_QUESTIONS.map((q, i) => (
                                        <button
                                            key={i}
                                            type="button"
                                            className="pc-suggestion-chip"
                                            onClick={() => handleSend(q)}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {isTyping && <TypingIndicator />}
                    </div>

                    {/* Input area */}
                    <div className="pc-input-area">
                        <textarea
                            ref={inputRef}
                            className="pc-textarea"
                            placeholder="Ask me about mortgages, taxes, investing, salary benchmarks…"
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                            disabled={isTyping}
                            aria-label="Message input"
                        />
                        <button
                            type="button"
                            className="pc-send-btn"
                            disabled={!input.trim() || isTyping}
                            onClick={() => handleSend()}
                            aria-label="Send message"
                        >
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                <path d="M9 14V4M4 9l5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
