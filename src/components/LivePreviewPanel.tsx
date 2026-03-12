// ============================================================
//  LivePreviewPanel.tsx — Progressive real-time visualizations
//  Renders financial charts as the user answers intake questions.
//  Each section fades in when its required data is available.
// ============================================================
'use client';

import { useMemo } from 'react';
import {
    ResponsiveContainer, AreaChart, Area,
    BarChart, Bar, LineChart, Line,
    XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { UserProfile, StepId } from '../lib/types';
import { DEFAULT_PROFILE } from '../lib/types';
import {
    projectNetWorthScenarios,
    calcCurrentCashFlow,
    calcDebtPayoff,
    calc401kGrowth,
    calcIncomeGrowthData,
    calcGoalProgress,
    getDebtInterestRate,
} from '../lib/projections';
import { formatDollar } from '../lib/parser';

// ---- Design tokens (Resonant Stark) ----
const COLORS = {
    teal: '#00DDB3', purple: '#8B7AFF', pink: '#FF6B8A',
    amber: '#FFBE5C', blue: '#5B9BFF',
    muted: '#748096', green: '#66bb6a', red: '#FF6B8A',
};
const BAR_COLORS = [COLORS.teal, COLORS.purple, COLORS.blue, COLORS.amber, COLORS.pink, COLORS.green];

// ---- Helpers ----
function yAxisDollar(v: number) {
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
    return `${sign}$${Math.round(abs)}`;
}

function MiniTooltip(props: TooltipProps<number, string>) {
    const { active, payload, label } = props as {
        active?: boolean;
        payload?: Array<{ color?: string; name?: string; value?: number | string }>;
        label?: string | number;
    };
    if (!active || !payload?.length) return null;
    return (
        <div style={{ background: '#1a1a2e', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 6, padding: '6px 10px', color: '#fff', fontSize: 11 }}>
            <p style={{ margin: '0 0 2px', color: COLORS.muted, fontSize: 10 }}>{String(label ?? '')}</p>
            {payload.map((p, i) => (
                <p key={i} style={{ margin: '1px 0', color: String(p.color ?? '#fff') }}>
                    {String(p.name ?? '')}: <strong>{formatDollar(Number(p.value ?? 0))}</strong>
                </p>
            ))}
        </div>
    );
}

// ---- Phase detection helpers ----
// These check if a field was explicitly set by the user (different from default)
function hasPersonalInfo(p: Partial<UserProfile>) {
    return (p.age !== undefined && p.age !== 22) || (p.retirementAge !== undefined && p.retirementAge !== 65) || !!p.currentCity;
}

function hasSalary(p: Partial<UserProfile>) {
    return (p.salary !== undefined && p.salary > 0 && p.career !== undefined && p.career !== '');
}

function hasExpenses(p: Partial<UserProfile>) {
    return (p.derivedMonthlyExpenses !== undefined && p.derivedMonthlyExpenses > 0);
}

function hasDebt(p: Partial<UserProfile>) {
    return (p.debtAmount !== undefined && p.debtAmount > 0);
}

function hasRiskProfile(p: Partial<UserProfile>) {
    return p.riskProfile !== undefined;
}

function has401k(p: Partial<UserProfile>) {
    return (p.employer401kMatch !== undefined && p.employer401kMatch > 0);
}

function hasGoals(p: Partial<UserProfile>) {
    return p.shortTermGoal !== undefined && p.shortTermGoal !== 'none';
}

// ---- Intake phase mapping ----
type Phase = 'empty' | 'personal' | 'career' | 'expenses' | 'debt_savings' | 'goals';

function getPhase(step: StepId): Phase {
    const personalSteps: StepId[] = [
        'intro', 'age_retirement', 'location_current', 'location_move_intent', 'location_destination',
        'relationship_status', 'relationship_partner_income',
        'family_planning', 'family_dependents_count', 'family_support',
    ];
    const careerSteps: StepId[] = [
        'career_field', 'career_salary_confirm', 'career_salary_custom',
        'salary_growth', 'career_layoff_risk', 'career_unemployment_buffer',
        'side_income', 'employer_401k', 'health_insurance',
    ];
    const expenseSteps: StepId[] = [
        'lifestyle_housing', 'housing_monthly_amount',
        'lifestyle_transport', 'transport_vehicle_payment', 'transport_running_costs',
        'lifestyle_food', 'hobbies', 'spending_subscription_amount', 'spending_irregular_costs',
    ];
    const debtSteps: StepId[] = ['lifestyle_debt', 'debt_breakdown', 'debt_account_details', 'investments_savings', 'existing_accounts', 'investments_risk'];
    const goalSteps: StepId[] = ['short_term_goals', 'safety_net', 'done'];

    if (goalSteps.includes(step)) return 'goals';
    if (debtSteps.includes(step)) return 'debt_savings';
    if (expenseSteps.includes(step)) return 'expenses';
    if (careerSteps.includes(step)) return 'career';
    if (personalSteps.includes(step)) return 'personal';
    return 'empty';
}

// ---- Build a full profile from a partial (fill defaults) ----
function toFull(p: Partial<UserProfile>): UserProfile {
    return { ...DEFAULT_PROFILE, ...p } as UserProfile;
}

// ---- Main Component ----
interface Props {
    profile: Partial<UserProfile>;
    currentStep: StepId;
}

export function LivePreviewPanel({ profile, currentStep }: Props) {
    const phase = getPhase(currentStep);
    const full = useMemo(() => toFull(profile), [profile]);

    // ── Computed data (only calculate when needed) ──
    const salary = full.salary ?? 0;

    const cashFlow = useMemo(
        () => hasSalary(profile) ? calcCurrentCashFlow(full) : null,
        [full, profile],
    );

    const incomeData = useMemo(
        () => hasSalary(profile) ? calcIncomeGrowthData(full) : null,
        [full, profile],
    );

    const match401k = useMemo(
        () => has401k(profile) ? calc401kGrowth(full) : null,
        [full, profile],
    );

    const budgetData = useMemo(() => {
        if (!hasExpenses(profile)) return null;
        return [
            { name: 'Rent', value: full.derivedRent ?? 0 },
            { name: 'Utilities', value: (full.utilitiesMonthly ?? 0) + (full.internetMonthly ?? 0) + (full.parkingMonthly ?? 0) },
            { name: 'Transport', value: full.derivedTransportCost ?? 0 },
            { name: 'Food', value: full.derivedGroceryCost ?? 0 },
            { name: 'Childcare', value: full.childcareMonthly ?? 0 },
            { name: 'Family Support', value: full.familySupportMonthly ?? 0 },
            { name: 'Commute', value: full.commuteMonthly ?? 0 },
            { name: 'Hobbies', value: full.derivedHobbyBudget ?? 0 },
            { name: 'Subscriptions', value: full.derivedConvenienceCost ?? 0 },
            { name: 'Insurance', value: full.derivedHealthInsuranceCost ?? 0 },
            { name: 'Savings', value: Math.max(0, cashFlow?.surplus ?? 0) },
        ].filter(d => d.value > 0);
    }, [full, profile, cashFlow]);

    const projectionYears = Math.max(1, (full.retirementAge ?? 65) - (full.age ?? 22));

    const scenarioProjection = useMemo(() => {
        if (!hasSalary(profile) || !hasRiskProfile(profile)) return null;
        return projectNetWorthScenarios(full, projectionYears);
    }, [full, projectionYears, profile]);

    const debtPayoff = useMemo(() => {
        if (!hasDebt(profile)) return null;
        const rate = getDebtInterestRate(full.debtBreakdown ?? 'student');
        const r = rate / 12;
        const payment = Math.round(((full.debtAmount!) * r) / (1 - Math.pow(1 + r, -120)));
        return calcDebtPayoff(full.debtAmount!, rate, payment);
    }, [full, profile]);

    const goalProgress = useMemo(() => {
        if (!hasGoals(profile) || !cashFlow) return null;
        return calcGoalProgress(full, cashFlow.surplus);
    }, [full, profile, cashFlow]);

    // ── Net worth chart data ──
    const netWorthData = useMemo(() => {
        if (!scenarioProjection) return null;
        const startAge = full.age ?? 22;
        const tickInterval = projectionYears <= 15 ? 1 : projectionYears <= 30 ? 5 : 10;
        return scenarioProjection
            .filter((_, i) => i % 12 === 0)
            .map(point => {
                const yr = Math.floor(point.month / 12);
                return {
                    year: yr,
                    label: `Age ${startAge + yr}`,
                    'Best Case': point.p90,
                    'Expected': point.p50,
                    'Poor Market': point.p10,
                };
            })
            .filter((d, i, arr) =>
                i === 0 || i === arr.length - 1 || d.year % tickInterval === 0
            );
    }, [scenarioProjection, full.age, projectionYears]);

    // ── Debt curve data ──
    const debtCurveData = useMemo(() => {
        if (!debtPayoff || debtPayoff.neverPaidOff) return null;
        const rate = getDebtInterestRate(full.debtBreakdown ?? 'student') / 12;
        let remaining = full.debtAmount ?? 0;
        return Array.from({ length: Math.min(debtPayoff.payoffMonth + 1, 361) }, (_, m) => {
            if (m > 0) { const int = remaining * rate; remaining = Math.max(0, remaining + int - debtPayoff.monthlyPayment); }
            return { month: m, label: m < 12 ? `${m}mo` : `Y${(m / 12).toFixed(1)}`, Remaining: Math.round(remaining) };
        }).filter((_, i, arr) => i === 0 || i === arr.length - 1 || i % 12 === 0);
    }, [debtPayoff, full.debtAmount, full.debtBreakdown]);

    // ── Determine what to show ──
    const showProfile = hasPersonalInfo(profile);
    const showIncome = hasSalary(profile);
    const showBudget = hasExpenses(profile) && budgetData && budgetData.length > 0;
    const showCashFlow = showIncome && cashFlow;
    const show401k = has401k(profile) && match401k;
    const showDebt = hasDebt(profile) && debtPayoff;
    const showNetWorth = !!netWorthData && netWorthData.length > 1;
    const showGoals = hasGoals(profile) && goalProgress && goalProgress.length > 0;

    const nothingYet = !showProfile && !showIncome;

    return (
        <div className="intake-preview">
            <div className="intake-preview__header">
                <h3 className="intake-preview__title">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#00DDB3" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="1" y="3" width="14" height="10" rx="2" />
                        <path d="M4 9V7" /><path d="M7 9V6" /><path d="M10 9V5" /><path d="M13 9V4" />
                    </svg>
                    Live Financial Preview
                </h3>
                <span className="intake-preview__badge">{
                    phase === 'empty' || phase === 'personal' ? 'Getting Started' :
                        phase === 'career' ? 'Career & Income' :
                            phase === 'expenses' ? 'Lifestyle & Expenses' :
                                phase === 'debt_savings' ? 'Debt & Savings' :
                                    'Goals & Wrap-up'
                }</span>
            </div>

            <div className="intake-preview__scroll">
                {/* Empty state */}
                {nothingYet && (
                    <div className="intake-preview__card intake-preview__empty">
                        <div className="intake-preview__empty-icon">
                            <svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="#505A6B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="6" y="12" width="36" height="28" rx="4" />
                                <path d="M14 32l6-8 6 6 8-10" />
                                <circle cx="36" cy="20" r="3" fill="#505A6B" />
                            </svg>
                        </div>
                        <p>Your financial visualizations will appear here as you answer questions.</p>
                        <div className="intake-preview__dots">
                            <span className="intake-preview__dot intake-preview__dot--active" />
                            <span className="intake-preview__dot" />
                            <span className="intake-preview__dot" />
                            <span className="intake-preview__dot" />
                            <span className="intake-preview__dot" />
                        </div>
                    </div>
                )}

                {/* 1. Profile Snapshot */}
                {showProfile && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">Profile Snapshot</h4>
                        <div className="intake-preview__kpi-grid">
                            {profile.age !== undefined && (
                                <div className="intake-preview__kpi">
                                    <span className="intake-preview__kpi-value">{profile.age}</span>
                                    <span className="intake-preview__kpi-label">Age</span>
                                </div>
                            )}
                            {profile.retirementAge !== undefined && (
                                <div className="intake-preview__kpi">
                                    <span className="intake-preview__kpi-value">{profile.retirementAge}</span>
                                    <span className="intake-preview__kpi-label">Retire At</span>
                                </div>
                            )}
                            {profile.retirementAge !== undefined && profile.age !== undefined && (
                                <div className="intake-preview__kpi">
                                    <span className="intake-preview__kpi-value" style={{ color: COLORS.teal }}>{profile.retirementAge - profile.age}yr</span>
                                    <span className="intake-preview__kpi-label">Horizon</span>
                                </div>
                            )}
                            {profile.currentCity && (
                                <div className="intake-preview__kpi">
                                    <span className="intake-preview__kpi-value" style={{ fontSize: 14 }}>{profile.futureCity || profile.currentCity}</span>
                                    <span className="intake-preview__kpi-label">City</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 2. Income Overview */}
                {showIncome && cashFlow && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">Income Overview</h4>
                        <div className="intake-preview__kpi-grid">
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.teal }}>{formatDollar(salary)}</span>
                                <span className="intake-preview__kpi-label">Salary/yr</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value">{formatDollar(cashFlow.netMonthly)}</span>
                                <span className="intake-preview__kpi-label">Take-Home/mo</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.purple }}>{Math.round(cashFlow.effectiveTaxRate * 100)}%</span>
                                <span className="intake-preview__kpi-label">Tax Rate</span>
                            </div>
                            {(profile.sideIncome ?? 0) > 0 && (
                                <div className="intake-preview__kpi">
                                    <span className="intake-preview__kpi-value" style={{ color: COLORS.amber }}>+{formatDollar(profile.sideIncome!)}</span>
                                    <span className="intake-preview__kpi-label">Side Income/mo</span>
                                </div>
                            )}
                            {profile.hasPartner && (profile.partnerIncome ?? 0) > 0 && (
                                <div className="intake-preview__kpi">
                                    <span className="intake-preview__kpi-value" style={{ color: COLORS.blue }}>{formatDollar(profile.partnerIncome!)}</span>
                                    <span className="intake-preview__kpi-label">Partner Income/yr</span>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* 3. Income Growth */}
                {showIncome && incomeData && incomeData.length > 1 && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">Income Growth Trajectory</h4>
                        <div className="intake-preview__chart">
                            <ResponsiveContainer width="100%" height={180}>
                                <BarChart data={incomeData.slice(0, 11)} margin={{ top: 5, right: 10, left: 5, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                                    <XAxis dataKey="label" tick={{ fill: COLORS.muted, fontSize: 9 }} interval={Math.max(0, Math.floor(incomeData.slice(0, 11).length / 5))} />
                                    <YAxis tickFormatter={yAxisDollar} tick={{ fill: COLORS.muted, fontSize: 9 }} width={50} />
                                    <Tooltip content={<MiniTooltip />} />
                                    <Bar dataKey="baseSalary" name="Base Salary" stackId="income" fill={COLORS.teal} radius={[0, 0, 0, 0]} />
                                    {(profile.sideIncome ?? 0) > 0 && (
                                        <Bar dataKey="sideIncome" name="Side Income" stackId="income" fill={COLORS.amber} />
                                    )}
                                    {profile.hasPartner && (profile.partnerIncome ?? 0) > 0 && (
                                        <Bar dataKey="partnerIncome" name="Partner Income" stackId="income" fill={COLORS.blue} />
                                    )}
                                    {(profile.employer401kMatch ?? 0) > 0 && (
                                        <Bar dataKey="matchValue" name="401(k) Match" stackId="income" fill={COLORS.purple} radius={[3, 3, 0, 0]} />
                                    )}
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {/* 4. 401(k) Free Money */}
                {show401k && match401k && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">401(k) Employer Match</h4>
                        <div className="intake-preview__kpi-grid">
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.teal }}>{formatDollar(match401k.yearlyContribution)}</span>
                                <span className="intake-preview__kpi-label">You contribute/yr</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.purple }}>{formatDollar(match401k.yearlyMatch)}</span>
                                <span className="intake-preview__kpi-label">Employer match/yr</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.amber, fontSize: 16 }}>{formatDollar(match401k.projected40yr)}</span>
                                <span className="intake-preview__kpi-label">Projected at retirement</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* 5. Budget Breakdown — proportional horizontal bars (honest) */}
                {showBudget && budgetData && (() => {
                    const total = budgetData.reduce((s, d) => s + d.value, 0);
                    const sorted = [...budgetData].sort((a, b) => b.value - a.value);
                    return (
                        <div className="intake-preview__card intake-preview__card-enter">
                            <div className="intake-preview__card-header">
                                <h4 className="intake-preview__card-title">Monthly Budget</h4>
                                <span className="intake-preview__card-total">{formatDollar(total)}/mo</span>
                            </div>
                            <div className="intake-preview__budget-bars">
                                {sorted.map((d, i) => {
                                    const pct = total > 0 ? (d.value / total) * 100 : 0;
                                    const color = BAR_COLORS[i % BAR_COLORS.length];
                                    return (
                                        <div key={d.name} className="intake-preview__budget-row">
                                            <div className="intake-preview__budget-meta">
                                                <span className="intake-preview__budget-dot" style={{ background: color }} />
                                                <span className="intake-preview__budget-name">{d.name}</span>
                                                <span className="intake-preview__budget-value">{formatDollar(d.value)}</span>
                                                <span className="intake-preview__budget-pct">{pct.toFixed(1)}%</span>
                                            </div>
                                            <div className="intake-preview__budget-track">
                                                <div
                                                    className="intake-preview__budget-fill"
                                                    style={{ width: `${pct}%`, background: color }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })()}

                {/* 6. Cash Flow */}
                {showCashFlow && cashFlow && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">Monthly Cash Flow</h4>
                        <div className="intake-preview__kpi-grid">
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value">{formatDollar(cashFlow.netMonthly)}</span>
                                <span className="intake-preview__kpi-label">Net Income</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.pink }}>{formatDollar(cashFlow.expenses)}</span>
                                <span className="intake-preview__kpi-label">Expenses</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: cashFlow.isNegative ? COLORS.red : COLORS.teal }}>
                                    {cashFlow.isNegative ? '' : '+'}{formatDollar(cashFlow.surplus)}
                                </span>
                                <span className="intake-preview__kpi-label">Surplus</span>
                            </div>
                            <div className="intake-preview__kpi">
                                <span className="intake-preview__kpi-value" style={{ color: COLORS.purple }}>{Math.round(cashFlow.savingsRate * 100)}%</span>
                                <span className="intake-preview__kpi-label">Savings Rate</span>
                            </div>
                        </div>
                        {cashFlow.isNegative && (
                            <div className="intake-preview__alert">Expenses exceed income — consider adjustments</div>
                        )}
                    </div>
                )}

                {/* 7. Debt Payoff */}
                {showDebt && debtPayoff && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">Debt Payoff</h4>
                        {debtPayoff.neverPaidOff ? (
                            <div className="intake-preview__alert">Payment doesn&apos;t cover interest — debt is growing</div>
                        ) : debtCurveData ? (
                            <>
                                <div className="intake-preview__chart">
                                    <ResponsiveContainer width="100%" height={150}>
                                        <LineChart data={debtCurveData} margin={{ top: 5, right: 10, left: 5, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                                            <XAxis dataKey="label" tick={{ fill: COLORS.muted, fontSize: 9 }} />
                                            <YAxis tickFormatter={yAxisDollar} tick={{ fill: COLORS.muted, fontSize: 9 }} width={50} />
                                            <Tooltip content={<MiniTooltip />} />
                                            <Line type="monotone" dataKey="Remaining" stroke={COLORS.pink} strokeWidth={2} dot={false} />
                                        </LineChart>
                                    </ResponsiveContainer>
                                </div>
                                <p className="intake-preview__footnote">
                                    Debt-free in <strong>{debtPayoff.payoffMonth < 12
                                        ? `${debtPayoff.payoffMonth} months`
                                        : `${(debtPayoff.payoffMonth / 12).toFixed(1)} years`
                                    }</strong> at {formatDollar(debtPayoff.monthlyPayment)}/mo
                                </p>
                            </>
                        ) : null}
                    </div>
                )}

                {/* 8. Net Worth Scenario */}
                {showNetWorth && netWorthData && (
                    <div className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">Net Worth Scenario Projection</h4>
                        <div className="intake-preview__chart">
                            <ResponsiveContainer width="100%" height={200}>
                                <AreaChart data={netWorthData} margin={{ top: 5, right: 10, left: 5, bottom: 5 }}>
                                    <defs>
                                        <linearGradient id="gPrev90" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.25} />
                                            <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="gPrev50" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={COLORS.purple} stopOpacity={0.30} />
                                            <stop offset="95%" stopColor={COLORS.purple} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                                    <XAxis dataKey="label" tick={{ fill: COLORS.muted, fontSize: 9 }} interval={0} angle={-45} textAnchor="end" height={45} />
                                    <YAxis tickFormatter={yAxisDollar} tick={{ fill: COLORS.muted, fontSize: 9 }} width={55} />
                                    <Tooltip content={<MiniTooltip />} />
                                    <Legend verticalAlign="top" height={24} wrapperStyle={{ fontSize: 10, color: COLORS.muted }} />
                                    <Area type="monotone" dataKey="Best Case" stroke={COLORS.teal} fill="url(#gPrev90)" strokeWidth={1.5} strokeDasharray="6 3" />
                                    <Area type="monotone" dataKey="Expected" stroke={COLORS.purple} fill="url(#gPrev50)" strokeWidth={2} />
                                    <Area type="monotone" dataKey="Poor Market" stroke={COLORS.pink} fill="transparent" strokeWidth={1.5} strokeDasharray="4 3" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="intake-preview__footnote">
                            Scenario-based projection with {({ conservative: '5.5%', moderate: '7%', aggressive: '9%' })[full.riskProfile ?? 'moderate']}/yr mean return, salary growth, side income, partner income, employer match, account mix, dynamic taxes, and debt strategy.
                        </p>
                    </div>
                )}

                {/* 9. Goal Progress */}
                {showGoals && goalProgress && goalProgress.map((g, i) => (
                    <div key={i} className="intake-preview__card intake-preview__card-enter">
                        <h4 className="intake-preview__card-title">{g.name}</h4>
                        <div className="intake-preview__goal-track">
                            <div className="intake-preview__goal-fill" style={{
                                width: `${Math.min(100, g.progressPct)}%`,
                                background: `linear-gradient(90deg, ${COLORS.teal}, ${COLORS.purple})`,
                            }} />
                        </div>
                        <div className="intake-preview__goal-footer">
                            <span>{formatDollar(g.monthlyAllocation)}/mo</span>
                            <span>{g.target ? formatDollar(g.target) : '—'}</span>
                            <span>{g.monthsToGoal < Infinity
                                ? g.monthsToGoal < 12 ? `${g.monthsToGoal} months` : `${(g.monthsToGoal / 12).toFixed(1)} years`
                                : 'Need surplus'
                            }</span>
                        </div>
                    </div>
                ))}

                {/* Upcoming placeholders */}
                {!showNetWorth && showIncome && (
                    <div className="intake-preview__card intake-preview__placeholder">
                        <div className="intake-preview__placeholder-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#505A6B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" />
                                <path d="M7 11V7a5 5 0 0110 0v4" />
                            </svg>
                        </div>
                        <p>Net worth projection will appear after you set your risk profile and savings.</p>
                    </div>
                )}
                {!showBudget && showIncome && (
                    <div className="intake-preview__card intake-preview__placeholder">
                        <div className="intake-preview__placeholder-icon">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#505A6B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="11" width="18" height="11" rx="2" />
                                <path d="M7 11V7a5 5 0 0110 0v4" />
                            </svg>
                        </div>
                        <p>Budget breakdown unlocks after lifestyle questions.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
