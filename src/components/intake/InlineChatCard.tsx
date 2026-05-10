'use client';
// ============================================================
//  InlineChatCard.tsx — Inline visual cards injected into the
//  intake chat at milestone steps. Each card shows a relevant
//  financial snapshot based on the data collected so far.
// ============================================================

import { useMemo } from 'react';
import {
    ResponsiveContainer, AreaChart, Area,
    LineChart, Line,
    XAxis, YAxis, Tooltip,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { UserProfile } from '../../lib/types';
import { DEFAULT_PROFILE } from '../../lib/types';
import {
    projectNetWorthScenarios,
    calcCurrentCashFlow,
    calcDebtPayoff,
    calcIncomeGrowthData,
    getDebtInterestRate,
} from '../../lib/projections';
import { formatDollar } from '../../lib/parser';
import './InlineChatCard.css';

// ---- Design tokens ----
const COLORS = {
    teal: '#00DDB3',
    purple: '#8B7AFF',
    rose: '#FF6B8A',
    amber: '#FFBE5C',
    blue: '#5B9BFF',
    muted: '#505A6B',
};

// ---- Card type ----
export type InlineCardType =
    | 'profile_snapshot'
    | 'income_overview'
    | 'budget_overview'
    | 'debt_payoff'
    | 'net_worth_projection'
    | 'goal_snapshot';

interface InlineChatCardProps {
    type: InlineCardType;
    profile: Partial<UserProfile>;
}

// ---- Helpers ----
function toFull(p: Partial<UserProfile>): UserProfile {
    return { ...DEFAULT_PROFILE, ...p } as UserProfile;
}

function MiniTooltip(props: TooltipProps<number, string>) {
    const { active, payload, label } = props as {
        active?: boolean;
        payload?: Array<{ color?: string; name?: string; value?: number }>;
        label?: string | number;
    };
    if (!active || !payload?.length) return null;
    return (
        <div style={{ background: '#111820', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 8, padding: '6px 10px', fontSize: 11, color: '#F0F2F5' }}>
            <p style={{ margin: '0 0 2px', color: COLORS.muted, fontSize: 10 }}>{String(label ?? '')}</p>
            {payload.map((p, i) => (
                <p key={i} style={{ margin: '1px 0', color: String(p.color ?? '#fff') }}>
                    <strong>{formatDollar(Number(p.value ?? 0))}</strong>
                </p>
            ))}
        </div>
    );
}

// ---- Sub-cards ----

function ProfileSnapshot({ profile }: { profile: Partial<UserProfile> }) {
    const age = profile.age ?? '—';
    const retirementAge = profile.retirementAge ?? '—';
    const city = profile.currentCity ?? profile.futureCity ?? '—';
    const yearsLeft = typeof age === 'number' && typeof retirementAge === 'number'
        ? retirementAge - age : '—';

    return (
        <div className="icc-card">
            <div className="icc-card__label">Your Profile</div>
            <div className="icc-stat-row">
                <div className="icc-stat">
                    <span className="icc-stat__value">{age}</span>
                    <span className="icc-stat__label">Age</span>
                </div>
                <div className="icc-stat icc-stat--teal">
                    <span className="icc-stat__value">{retirementAge}</span>
                    <span className="icc-stat__label">Retire at</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{yearsLeft}</span>
                    <span className="icc-stat__label">Years to retire</span>
                </div>
            </div>
            <div className="icc-location">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                    <path d="M6 1a3.5 3.5 0 0 1 3.5 3.5C9.5 7 6 11 6 11S2.5 7 2.5 4.5A3.5 3.5 0 0 1 6 1Z" stroke={COLORS.teal} strokeWidth="1.2" />
                    <circle cx="6" cy="4.5" r="1" fill={COLORS.teal} />
                </svg>
                {city}
            </div>
        </div>
    );
}

function IncomeOverview({ profile }: { profile: Partial<UserProfile> }) {
    const full = toFull(profile);
    const cashFlow = calcCurrentCashFlow(full);
    const incomeData = calcIncomeGrowthData(full).slice(0, 8);
    const chartData = incomeData.map(d => ({ label: d.label, income: Math.round(d.baseSalary / 12) }));

    return (
        <div className="icc-card">
            <div className="icc-card__label">Income Overview</div>
            <div className="icc-stat-row">
                <div className="icc-stat icc-stat--teal">
                    <span className="icc-stat__value">{formatDollar(cashFlow.netMonthly)}</span>
                    <span className="icc-stat__label">Monthly take-home</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{Math.round(cashFlow.effectiveTaxRate * 100)}%</span>
                    <span className="icc-stat__label">Effective tax rate</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{formatDollar(cashFlow.grossMonthly)}</span>
                    <span className="icc-stat__label">Gross monthly</span>
                </div>
            </div>
            {chartData.length > 1 && (
                <div className="icc-chart">
                    <ResponsiveContainer width="100%" height={80}>
                        <AreaChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="icc-income-grad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.3} />
                                    <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="label" tick={{ fontSize: 9, fill: COLORS.muted }} axisLine={false} tickLine={false} />
                            <Tooltip content={<MiniTooltip />} />
                            <Area type="monotone" dataKey="income" stroke={COLORS.teal} strokeWidth={1.5} fill="url(#icc-income-grad)" dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}

function BudgetOverview({ profile }: { profile: Partial<UserProfile> }) {
    const full = toFull(profile);
    const cashFlow = calcCurrentCashFlow(full);
    const surplus = cashFlow.surplus;
    const savingsRate = Math.round(cashFlow.savingsRate * 100);

    const items = [
        { label: 'Rent / Housing', value: profile.derivedRent ?? 0, color: COLORS.purple },
        { label: 'Transport', value: profile.derivedTransportCost ?? 0, color: COLORS.blue },
        { label: 'Food', value: profile.derivedGroceryCost ?? 0, color: COLORS.amber },
        { label: 'Hobbies', value: profile.derivedHobbyBudget ?? 0, color: COLORS.teal },
        { label: 'Subscriptions', value: profile.derivedConvenienceCost ?? 0, color: COLORS.rose },
    ].filter(i => i.value > 0);

    const total = items.reduce((s, i) => s + i.value, 0);

    return (
        <div className="icc-card">
            <div className="icc-card__label">Monthly Budget</div>
            <div className="icc-stat-row">
                <div className="icc-stat">
                    <span className="icc-stat__value">{formatDollar(cashFlow.expenses)}</span>
                    <span className="icc-stat__label">Monthly expenses</span>
                </div>
                <div className={`icc-stat ${surplus >= 0 ? 'icc-stat--teal' : 'icc-stat--rose'}`}>
                    <span className="icc-stat__value">{formatDollar(Math.abs(surplus))}</span>
                    <span className="icc-stat__label">{surplus >= 0 ? 'Monthly surplus' : 'Monthly deficit'}</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{savingsRate}%</span>
                    <span className="icc-stat__label">Savings rate</span>
                </div>
            </div>
            {items.length > 0 && (
                <div className="icc-budget-bars">
                    {items.map(item => (
                        <div key={item.label} className="icc-budget-bar">
                            <span className="icc-budget-bar__label">{item.label}</span>
                            <div className="icc-budget-bar__track">
                                <div
                                    className="icc-budget-bar__fill"
                                    style={{ width: `${Math.round((item.value / Math.max(total, 1)) * 100)}%`, background: item.color }}
                                />
                            </div>
                            <span className="icc-budget-bar__value">{formatDollar(item.value)}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function DebtPayoff({ profile }: { profile: Partial<UserProfile> }) {
    const debtRate = getDebtInterestRate(profile.debtBreakdown ?? 'student');
    const monthlyRate = debtRate / 12;
    const principal = profile.debtAmount ?? 0;
    const monthlyPayment = Math.round((principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -120)));
    const payoff = calcDebtPayoff(principal, debtRate, monthlyPayment);
    const years = payoff ? Math.ceil(payoff.payoffMonth / 12) : 0;
    const totalInterest = payoff?.totalInterest ?? 0;

    const chartData = useMemo(() => {
        if (!payoff || payoff.neverPaidOff) return [];
        const monthlyRateVal = debtRate / 12;
        let remaining = principal;
        const points: { label: string; balance: number }[] = [];
        for (let m = 1; m <= payoff.payoffMonth && m <= 120; m += 6) {
            const interest = remaining * monthlyRateVal;
            const princPaid = Math.min(monthlyPayment - interest, remaining);
            remaining = Math.max(0, remaining - princPaid * 6);
            const yr = Math.ceil(m / 12);
            const q = Math.ceil((m % 12 || 12) / 3);
            points.push({ label: `Y${yr}Q${q}`, balance: Math.round(remaining) });
        }
        return points;
    }, [debtRate, monthlyPayment, payoff, principal]);

    return (
        <div className="icc-card">
            <div className="icc-card__label">Debt Payoff Projection</div>
            <div className="icc-stat-row">
                <div className="icc-stat icc-stat--rose">
                    <span className="icc-stat__value">{formatDollar(principal)}</span>
                    <span className="icc-stat__label">Current balance</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{years > 0 ? `${years} yr` : '—'}</span>
                    <span className="icc-stat__label">Payoff timeline</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{formatDollar(totalInterest)}</span>
                    <span className="icc-stat__label">Total interest</span>
                </div>
            </div>
            {chartData.length > 1 && (
                <div className="icc-chart">
                    <ResponsiveContainer width="100%" height={80}>
                        <LineChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                            <XAxis dataKey="label" tick={{ fontSize: 9, fill: COLORS.muted }} axisLine={false} tickLine={false} />
                            <Tooltip content={<MiniTooltip />} />
                            <Line type="monotone" dataKey="balance" stroke={COLORS.rose} strokeWidth={1.5} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}

function NetWorthProjection({ profile }: { profile: Partial<UserProfile> }) {
    const full = toFull(profile);
    const startAge = profile.age ?? 22;
    const retirementAge = profile.retirementAge ?? 65;
    const years = Math.max(1, retirementAge - startAge);
    const scenarios = projectNetWorthScenarios(full, Math.min(years, 40));
    const interval = years <= 15 ? 3 : years <= 30 ? 5 : 10;
    const chartData = scenarios
        .filter((_, i) => i % interval === 0 || i === scenarios.length - 1)
        .slice(0, 12)
        .map(s => ({
            label: `Age ${startAge + Math.floor(s.month / 12)}`,
            p90: Math.max(0, s.p90),
            p50: Math.max(0, s.p50),
            p10: Math.max(0, s.p10),
        }));

    const finalP50 = scenarios[scenarios.length - 1]?.p50 ?? 0;

    return (
        <div className="icc-card">
            <div className="icc-card__label">Projected Net Worth</div>
            <div className="icc-stat-row">
                <div className="icc-stat icc-stat--teal">
                    <span className="icc-stat__value">{formatDollar(finalP50)}</span>
                    <span className="icc-stat__label">At retirement (median)</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{retirementAge}</span>
                    <span className="icc-stat__label">Retirement age</span>
                </div>
            </div>
            {chartData.length > 1 && (
                <div className="icc-chart">
                    <ResponsiveContainer width="100%" height={90}>
                        <AreaChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="icc-nw-grad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.25} />
                                    <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis dataKey="label" tick={{ fontSize: 9, fill: COLORS.muted }} axisLine={false} tickLine={false} />
                            <YAxis tickFormatter={v => `$${Math.round(v / 1000)}K`} tick={{ fontSize: 9, fill: COLORS.muted }} axisLine={false} tickLine={false} width={40} />
                            <Tooltip content={<MiniTooltip />} />
                            <Area type="monotone" dataKey="p90" stroke={COLORS.teal} strokeWidth={1} fill="url(#icc-nw-grad)" strokeOpacity={0.4} dot={false} name="Optimistic" />
                            <Area type="monotone" dataKey="p50" stroke={COLORS.teal} strokeWidth={2} fill="none" dot={false} name="Median" />
                            <Area type="monotone" dataKey="p10" stroke={COLORS.purple} strokeWidth={1} fill="none" strokeOpacity={0.4} dot={false} name="Conservative" />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}
        </div>
    );
}

function GoalSnapshot({ profile }: { profile: Partial<UserProfile> }) {
    const full = toFull(profile);
    const cashFlow = calcCurrentCashFlow(full);
    const surplus = Math.max(0, cashFlow.surplus);
    const goalTargets: Record<string, number> = {
        travel: 3000,
        wedding: 20000,
        house_down: 60000,
        car: 8000,
    };
    const goal = profile.shortTermGoal;
    const target = goal && goal !== 'none' ? (goalTargets[goal] ?? 5000) : 0;
    const months = target > 0 && surplus > 0 ? Math.ceil(target / surplus) : 0;
    const goalLabel: Record<string, string> = {
        travel: 'Travel Fund',
        wedding: 'Wedding',
        house_down: 'Down Payment',
        car: 'New Vehicle',
        none: 'General Savings',
    };

    return (
        <div className="icc-card">
            <div className="icc-card__label">Short-Term Goal</div>
            <div className="icc-stat-row">
                <div className="icc-stat icc-stat--amber">
                    <span className="icc-stat__value">{formatDollar(target)}</span>
                    <span className="icc-stat__label">{goal ? goalLabel[goal] : 'Goal target'}</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{months > 0 ? `${months} mo` : '—'}</span>
                    <span className="icc-stat__label">Months to reach it</span>
                </div>
                <div className="icc-stat">
                    <span className="icc-stat__value">{formatDollar(surplus)}</span>
                    <span className="icc-stat__label">Monthly surplus</span>
                </div>
            </div>
            {target > 0 && surplus > 0 && (
                <div className="icc-goal-bar">
                    <div className="icc-goal-bar__track">
                        <div className="icc-goal-bar__fill" style={{ width: '0%' }} />
                    </div>
                    <span className="icc-goal-bar__label">Starting — {formatDollar(surplus)}/mo toward goal</span>
                </div>
            )}
        </div>
    );
}

/* ── Main component ── */

export function InlineChatCard({ type, profile }: InlineChatCardProps) {
    const card = useMemo(() => {
        switch (type) {
            case 'profile_snapshot':   return <ProfileSnapshot profile={profile} />;
            case 'income_overview':    return <IncomeOverview profile={profile} />;
            case 'budget_overview':    return <BudgetOverview profile={profile} />;
            case 'debt_payoff':        return <DebtPayoff profile={profile} />;
            case 'net_worth_projection': return <NetWorthProjection profile={profile} />;
            case 'goal_snapshot':      return <GoalSnapshot profile={profile} />;
            default: return null;
        }
    }, [type, profile]);

    if (!card) return null;

    return (
        <div className="icc-wrapper" role="region" aria-label="Financial snapshot">
            <div className="icc-bot-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="#00DDB3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="5" width="12" height="8" rx="2" />
                    <circle cx="5.5" cy="9" r="1" fill="#00DDB3" />
                    <circle cx="10.5" cy="9" r="1" fill="#00DDB3" />
                    <path d="M8 2v3" />
                    <path d="M6 2h4" />
                </svg>
            </div>
            {card}
        </div>
    );
}
