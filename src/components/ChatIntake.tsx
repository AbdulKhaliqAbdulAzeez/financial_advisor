// ============================================================
//  ChatIntake.tsx — Resonant Stark intake experience
//  Split-panel layout: chat (left) + live preview (right)
//  Matches the V2 dashboard aesthetic. Zero emojis.
// ============================================================
'use client';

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
import { useRouter } from 'next/navigation';
import { useProfile } from '../contexts/ProfileContext';
import { useAuth } from '../contexts/AuthContext';
import './ChatIntake.css';

/* ── Inline SVG icons ── */
function LogoMark({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none">
            <rect width="28" height="28" rx="7" fill="#00DDB3" fillOpacity="0.12" />
            <path d="M8 18L11 12L15 15L20 8" stroke="#00DDB3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="20" cy="8" r="2" fill="#00DDB3" />
        </svg>
    );
}

function SendIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 9l14-7-7 14V9L2 9z" />
        </svg>
    );
}

function BotIcon({ size = 16 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#00DDB3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="12" height="8" rx="2" />
            <circle cx="5.5" cy="9" r="1" fill="#00DDB3" />
            <circle cx="10.5" cy="9" r="1" fill="#00DDB3" />
            <path d="M8 2v3" />
            <path d="M6 2h4" />
        </svg>
    );
}

// Total steps — derived from STEP_ORDER so it never goes stale when steps are added/removed
const TOTAL_STEPS = STEP_ORDER.length;

// Map step IDs to progress indices (35 real questions after trimming)
const STEP_PROGRESS: Partial<Record<StepId, number>> = {
    // Personal Info
    age_retirement: 1,
    location_current: 2,
    location_move_intent: 3,
    location_destination: 4,
    relationship_status: 5,
    relationship_partner_income: 6,
    family_planning: 7,
    family_dependents_count: 8,
    family_support: 9,
    // Career & Income
    career_field: 10,
    career_salary_confirm: 11,
    career_salary_custom: 12,
    salary_growth: 13,
    career_layoff_risk: 14,
    career_unemployment_buffer: 15,
    side_income: 16,
    employer_401k: 17,
    health_insurance: 18,
    // Lifestyle & Expenses
    lifestyle_housing: 19,
    housing_monthly_amount: 20,
    lifestyle_transport: 21,
    transport_vehicle_payment: 22,
    transport_running_costs: 23,
    lifestyle_food: 24,
    hobbies: 25,
    spending_subscription_amount: 26,
    spending_irregular_costs: 27,
    // Debt & Savings
    lifestyle_debt: 28,
    debt_breakdown: 29,
    debt_account_details: 30,
    investments_savings: 31,
    existing_accounts: 32,
    investments_risk: 33,
    // Goals & Wrap-up
    short_term_goals: 34,
    safety_net: 35,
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
    const relationshipLabel = {
        single: 'Single',
        dating_separate: 'Dating (separate finances)',
        engaged: 'Engaged',
        married: 'Married',
        domestic_partner: 'Domestic partner',
        coparent: 'Co-parenting',
    }[profile.relationshipStatus ?? 'single'];
    const kidsLabel = { none: 'No kids planned', '5plus': 'Maybe in 5+ years', '2to3': 'Within 2–3 years', already: 'Already has kids' }[profile.kidsTimeline ?? 'none'];
    const insuranceLabel = { employer: 'Employer plan 🏥', parents: "Parents' plan 👨‍👩‍👦", marketplace: 'Marketplace 🛒', none: 'Uninsured 😬' }[profile.healthInsurance ?? 'employer'];
    const growthLabel = { fast: 'Fast growth 🚀', steady: 'Steady raises 📈', flat: 'Mostly flat 📊' }[profile.salaryGrowthRate ?? 'steady'];
    const accountLabel = { none: 'None yet', '401k': '401(k) started 🏦', ira: 'IRA / Roth IRA', brokerage: 'Brokerage 📈', crypto: 'Crypto 🪙' }[profile.existingAccounts ?? 'none'];
    const goalLabel = { travel: 'Travel ✈️', wedding: 'Wedding 💍', house_down: 'Down payment 🏠', car: 'New car 🚗', none: 'Nothing specific' }[profile.shortTermGoal ?? 'none'];
    return [
        { label: 'Age / Retirement', value: `${profile.age} → ${profile.retirementAge}` },
        { label: 'Future Location', value: loc },
        { label: 'Relationship', value: partnerLabel },
        { label: 'Household Status', value: relationshipLabel },
        { label: 'Finance Merge', value: (profile.financeMergeLevel ?? 'separate').replace('_', ' ') },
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
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(draftStorageKey(userId));
        return raw ? (JSON.parse(raw) as IntakeDraft) : null;
    } catch { return null; }
}
function saveDraft(userId: string | undefined, step: StepId, profile: Partial<UserProfile>) {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(draftStorageKey(userId), JSON.stringify({ step, profile }));
    } catch { /* silently fail */ }
}
function clearDraft(userId: string | undefined) {
    if (typeof window === 'undefined') return;
    try { localStorage.removeItem(draftStorageKey(userId)); } catch { /* noop */ }
}

// Props removed — ChatIntake now consumes ProfileContext + AuthContext directly

export function ChatIntake() {
    const { setProfile: completeProfile } = useProfile();
    const { user, logout } = useAuth();
    const router = useRouter();
    const userId = user?.id ?? 'guest';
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
    const bottomRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = useCallback(() => {
        // Wait one frame so the DOM has rendered the new message
        requestAnimationFrame(() => {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        });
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

        const userMessage: ChatMessage = { id: uid(), role: 'user', text: trimmed };
        const historyForAI = [...messages, userMessage];

        // Push user message
        setMessages(historyForAI);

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
                // Navigate to dashboard after a short delay
                setTimeout(() => {
                    completeProfile(newProfile as UserProfile);
                    router.push('/dashboard');
                }, 2500);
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
                    nextId, trimmed, salaryMsg, newProfile, historyForAI,
                );

                setIsTyping(false);
                setDisabled(false);
                pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
                setTimeout(() => textareaRef.current?.focus(), 50);
            }).catch(() => {
                setIsTyping(false);
                setDisabled(false);
                pushAI('⚠️ Something went wrong fetching your data. Let\'s continue — you can always update later.');
                const fallbackStep = STEPS[nextId];
                pushAI(fallbackStep.message(newProfile), fallbackStep.quickReplies?.(newProfile));
            });
            return;
        }

        // ── General step: use Gemini to enhance the template message ──
        const nextStep = STEPS[nextId];
        const templateMsg = nextStep.message(newProfile);
        setIsTyping(true);

        generateAIResponse(nextId, trimmed, templateMsg, newProfile, historyForAI).then(aiResponse => {
            setIsTyping(false);
            setDisabled(false);
            pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
            setTimeout(() => textareaRef.current?.focus(), 50);
        }).catch(() => {
            setIsTyping(false);
            setDisabled(false);
            pushAI(templateMsg, nextStep.quickReplies?.(newProfile));
        });
    }, [completeProfile, currentStep, disabled, messages, profile, pushAI, router, userId]);

    const progress = done ? 100 : Math.round(((STEP_PROGRESS[currentStep] ?? 0) / TOTAL_STEPS) * 100);

    // Phase indicator — friendlier than a raw percentage
    const stepNum = STEP_PROGRESS[currentStep] ?? 0;
    const phaseInfo = done
        ? { phase: 4, label: 'Complete ✓', total: 4 }
        : stepNum <= 9  ? { phase: 1, label: 'The Basics', total: 4 }
        : stepNum <= 18 ? { phase: 2, label: 'Career & Income', total: 4 }
        : stepNum <= 27 ? { phase: 3, label: 'Lifestyle', total: 4 }
        :                  { phase: 4, label: 'Your Finances', total: 4 };

    const isLastStep = currentStep === 'done' || done;

    // Hide the text input for pure multiple-choice steps (have quickReplies but no placeholder)
    const isChoicesOnly = !done && !isLastStep &&
        !!(STEPS[currentStep]?.quickReplies) &&
        !(STEPS[currentStep]?.placeholder);

    return (
        <div className="intake-shell">
            {/* ── Ambient mesh ── */}
            <div className="intake-shell__ambient" aria-hidden="true">
                <div className="intake-shell__blob intake-shell__blob--teal" />
                <div className="intake-shell__blob intake-shell__blob--purple" />
            </div>

            {/* ── Top bar ── */}
            <header className="intake-topbar">
                <div className="intake-topbar__brand">
                    <div className="intake-topbar__logo">
                        <LogoMark size={28} />
                    </div>
                    <span className="intake-topbar__name">Wealth<span>wise</span> AI</span>
                </div>
                <div className="intake-topbar__actions">
                    <button
                        className="intake-topbar__btn intake-topbar__preview-toggle"
                        onClick={() => setShowPreview(v => !v)}
                    >
                        {showPreview ? 'Chat' : 'Preview'}
                    </button>
                    <span className="intake-topbar__badge">V2</span>
                    <button
                        className="intake-topbar__btn"
                        onClick={logout}
                        title="Sign out"
                    >
                        Sign Out
                    </button>
                </div>
            </header>

            {/* ── Split layout ── */}
            <div className="intake-layout">
                {/* Left: Chat */}
                <div className={`intake-layout__chat${showPreview ? ' intake-layout__chat--hidden' : ''}`}>
                    <div className="intake-chat">
                        {/* Header */}
                        <div className="intake-chat__header">
                            <div className="intake-chat__avatar">
                                <BotIcon size={18} />
                            </div>
                            <div className="intake-chat__header-info">
                                <h3>Wealthwise AI</h3>
                                <span>{done ? 'Profile complete' : 'Online — Building your financial roadmap'}</span>
                            </div>
                            <div className="intake-chat__progress">
                                <span className="intake-chat__progress-label">Phase {phaseInfo.phase} of 4 · {phaseInfo.label}</span>
                                <div className="intake-chat__progress-track">
                                    <div className="intake-chat__progress-fill" style={{ width: `${progress}%` }} />
                                </div>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="intake-chat__messages" ref={chatRef}>
                            {messages.map((msg, i) => {
                                const showChips = msg.role === 'ai' && !done && i === messages.length - 1;
                                return (
                                    <div key={msg.id}>
                                        <MessageBubble
                                            message={showChips ? msg : { ...msg, quickReplies: undefined }}
                                            onQuickReply={handleSend}
                                            chipsDisabled={disabled}
                                        />
                                        {msg.role === 'ai' && done && i === messages.length - 1 && (
                                            <div className="intake-summary">
                                                <div className="intake-summary__title">Profile Summary</div>
                                                {buildSummary(profile).map(row => (
                                                    <div key={row.label} className="intake-summary__row">
                                                        <span className="intake-summary__label">{row.label}</span>
                                                        <span className="intake-summary__value">{row.value}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                            {isTyping && <TypingIndicator />}
                            <div ref={bottomRef} aria-hidden="true" style={{ height: 1, flexShrink: 0 }} />
                        </div>

                        {/* Input */}
                        {!isLastStep && !isChoicesOnly && (
                            <div className="intake-chat__input">
                                <textarea
                                    ref={textareaRef}
                                    className="intake-chat__textarea"
                                    rows={1}
                                    value={inputVal}
                                    aria-label="Chat response input"
                                    placeholder={STEPS[currentStep]?.placeholder ?? 'Type your answer…'}
                                    onChange={e => {
                                        setInputVal(e.target.value);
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
                                    className="intake-chat__send"
                                    type="button"
                                    aria-label="Send message"
                                    disabled={!inputVal.trim() || disabled}
                                    onClick={() => handleSend(inputVal)}
                                >
                                    <SendIcon />
                                </button>
                            </div>
                        )}

                        {!isLastStep && (
                            <div className="intake-chat__restart-row">
                                <button
                                    className="intake-chat__restart-btn"
                                    type="button"
                                    onClick={() => {
                                        clearDraft(userId);
                                        setMessages([]);
                                        setCurrentStep('intro');
                                        setProfile(DEFAULT_PROFILE);
                                        setInputVal('');
                                        setDisabled(false);
                                        setDone(false);
                                        const step = STEPS['intro'];
                                        setIsTyping(true);
                                        setTimeout(() => {
                                            setIsTyping(false);
                                            setMessages([{ id: uid(), role: 'ai', text: step.message({}), quickReplies: step.quickReplies?.({}) }]);
                                        }, 600);
                                    }}
                                >
                                    Start Over
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: Live Preview */}
                <div className={`intake-layout__preview${showPreview ? ' intake-layout__preview--visible' : ''}`}>
                    <LivePreviewPanel profile={profile} currentStep={currentStep} />
                </div>
            </div>
        </div>
    );
}
