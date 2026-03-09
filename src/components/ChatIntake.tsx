// ============================================================
//  ChatIntake.tsx — Wealthwise AI V5 Glassmorphism Chat
//  Split-panel layout: chat (left) + live preview (right)
// ============================================================

import { useState, useEffect, useRef, useCallback } from 'react';
import { STEPS, STEP_ORDER } from '../lib/steps';
import type { UserProfile, ChatMessage, StepId } from '../lib/types';
import { DEFAULT_PROFILE } from '../lib/types';
import { formatDollar } from '../lib/parser';
import { fetchLookup } from '../lib/dataService';
import { salaryWithCOL } from '../lib/brain';
import { generateAIResponse } from '../lib/geminiService';
import { MessageBubble } from './chat/MessageBubble';
import { TypingIndicator } from './chat/TypingIndicator';
import { LivePreviewPanel } from './LivePreviewPanel';

// Total steps — derived from STEP_ORDER so it never goes stale when steps are added/removed
const TOTAL_STEPS = STEP_ORDER.length;

// Map step IDs to progress indices
const STEP_PROGRESS: Partial<Record<StepId, number>> = {
    // Personal Info
    age_retirement: 1,
    location_current: 2,
    location_move_intent: 3,
    location_destination: 4,
    relationship_status: 5,
    family_planning: 6,
    // Career & Income
    career_college: 7,
    career_grad_school: 8,
    career_field: 9,
    career_salary_confirm: 10,
    career_salary_custom: 11,
    salary_growth: 12,
    career_trajectory: 13,
    career_company_type: 14,
    career_remote: 15,
    side_income: 16,
    employer_401k: 17,
    employer_benefits: 18,
    health_insurance: 19,
    // Lifestyle & Expenses
    lifestyle_housing: 20,
    homeownership_goals: 21,
    lifestyle_transport: 22,
    lifestyle_food: 23,
    hobbies: 24,
    conveniences: 25,
    spending_awareness: 26,
    // Debt & Savings
    lifestyle_debt: 27,
    debt_breakdown: 28,
    debt_payments: 29,
    investments_savings: 30,
    existing_accounts: 31,
    investments_risk: 32,
    // Goals & Wrap-up
    short_term_goals: 33,
    financial_literacy: 34,
    safety_net: 34,
};

function uid() {
    return Math.random().toString(36).slice(2, 9);
}

// renderMd removed — markdown rendering now handled by <MessageBubble />

function buildSummary(profile: Partial<UserProfile>) {
    const loc = profile.moveIntent ? profile.futureCity || 'New city' : profile.currentCity || '—';
    const riskLabel = { conservative: 'Conservative 😨', moderate: 'Moderate 😐', aggressive: 'Aggressive 🤑' }[profile.riskProfile ?? 'moderate'];
    const emergencyLabel = { cash: 'Has a cash cushion 💵', card: 'Would use credit card 💳', family: 'Would ask family 👨‍👩‍👦' }[profile.emergencyReady ?? 'card'];
    const partnerLabel = profile.hasPartner ? 'With partner 👫' : 'Solo 🧍';
    const kidsLabel = { none: 'No kids planned', '5plus': 'Maybe in 5+ years', '2to3': 'Within 2–3 years', already: 'Already has kids' }[profile.kidsTimeline ?? 'none'];
    const insuranceLabel = { employer: 'Employer plan 🏥', parents: "Parents' plan 👨‍👩‍👦", marketplace: 'Marketplace 🛒', none: 'Uninsured 😬' }[profile.healthInsurance ?? 'employer'];
    const growthLabel = { fast: 'Fast growth 🚀', steady: 'Steady raises 📈', flat: 'Mostly flat 📊' }[profile.salaryGrowthRate ?? 'steady'];
    const accountLabel = { none: 'None yet', '401k': '401(k) started 🏦', ira: 'IRA / Roth IRA', brokerage: 'Brokerage 📈', crypto: 'Crypto 🪙' }[profile.existingAccounts ?? 'none'];
    const goalLabel = { travel: 'Travel ✈️', wedding: 'Wedding 💍', house_down: 'Down payment 🏠', car: 'New car 🚗', none: 'Nothing specific' }[profile.shortTermGoal ?? 'none'];
    return [
        { label: 'Age / Retirement', value: `${profile.age} → ${profile.retirementAge}` },
        { label: 'Future Location', value: loc },
        { label: 'Relationship', value: partnerLabel },
        { label: 'Kids', value: kidsLabel },
        { label: 'Career', value: profile.career || '—' },
        { label: 'Estimated Salary', value: formatDollar(profile.salary ?? 0) + '/yr' },
        { label: 'Salary Growth', value: growthLabel },
        { label: 'Side Income', value: (profile.sideIncome ?? 0) > 0 ? `${formatDollar(profile.sideIncome!)}/mo` : 'None' },
        { label: '401(k) Match', value: (profile.employer401kMatch ?? 0) > 0 ? `${Math.round((profile.employer401kMatch!) * 100)}%` : 'No match' },
        { label: 'Health Insurance', value: insuranceLabel },
        { label: 'Housing Plan', value: { roommates: 'Roommates 🍕', solo_rent: 'Solo Rent 🔑', buy: 'Buying 🏡' }[profile.housing ?? 'solo_rent'] },
        { label: 'Starting Savings', value: formatDollar(profile.savings ?? 0) },
        { label: 'Debt', value: (profile.debtAmount ?? 0) > 0 ? formatDollar(profile.debtAmount!) : 'Debt-free 🎉' },
        { label: 'Accounts', value: accountLabel },
        { label: 'Risk Profile', value: riskLabel },
        { label: 'Short-Term Goal', value: goalLabel },
        { label: 'Emergency Readiness', value: emergencyLabel },
    ];
}

// ── Draft auto-save helpers ──
function draftStorageKey(userId: string | undefined) {
    return `wealthwise_draft_v1_${userId ?? 'guest'}`;
}
interface IntakeDraft {
    step: StepId;
    profile: Partial<UserProfile>;
}
function loadDraft(userId: string | undefined): IntakeDraft | null {
    try {
        const raw = localStorage.getItem(draftStorageKey(userId));
        return raw ? (JSON.parse(raw) as IntakeDraft) : null;
    } catch { return null; }
}
function saveDraft(userId: string | undefined, step: StepId, profile: Partial<UserProfile>) {
    try {
        localStorage.setItem(draftStorageKey(userId), JSON.stringify({ step, profile }));
    } catch { /* silently fail */ }
}
function clearDraft(userId: string | undefined) {
    try { localStorage.removeItem(draftStorageKey(userId)); } catch { /* noop */ }
}

interface ChatIntakeProps {
    onComplete?: (p: UserProfile) => void;
    onLogout?: () => void;
    userId?: string;
}

export function ChatIntake({ onComplete, onLogout, userId }: ChatIntakeProps = {}) {
    const draft = loadDraft(userId);
    const isResumingRef = useRef(!!draft);

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [currentStep, setCurrentStep] = useState<StepId>(draft?.step ?? 'intro');
    const [profile, setProfile] = useState<Partial<UserProfile>>(draft?.profile ?? DEFAULT_PROFILE);
    const [inputVal, setInputVal] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [disabled, setDisabled] = useState(false); // disable chips after selection
    const [done, setDone] = useState(false);
    const [showPreview, setShowPreview] = useState(false); // mobile toggle
    const chatRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = useCallback(() => {
        const el = chatRef.current;
        if (el) el.scrollTop = el.scrollHeight;
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [messages, isTyping, scrollToBottom]);

    // Auto-save draft whenever step or profile changes
    useEffect(() => {
        if (!done && currentStep !== 'intro') {
            saveDraft(userId, currentStep, profile);
        }
    }, [currentStep, profile, done, userId]);

    // Push first AI message on mount (or resume message if restoring a draft)
    useEffect(() => {
        if (isResumingRef.current) {
            isResumingRef.current = false;
            const step = STEPS[currentStep];
            const stepNum = STEP_PROGRESS[currentStep] ?? 1;
            setIsTyping(true);
            const t = setTimeout(() => {
                setIsTyping(false);
                setMessages([{
                    id: uid(),
                    role: 'ai',
                    text: `👋 **Welcome back!** Picking up where you left off at question ${stepNum}/${TOTAL_STEPS}.\n\n${step.message(profile)}`,
                    quickReplies: step.quickReplies?.(profile),
                }]);
            }, 800);
            return () => clearTimeout(t);
        }
        const step = STEPS['intro'];
        setIsTyping(true);
        const t = setTimeout(() => {
            setIsTyping(false);
            setMessages([{
                id: uid(),
                role: 'ai',
                text: step.message({}),
                quickReplies: step.quickReplies?.({}),
            }]);
        }, 800);
        return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const pushAI = useCallback((text: string, quickReplies?: string[]) => {
        setMessages(prev => [...prev, { id: uid(), role: 'ai', text, quickReplies }]);
    }, []);

    const handleSend = useCallback((text: string) => {
        const trimmed = text.trim();
        if (!trimmed || disabled) return;

        setDisabled(true);
        setInputVal('');

        // Push user message
        setMessages(prev => [...prev, { id: uid(), role: 'user', text: trimmed }]);

        // Parse + advance
        const step = STEPS[currentStep];
        const parsed = step.parse(trimmed, profile);
        const newProfile = { ...profile, ...parsed };
        setProfile(newProfile);

        const nextId = step.next(trimmed, newProfile);
        setCurrentStep(nextId);

        if (nextId === 'done') {
            // Final message
            setIsTyping(true);
            setTimeout(() => {
                setIsTyping(false);
                setDone(true);
                clearDraft(userId);
                pushAI(`✨ **Your financial profile is ready!**\n\nHere's a summary of what I learned about you. Your personalised projection is being built — scroll down to explore your future net worth, savings trajectory, and recommended action plan.`);
                // Call onComplete after a short delay to let user read the message
                if (onComplete) {
                    setTimeout(() => onComplete(newProfile as UserProfile), 2500);
                }
            }, 1000);
            return;
        }

        // ── Special: after career_field, fetch live data before salary confirm step ──
        if (currentStep === 'career_field' && nextId === 'career_salary_confirm') {
            const career = String(parsed.career ?? newProfile.career ?? '');
            const city = newProfile.futureCity || newProfile.currentCity || '';

            // Show inline loading bubble
            setIsTyping(true);
            pushAI('🔍 *Pulling live BLS salary data and local housing info for your area…*');

            fetchLookup(career, city).then(async (lookup) => {
                const salaryMsg = salaryWithCOL(newProfile, lookup);
                const nextStep = STEPS[nextId];

                // Enhance with Gemini
                const aiResponse = await generateAIResponse(
                    nextId, trimmed, salaryMsg, newProfile, messages,
                );

                setIsTyping(false);
                setDisabled(false);
                pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
                setTimeout(() => textareaRef.current?.focus(), 50);
            });
            return;
        }

        // ── General step: use Gemini to enhance the template message ──
        const nextStep = STEPS[nextId];
        const templateMsg = nextStep.message(newProfile);
        setIsTyping(true);

        generateAIResponse(nextId, trimmed, templateMsg, newProfile, messages).then(aiResponse => {
            setIsTyping(false);
            setDisabled(false);
            pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
            setTimeout(() => textareaRef.current?.focus(), 50);
        });
        // realLookup not needed in deps — it's only read in the special branch above after being set
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentStep, disabled, profile, pushAI]);

    const progress = done ? 100 : Math.round(((STEP_PROGRESS[currentStep] ?? 0) / TOTAL_STEPS) * 100);

    // Phase indicator — friendlier than a raw percentage
    const stepNum = STEP_PROGRESS[currentStep] ?? 0;
    const phaseInfo = done
        ? { phase: 4, label: 'Complete ✓', total: 4 }
        : stepNum <= 6  ? { phase: 1, label: 'The Basics', total: 4 }
        : stepNum <= 19 ? { phase: 2, label: 'Career & Income', total: 4 }
        : stepNum <= 26 ? { phase: 3, label: 'Lifestyle', total: 4 }
        :                  { phase: 4, label: 'Your Finances', total: 4 };

    const isLastStep = currentStep === 'done' || done;

    // Hide the text input for pure multiple-choice steps (have quickReplies but no placeholder)
    const isChoicesOnly = !done && !isLastStep &&
        !!(STEPS[currentStep]?.quickReplies) &&
        !(STEPS[currentStep]?.placeholder);

    return (
        <>
            {/* Blobs */}
            <div className="app-bg">
                <div className="blob blob-teal" />
                <div className="blob blob-purple" />
                <div className="blob blob-mid" />
            </div>

            <div className="app-shell">
                {/* Top bar */}
                <header className="topbar">
                    <div className="topbar-brand">
                        <div className="topbar-logo">
                            <img src="/logo.png" alt="Wealthwise AI" />
                        </div>
                        <span className="topbar-name">Wealth<span>wise</span> AI</span>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <button
                            className="topbar-badge preview-toggle-btn"
                            onClick={() => setShowPreview(v => !v)}
                        >
                            {showPreview ? '💬 Chat' : '📊 Preview'}
                        </button>
                        <div className="topbar-badge">V5 Beta</div>
                        {onLogout && (
                            <button
                                className="topbar-badge dash-back-btn"
                                onClick={onLogout}
                                style={{ opacity: 0.75 }}
                                title="Sign out"
                            >
                                🚪 Sign Out
                            </button>
                        )}
                    </div>
                </header>

                {/* ── Split layout: Chat + Live Preview ── */}
                <div className="intake-split-layout">
                    {/* Left: Chat window */}
                    <div className={`chat-window intake-chat-col${showPreview ? ' mobile-hidden' : ''}`}>
                        {/* Header */}
                        <div className="chat-header">
                            <div className="chat-avatar">🤖</div>
                            <div className="chat-header-info">
                                <h3>Wealthwise AI</h3>
                                <span>{done ? 'Profile complete!' : 'Online — Building your financial roadmap'}</span>
                            </div>
                            <div className="chat-header-progress">
                                <span className="progress-label">Phase {phaseInfo.phase} of 4 · {phaseInfo.label}</span>
                                <div className="progress-bar-track">
                                    <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
                                </div>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="chat-messages" ref={chatRef}>
                            {messages.map((msg, i) => {
                                // Only show quick-reply chips on the very last AI message while intake is active
                                const showChips = msg.role === 'ai' && !done && i === messages.length - 1;
                                return (
                                    <div key={msg.id}>
                                        <MessageBubble
                                            message={showChips ? msg : { ...msg, quickReplies: undefined }}
                                            onQuickReply={handleSend}
                                            chipsDisabled={disabled}
                                        />
                                        {/* Summary card after final done message */}
                                        {msg.role === 'ai' && done && i === messages.length - 1 && (
                                            <div className="summary-card">
                                                <h4>📋 Your Profile Summary</h4>
                                                {buildSummary(profile).map(row => (
                                                    <div key={row.label} className="summary-row">
                                                        <span className="summary-label">{row.label}</span>
                                                        <span className="summary-value">{row.value}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {isTyping && <TypingIndicator />}
                        </div>

                        {/* Input */}
                        {!isLastStep && !isChoicesOnly && (
                            <div className="chat-input-area">
                                <textarea
                                    ref={textareaRef}
                                    className="chat-textarea"
                                    rows={1}
                                    value={inputVal}
                                    aria-label="Chat response input"
                                    placeholder={STEPS[currentStep]?.placeholder ?? 'Type your answer…'}
                                    onChange={e => {
                                        setInputVal(e.target.value);
                                        // auto-resize
                                        e.target.style.height = 'auto';
                                        e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                                    }}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' && !e.shiftKey) {
                                            e.preventDefault();
                                            handleSend(inputVal);
                                        }
                                    }}
                                />
                                <button
                                    className="send-btn"
                                    type="button"
                                    aria-label="Send message"
                                    disabled={!inputVal.trim() || disabled}
                                    onClick={() => handleSend(inputVal)}
                                >
                                    ➤
                                </button>
                            </div>
                        )}
                        {/* Go Back / Start Over link */}
                        {!isLastStep && (
                            <div className="chat-go-back-row">
                                <button
                                    className="chat-go-back-btn"
                                    type="button"
                                    onClick={() => {
                                        clearDraft(userId);
                                        setMessages([]);
                                        setCurrentStep('intro');
                                        setProfile(DEFAULT_PROFILE);
                                        setInputVal('');
                                        setDisabled(false);
                                        setDone(false);
                                        // Re-trigger intro message
                                        const step = STEPS['intro'];
                                        setIsTyping(true);
                                        setTimeout(() => {
                                            setIsTyping(false);
                                            setMessages([{ id: uid(), role: 'ai', text: step.message({}), quickReplies: step.quickReplies?.({}) }]);
                                        }, 600);
                                    }}
                                >
                                    ↩ Start Over
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Right: Live Preview Panel */}
                    <div className={`intake-preview-col${showPreview ? ' mobile-visible' : ''}`}>
                        <LivePreviewPanel profile={profile} currentStep={currentStep} />
                    </div>
                </div>
            </div>
        </>
    );
}
