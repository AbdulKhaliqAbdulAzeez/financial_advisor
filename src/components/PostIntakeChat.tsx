'use client';
// ============================================================
//  PostIntakeChat.tsx — Freeform AI Chat (Post-Intake)
//  Full-featured chat with Gemini + MCP tool access.
//  Themed to match the V2 Resonant Stark dashboard.
// ============================================================

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { ChatMessage } from '../lib/types';
import { generateFreeformResponse, type ChatResponse } from '../lib/geminiService';
import { MessageBubble } from './chat/MessageBubble';
import { TypingIndicator } from './chat/TypingIndicator';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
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
    const { profile: profileOrNull } = useProfile();
    // Profile is guaranteed non-null by the chat page guard
    const profile = profileOrNull!;
    const router = useRouter();
    const pathname = usePathname();
    const { user } = useAuth();
    const avatarText = user?.name
        ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
        : (user?.email?.[0] ?? '?').toUpperCase();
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

    useEffect(() => {
        const prefill = sessionStorage.getItem('chat_prefill');
        if (prefill) {
            sessionStorage.removeItem('chat_prefill');
            setInput(prefill);
            // Clear the state so a refresh doesn't re-prefill
            window.history.replaceState({}, '', pathname);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
            setMessages(prev => [...prev, { id: `ai-${Date.now()}`, role: 'ai', text: response.message, source: response.source }]);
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

    // Auto-scroll on new messages
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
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
    }), []);

    const handleSend = useCallback(async (text?: string) => {
        const msg = (text || input).trim();
        if (!msg || isTyping) return;

        setInput('');
        const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: msg };
        setMessages(prev => [...prev, userMsg]);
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

            {/* Top bar */}
            <div className="pc-topbar">
                <button
                    type="button"
                    className="pc-topbar__back"
                    onClick={() => router.push('/dashboard')}
                    aria-label="Back to dashboard"
                >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Dashboard
                </button>

                <span className="pc-topbar__title">AI Financial Advisor</span>

                <button
                    type="button"
                    className="pc-topbar__avatar"
                    onClick={() => router.push('/account')}
                    aria-label="Go to account"
                    title="Account"
                >
                    {avatarText}
                </button>
            </div>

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
