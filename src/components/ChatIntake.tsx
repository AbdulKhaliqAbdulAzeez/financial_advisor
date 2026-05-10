// ============================================================
//  ChatIntake.tsx — Resonant Stark intake experience
//  Single-column fullscreen chat with inline visual snapshots.
//  Visual cards are injected at milestone steps so users see
//  their numbers update in real time, right inside the chat.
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
import { InlineChatCard, type InlineCardType } from './intake/InlineChatCard';
import { useRouter } from 'next/navigation';
import { useProfile } from '../contexts/ProfileContext';
import './ChatIntake.css';

/* ── Inline SVG icons ── */
function LogoMark({ size = 28 }: { size?: number }) {
    return (
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 28 28" fill="none">
            <rect width="28" height="28" rx="7" fill="#00DDB3" fillOpacity="0.12" />
            <path d="M8 18L11 12L15 15L20 8" stroke="#00DDB3" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="20" cy="8" r="2" fill="#00DDB3" />
        </svg>
    );
}

function SendIcon() {
    return (
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 9l14-7-7 14V9L2 9z" />
        </svg>
    );
}

function BotIcon({ size = 16 }: { size?: number }) {
    return (
        <svg aria-hidden="true" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="#00DDB3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="5" width="12" height="8" rx="2" />
            <circle cx="5.5" cy="9" r="1" fill="#00DDB3" />
            <circle cx="10.5" cy="9" r="1" fill="#00DDB3" />
            <path d="M8 2v3" />
            <path d="M6 2h4" />
        </svg>
    );
}

const TOTAL_STEPS = STEP_ORDER.length;

const STEP_PROGRESS: Partial<Record<StepId, number>> = {
    age_retirement: 1,
    location_current: 2,
    location_move_intent: 3,
    location_destination: 4,
    relationship_status: 5,
    relationship_partner_income: 6,
    family_planning: 7,
    family_dependents_count: 8,
    family_support: 9,
    career_field: 10,
    career_salary_confirm: 11,
    career_salary_custom: 12,
    salary_growth: 13,
    career_layoff_risk: 14,
    career_unemployment_buffer: 15,
    side_income: 16,
    employer_401k: 17,
    health_insurance: 18,
    lifestyle_housing: 19,
    housing_monthly_amount: 20,
    lifestyle_transport: 21,
    transport_vehicle_payment: 22,
    transport_running_costs: 23,
    lifestyle_food: 24,
    hobbies: 25,
    spending_subscription_amount: 26,
    spending_irregular_costs: 27,
    lifestyle_debt: 28,
    debt_breakdown: 29,
    debt_account_details: 30,
    investments_savings: 31,
    existing_accounts: 32,
    investments_risk: 33,
    short_term_goals: 34,
};

/* ── Milestone visual triggers ──
   After completing a step, if it's in this map, an inline
   visual card is appended to the chat (right after the AI reply). */
const INLINE_VISUAL_STEPS: Partial<Record<StepId, InlineCardType>> = {
    location_current:         'profile_snapshot',
    location_move_intent:     'profile_snapshot',
    career_salary_confirm:    'income_overview',
    career_salary_custom:     'income_overview',
    spending_irregular_costs: 'budget_overview',
    lifestyle_debt:           'debt_payoff',
    investments_risk:         'net_worth_projection',
    short_term_goals:         'goal_snapshot',
};

/* ── Message type extended to support inline visual cards ── */
interface VisualCardMessage {
    id: string;
    role: 'visual';
    cardType: InlineCardType;
    profile: Partial<UserProfile>;
}

type IntakeMessage = ChatMessage | VisualCardMessage;

function isVisualCard(m: IntakeMessage): m is VisualCardMessage {
    return (m as VisualCardMessage).role === 'visual';
}

function uid() {
    return Math.random().toString(36).slice(2, 9);
}

function buildSummary(profile: Partial<UserProfile>) {
    const loc = profile.moveIntent ? profile.futureCity || 'New city' : profile.currentCity || '—';
    const riskLabel = { conservative: 'Conservative', moderate: 'Moderate', aggressive: 'Aggressive' }[profile.riskProfile ?? 'moderate'];
    const partnerLabel = profile.hasPartner ? 'With partner' : 'Solo';
    const kidsLabel = { none: 'No kids planned', '5plus': 'Maybe in 5+ years', '2to3': 'Within 2–3 years', already: 'Already has kids' }[profile.kidsTimeline ?? 'none'];
    const goalLabel = { travel: 'Travel', wedding: 'Wedding', house_down: 'Down payment', car: 'New car', none: 'None' }[profile.shortTermGoal ?? 'none'];
    return [
        { label: 'Age / Retirement', value: `${profile.age} → ${profile.retirementAge}` },
        { label: 'Future Location', value: loc },
        { label: 'Household', value: partnerLabel },
        { label: 'Kids', value: kidsLabel },
        { label: 'Career', value: profile.career || '—' },
        { label: 'Salary', value: formatDollar(profile.salary ?? 0) + '/yr' },
        { label: 'Starting Savings', value: formatDollar(profile.savings ?? 0) },
        { label: 'Debt', value: (profile.debtAmount ?? 0) > 0 ? formatDollar(profile.debtAmount!) : 'Debt-free' },
        { label: 'Risk Profile', value: riskLabel },
        { label: 'Short-Term Goal', value: goalLabel },
    ];
}

// ── Draft auto-save ──
function draftStorageKey(userId: string | undefined) {
    return `wealthwise_draft_v1_${userId ?? 'guest'}`;
}
interface IntakeDraft { step: StepId; profile: Partial<UserProfile>; }
function loadDraft(userId: string | undefined): IntakeDraft | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(draftStorageKey(userId));
        return raw ? (JSON.parse(raw) as IntakeDraft) : null;
    } catch { return null; }
}
function saveDraft(userId: string | undefined, step: StepId, profile: Partial<UserProfile>) {
    if (typeof window === 'undefined') return;
    try { localStorage.setItem(draftStorageKey(userId), JSON.stringify({ step, profile })); } catch { /* noop */ }
}
function clearDraft(userId: string | undefined) {
    if (typeof window === 'undefined') return;
    try { localStorage.removeItem(draftStorageKey(userId)); } catch { /* noop */ }
}

export function ChatIntake() {
    const { setProfile: completeProfile } = useProfile();
    const router = useRouter();
    const userId = 'guest';
    const draft = loadDraft(userId);
    const isResumingRef = useRef(!!draft);

    const [messages, setMessages] = useState<IntakeMessage[]>([]);
    const [currentStep, setCurrentStep] = useState<StepId>(draft?.step ?? 'intro');
    const [profile, setProfile] = useState<Partial<UserProfile>>(draft?.profile ?? DEFAULT_PROFILE);
    const [inputVal, setInputVal] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [disabled, setDisabled] = useState(false);
    const [done, setDone] = useState(false);
    const bottomRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = useCallback(() => {
        requestAnimationFrame(() => {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
        });
    }, []);

    useEffect(() => { scrollToBottom(); }, [messages, isTyping, scrollToBottom]);

    useEffect(() => {
        if (!done && currentStep !== 'intro') saveDraft(userId, currentStep, profile);
    }, [currentStep, profile, done, userId]);

    // Push first AI message on mount
    useEffect(() => {
        if (isResumingRef.current) {
            isResumingRef.current = false;
            const step = STEPS[currentStep];
            const stepNum = STEP_PROGRESS[currentStep] ?? 1;
            setIsTyping(true);
            const t = setTimeout(() => {
                setIsTyping(false);
                setMessages([{
                    id: uid(), role: 'ai',
                    text: `Welcome back! Picking up where you left off at question ${stepNum}/${TOTAL_STEPS}.\n\n${step.message(profile)}`,
                    quickReplies: step.quickReplies?.(profile),
                }]);
            }, 800);
            return () => clearTimeout(t);
        }
        const step = STEPS['intro'];
        setIsTyping(true);
        const t = setTimeout(() => {
            setIsTyping(false);
            setMessages([{ id: uid(), role: 'ai', text: step.message({}), quickReplies: step.quickReplies?.({}) }]);
        }, 800);
        return () => clearTimeout(t);
     
    }, []);

    const pushAI = useCallback((text: string, quickReplies?: string[]) => {
        setMessages(prev => [...prev, { id: uid(), role: 'ai', text, quickReplies }]);
    }, []);

    const pushVisualCard = useCallback((cardType: InlineCardType, currentProfile: Partial<UserProfile>) => {
        setMessages(prev => [...prev, {
            id: uid(),
            role: 'visual' as const,
            cardType,
            profile: { ...currentProfile },
        }]);
    }, []);

    const handleSend = useCallback((text: string) => {
        const trimmed = text.trim();
        if (!trimmed || disabled) return;

        setDisabled(true);
        setInputVal('');

        const userMessage: ChatMessage = { id: uid(), role: 'user', text: trimmed };
        const historyForAI = [...messages.filter(m => !isVisualCard(m)) as ChatMessage[], userMessage];

        setMessages(prev => [...prev, userMessage]);

        const step = STEPS[currentStep];
        const parsed = step.parse(trimmed, profile);
        const newProfile = { ...profile, ...parsed };
        setProfile(newProfile);

        const nextId = step.next(trimmed, newProfile);
        setCurrentStep(nextId);

        // Check if this step triggers an inline visual
        const pendingCard = INLINE_VISUAL_STEPS[currentStep];

        if (nextId === 'done') {
            setIsTyping(true);
            setTimeout(() => {
                setIsTyping(false);
                setDone(true);
                clearDraft(userId);
                pushAI(`Your financial profile is ready.\n\nHere's a summary of what I learned. Your personalised plan is being built — just a moment.`);
                setTimeout(() => {
                    completeProfile(newProfile as UserProfile);
                    router.push('/chat');
                }, 2500);
            }, 1000);
            return;
        }

        // Special: after career_field, fetch live BLS data
        if (currentStep === 'career_field' && nextId === 'career_salary_confirm') {
            const career = String(parsed.career ?? newProfile.career ?? '');
            const city = newProfile.futureCity || newProfile.currentCity || '';
            setIsTyping(true);
            pushAI('Pulling live salary data and local cost-of-living info for your area…');
            fetchLookup(career, city).then(async (lookup) => {
                const salaryMsg = salaryWithCOL(newProfile, lookup);
                const nextStep = STEPS[nextId];
                const aiResponse = await generateAIResponse(nextId, trimmed, salaryMsg, newProfile, historyForAI);
                setIsTyping(false);
                setDisabled(false);
                pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
                setTimeout(() => textareaRef.current?.focus(), 50);
            }).catch(() => {
                setIsTyping(false);
                setDisabled(false);
                pushAI('Something went wrong fetching your data. Let\'s continue — you can always update later.');
                const fallbackStep = STEPS[nextId];
                pushAI(fallbackStep.message(newProfile), fallbackStep.quickReplies?.(newProfile));
            });
            return;
        }

        // General step: Gemini enhances the template message
        const nextStep = STEPS[nextId];
        const templateMsg = nextStep.message(newProfile);
        setIsTyping(true);

        generateAIResponse(nextId, trimmed, templateMsg, newProfile, historyForAI).then(aiResponse => {
            setIsTyping(false);

            // Decide whether a visual card should be shown for this completed step
            const shouldShowCard = pendingCard && (
                (pendingCard === 'debt_payoff' && (newProfile.debtAmount ?? 0) > 0) ||
                (pendingCard === 'profile_snapshot' && (newProfile.age !== undefined || newProfile.currentCity)) ||
                (pendingCard === 'income_overview' && (newProfile.salary ?? 0) > 0) ||
                (pendingCard === 'budget_overview' && (newProfile.derivedMonthlyExpenses ?? 0) > 0) ||
                (pendingCard === 'net_worth_projection' && (newProfile.salary ?? 0) > 0) ||
                (pendingCard === 'goal_snapshot' && newProfile.shortTermGoal && newProfile.shortTermGoal !== 'none')
            );

            if (shouldShowCard && pendingCard) {
                // Visual first → then the next question + chips after a short pause
                // so the chips never shift when the card appears below them.
                pushVisualCard(pendingCard, newProfile);
                setTimeout(() => {
                    setDisabled(false);
                    pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
                    setTimeout(() => textareaRef.current?.focus(), 50);
                }, 420);
            } else {
                setDisabled(false);
                pushAI(aiResponse.message, nextStep.quickReplies?.(newProfile));
                setTimeout(() => textareaRef.current?.focus(), 50);
            }
        }).catch(() => {
            setIsTyping(false);
            setDisabled(false);
            pushAI(templateMsg, nextStep.quickReplies?.(newProfile));
        });
    }, [completeProfile, currentStep, disabled, messages, profile, pushAI, pushVisualCard, router, userId]);

    const progress = done ? 100 : Math.round(((STEP_PROGRESS[currentStep] ?? 0) / TOTAL_STEPS) * 100);

    const stepNum = STEP_PROGRESS[currentStep] ?? 0;
    const phaseInfo = done
        ? { phase: 4, label: 'Complete', total: 4 }
        : stepNum <= 9  ? { phase: 1, label: 'The Basics', total: 4 }
        : stepNum <= 18 ? { phase: 2, label: 'Career & Income', total: 4 }
        : stepNum <= 27 ? { phase: 3, label: 'Lifestyle', total: 4 }
        :                  { phase: 4, label: 'Your Finances', total: 4 };

    const isLastStep = currentStep === 'done' || done;
    const isChoicesOnly = !done && !isLastStep &&
        !!(STEPS[currentStep]?.quickReplies) &&
        !(STEPS[currentStep]?.placeholder);

    return (
        <div className="intake-shell">
            {/* Background image */}
            <div className="intake-shell__bg" aria-hidden="true" />
            <div className="intake-shell__bg-overlay" aria-hidden="true" />

            {/* Top bar */}
            <header className="intake-topbar">
                <div className="intake-topbar__brand">
                    <div className="intake-topbar__logo"><LogoMark size={28} /></div>
                    <span className="intake-topbar__name">Wealth<span>wise</span> AI</span>
                </div>
            </header>

            {/* Single-column chat */}
            <div className="intake-layout intake-layout--single">
                <div className="intake-chat">
                    {/* Chat header */}
                    <div className="intake-chat__header">
                        <div className="intake-chat__avatar"><BotIcon size={18} /></div>
                        <div className="intake-chat__header-info">
                            <h3>Wealthwise AI</h3>
                            <span>{done ? 'Profile complete' : 'Building your financial roadmap'}</span>
                        </div>
                        <div className="intake-chat__progress">
                            <span className="intake-chat__progress-label">
                                Phase {phaseInfo.phase} of 4 · {phaseInfo.label}
                            </span>
                            <div className="intake-chat__progress-track">
                                <div className="intake-chat__progress-fill" style={{ width: `${progress}%` }} />
                            </div>
                        </div>
                    </div>

                    {/* Messages */}
                    <div className="intake-chat__messages">
                        {messages.map((msg, i) => {
                            if (isVisualCard(msg)) {
                                return (
                                    <InlineChatCard
                                        key={msg.id}
                                        type={msg.cardType}
                                        profile={msg.profile}
                                    />
                                );
                            }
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
        </div>
    );
}
