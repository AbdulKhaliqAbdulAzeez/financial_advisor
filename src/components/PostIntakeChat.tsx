// ============================================================
//  PostIntakeChat.tsx — Freeform AI Chat (Post-Intake)
//  Full-featured chat with Gemini + MCP tool access.
//  User can ask any financial question after completing intake.
// ============================================================

import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import type { UserProfile, ChatMessage } from '../lib/types';
import { generateFreeformResponse, type ChatResponse } from '../lib/geminiService';
import { MessageBubble } from './chat/MessageBubble';
import { TypingIndicator } from './chat/TypingIndicator';

interface Props {
    profile: UserProfile;
}

const SUGGESTED_QUESTIONS = [
    '🏠 Should I rent or buy in my city?',
    '💰 What mortgage can I afford?',
    '📊 How does my salary compare to market rate?',
    '💳 Should I pay off debt or invest?',
    '📈 What\'s happening in the stock market?',
    '🏥 How much will health insurance cost me?',
    '📚 Where should I start learning about investing?',
    '💵 How much tax will I pay in my state?',
];

export function PostIntakeChat({ profile }: Props) {
    const navigate = useNavigate();
    const location = useLocation();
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

    // Pre-fill input from navigation state (e.g. from Dashboard MarketBanner badges)
    useEffect(() => {
        const prefill = (location.state as { prefill?: string } | null)?.prefill;
        if (prefill) {
            setInput(prefill);
            // Clear the state so a refresh doesn't re-prefill
            window.history.replaceState({}, '', location.pathname);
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
        get_market_news: '📰 Market News',
        get_market_data: '📊 Market Data',
        get_housing_prices: '🏠 Housing Prices',
        calculate_taxes: '💵 Tax Calculator',
        get_mortgage_rates: '🏦 Mortgage Rates',
        get_insurance_quotes: '🏥 Insurance Quotes',
        get_job_market_data: '💼 Job Market Data',
        analyze_rent_vs_buy: '🏠 Rent vs Buy',
        get_learning_resources: '📚 Learning Resources',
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
        <>
            <div className="app-bg">
                <div className="blob blob-teal" /><div className="blob blob-purple" /><div className="blob blob-mid" />
            </div>
            <div className="app-shell">
                <header className="topbar">
                    <div className="topbar-brand">
                        <div className="topbar-logo">
                            <img src="/logo.png" alt="Wealthwise AI" />
                        </div>
                        <span className="topbar-name">Wealth<span>wise</span> AI</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <button className="topbar-badge dash-back-btn" onClick={() => navigate('/dashboard')}>📊 Dashboard</button>
                        <button className="topbar-badge dash-back-btn" onClick={() => navigate('/intake')}>↩ Redo Intake</button>
                    </div>
                </header>

                <div className="chat-window" style={{ maxWidth: 800, margin: '0 auto', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <div className="chat-header">
                        <div className="chat-avatar">🤖</div>
                        <div className="chat-header-info">
                            <h3>Wealthwise AI — Ask Me Anything</h3>
                            <span>Powered by Gemini + 9 MCP financial tools</span>
                        </div>
                    </div>
                    {aiFallback && (
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            padding: '8px 14px', borderRadius: 8, margin: '0 0 8px',
                            background: 'rgba(251,146,60,0.12)', border: '1px solid rgba(251,146,60,0.35)',
                            fontSize: 13, color: '#fb923c',
                        }}>
                            <span>⚠️</span>
                            <span style={{ flex: 1 }}><strong>AI unavailable</strong> — responses are coming from a built-in fallback. Make sure the server is running (<code>npm run dev:all</code>) and your <code>GEMINI_API_KEY</code> is set.</span>
                            <button onClick={() => setAiFallback(false)} style={{ background: 'none', border: 'none', color: '#fb923c', cursor: 'pointer', fontSize: 16, lineHeight: 1 }}>×</button>
                        </div>
                    )}

                    <div className="chat-messages" ref={scrollRef}>
                        {messages.map(msg => (
                            <MessageBubble
                                key={msg.id}
                                message={msg}
                                onQuickReply={(text) => handleSend(text)}
                                chipsDisabled={isTyping}
                                onEdit={msg.id !== 'welcome' ? handleEdit : undefined}
                            />
                        ))}

                        {/* Tool badges (shown after AI response) */}
                        {lastToolsUsed.length > 0 && !isTyping && (
                            <div className="tool-badges">
                                {lastToolsUsed.map((tool, i) => (
                                    <span key={i} className="tool-badge">{toolLabels[tool] || tool}</span>
                                ))}
                            </div>
                        )}

                        {/* Suggested questions (shown on first message) */}
                        {messages.length === 1 && !isTyping && (
                            <div className="suggested-questions">
                                <p className="suggested-label">Try asking:</p>
                                <div className="suggested-grid">
                                    {SUGGESTED_QUESTIONS.map((q, i) => (
                                        <button
                                            key={i}
                                            className="suggested-chip"
                                            onClick={() => handleSend(q)}
                                        >
                                            {q}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {isTyping && (
                            <TypingIndicator />
                        )}
                    </div>

                    <div className="chat-input-area">
                        <textarea
                            ref={inputRef}
                            className="chat-textarea"
                            placeholder="Ask me about mortgages, taxes, investing, career salaries..."
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            rows={1}
                            disabled={isTyping}
                        />
                        <button
                            className="send-btn"
                            disabled={!input.trim() || isTyping}
                            onClick={() => handleSend()}
                        >
                            ▲
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
