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
import { ChatVisualization } from './chat/ChatVisualization';
import { TypingIndicator } from './chat/TypingIndicator';
import { useProfile } from '../contexts/ProfileContext';
import { ChatHero } from './ChatHero';
import { buildPostIntakeRecapMessage, POST_INTAKE_RECAP_VISUALIZATIONS } from './postIntakeRecap';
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

const GUEST_INTAKE_DRAFT_KEY = 'wealthwise_draft_v1_guest';

interface PostIntakeChatProps {
    mode?: 'page' | 'embedded';
}

export function PostIntakeChat({ mode = 'page' }: PostIntakeChatProps) {
    const { profile: profileOrNull, clearProfile } = useProfile();
    const profile = profileOrNull;
    const pathname = usePathname();
    const router = useRouter();
    const [messages, setMessages] = useState<ChatMessage[]>([
        buildPostIntakeRecapMessage('welcome'),
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [lastToolsUsed, setLastToolsUsed] = useState<string[]>([]);
    /** true when the last AI response came from the fallback template (Gemini unreachable) */
    const [aiFallback, setAiFallback] = useState(false);
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [showVisualDrawer, setShowVisualDrawer] = useState(false);
    const [visualDrawerInput, setVisualDrawerInput] = useState('');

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
        if (!profile) return;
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
        setAiFallback(false);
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
    const visualDrawerRef = useRef<HTMLDivElement>(null);
    const visualDrawerInputRef = useRef<HTMLTextAreaElement>(null);

    const handleResetPlan = useCallback(() => {
        setShowResetConfirm(false);
        try {
            sessionStorage.removeItem('chat_prefill');
            localStorage.removeItem(GUEST_INTAKE_DRAFT_KEY);
        } catch {
            // Storage can be unavailable in private browsing or server-like test environments.
        }
        setMessages([]);
        setInput('');
        setLastToolsUsed([]);
        setAiFallback(false);
        clearProfile();
        if (mode === 'page') {
            router.push('/chat');
        }
    }, [clearProfile, mode, router]);

    // Auto-scroll on new messages
    useEffect(() => {
        if (messages.length > 1 || isTyping) {
            if (mode === 'embedded') {
                if (scrollRef.current) {
                    if (typeof scrollRef.current.scrollTo === 'function') {
                        scrollRef.current.scrollTo({
                            top: scrollRef.current.scrollHeight,
                            behavior: 'smooth',
                        });
                    } else {
                        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                    }
                }
            } else {
                window.scrollTo({
                    top: document.documentElement.scrollHeight,
                    behavior: 'smooth'
                });
            }
        }
    }, [messages, isTyping, mode]);

    useEffect(() => {
        if (!showVisualDrawer) return;

        window.requestAnimationFrame(() => {
            visualDrawerRef.current?.scrollIntoView({
                block: 'nearest',
                inline: 'nearest',
                behavior: 'smooth',
            });
            visualDrawerInputRef.current?.focus({ preventScroll: true });
        });
    }, [showVisualDrawer]);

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
        if (!msg || isTyping || !profile) return;

        setInput('');
        const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', text: msg };
        setMessages(prev => [...prev.map(message => ({ ...message, quickReplies: undefined })), userMsg]);
        setIsTyping(true);
        setLastToolsUsed([]);
        setAiFallback(false);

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

    const handleVisualDrawerSend = useCallback(() => {
        const msg = visualDrawerInput.trim();
        if (!msg || isTyping) return;

        setVisualDrawerInput('');
        setShowVisualDrawer(false);
        handleSend(msg);
    }, [handleSend, isTyping, visualDrawerInput]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleVisualDrawerKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleVisualDrawerSend();
        }
    };

    if (!profile) {
        return (
            <div className={mode === 'embedded' ? 'pc-embedded-shell' : 'pc-shell'}>
                <div className="pc-profile-missing" role="status">
                    Your profile is not loaded yet. Complete the intake to start the advisor.
                </div>
            </div>
        );
    }

    const panel = (
        <>
            {mode === 'embedded' && (
                <div className="pc-embedded-header">
                    <div>
                        <h2>Wealthwise Advisor</h2>
                        <p>Ask follow-up questions about your plan.</p>
                    </div>
                    <div className="pc-embedded-header__actions">
                        <button
                            type="button"
                            className="pc-show-visuals-btn"
                            onClick={() => setShowVisualDrawer(true)}
                            aria-label="Show financial visuals"
                        >
                            Show visuals
                        </button>
                        <button
                            type="button"
                            className="pc-embedded-header__icon"
                            onClick={() => setShowResetConfirm(true)}
                            title="Reset Plan"
                            aria-label="Reset Plan"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                                <path d="M3 3v5h5" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

            {showVisualDrawer && (
                <div ref={visualDrawerRef} className="pc-visual-drawer" role="dialog" aria-modal="false" aria-label="Financial visuals">
                    <div className="pc-visual-drawer__header">
                        <div>
                            <h2>Financial visuals</h2>
                            <p>Your core plan views.</p>
                        </div>
                        <button
                            type="button"
                            className="pc-visual-drawer__close"
                            onClick={() => setShowVisualDrawer(false)}
                            aria-label="Close financial visuals"
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                            </svg>
                        </button>
                    </div>
                    <div className="pc-visual-drawer__body">
                        {POST_INTAKE_RECAP_VISUALIZATIONS.map((visualization) => (
                            <ChatVisualization key={visualization.type} type={visualization.type} />
                        ))}
                    </div>
                    <div className="pc-visual-drawer__chat" aria-label="Ask about financial visuals">
                        <textarea
                            ref={visualDrawerInputRef}
                            className="pc-visual-drawer__textarea"
                            placeholder="Ask about these visuals..."
                            value={visualDrawerInput}
                            onChange={e => setVisualDrawerInput(e.target.value)}
                            onKeyDown={handleVisualDrawerKeyDown}
                            rows={2}
                            disabled={isTyping}
                            aria-label="Ask about these visuals"
                        />
                        <button
                            type="button"
                            className="pc-visual-drawer__send"
                            disabled={!visualDrawerInput.trim() || isTyping}
                            onClick={handleVisualDrawerSend}
                            aria-label="Send visual question"
                        >
                            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                <path d="M9 14V4M4 9l5-5 5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}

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

            <div className="pc-body">
                <div className="pc-inner">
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

                        {lastToolsUsed.length > 0 && !isTyping && (
                            <div className="pc-tools" aria-label="Tools used">
                                {lastToolsUsed.map((tool, i) => (
                                    <span key={i} className="pc-tool-badge">{toolLabels[tool] || tool}</span>
                                ))}
                            </div>
                        )}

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
        </>
    );

    if (mode === 'embedded') {
        return <div className="pc-embedded-shell">{panel}</div>;
    }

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

            <ChatHero isProfileReady />
            {panel}
        </div>
    );
}
