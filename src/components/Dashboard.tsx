// ============================================================
//  Dashboard.tsx — Financial Projection Dashboard (V5)
//  Live MCP data, FIRE tracker, salary benchmarks, tax visualizer
// ============================================================

import { useMemo, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    ResponsiveContainer, AreaChart, Area, BarChart, Bar,
    XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell, Legend,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import type { UserProfile } from '../lib/types';
import {
    projectNetWorthMonteCarlo, calcMonthlyCashFlow, calcDebtPayoff,
    calcEmergencyFundGoal, calcMilestones, buildActionPlan,
    estimateEffectiveTaxRate,
    calc401kGrowth, calcIncomeGrowthData, getDebtInterestRate,
    type CashFlow, type Milestones, type MonteCarloResult,
} from '../lib/projections';
import { formatDollar } from '../lib/parser';
import { downloadPlanAsJSON } from '../lib/exportPlan';
import { calcPortfolioAllocation } from '../lib/portfolioAllocation';
import { fetchTool } from '../lib/dataService';
import { estimateSalary } from '../lib/brain';

// ── Static reference data (Mar 2026) — used when the server is unreachable ──
// Values updated from Yahoo Finance / FRED / BLS as of March 2026.
const STATIC_MARKET_FALLBACK: Record<string, unknown> = {
    symbol: 'SPY',
    price: 572.0,
    marketIndicators: {
        sp500:        { level: 5720, ytdReturn: '+4.1%' },
        tenYearYield: '4.42%',
        fedFundsRate: '4.25-4.50%',
        inflation:    '2.6% (CPI YoY)',
        hysaAvgAPY:   '4.2%',
        vix:          17.4,
    },
    source: 'Reference data (Mar 2026)',
    asOf:   '2026-03-02',
};

/** Builds a local salary-percentile object from brain.ts when the MCP server is down. */
function buildOfflineSalaryData(career: string, city: string, currentSalary: number): Record<string, unknown> {
    const { base } = estimateSalary(career);
    // Typical BLS ratio distribution: P25≈78%, P75≈127%, P90≈158% of national median
    const p25    = Math.round(base * 0.78  / 1000) * 1000;
    const median = base;
    const p75    = Math.round(base * 1.27  / 1000) * 1000;
    const p90    = Math.round(base * 1.58  / 1000) * 1000;
    return {
        career,
        city: city || 'National average',
        salaryRange: { p25, median, p75, p90 },
        projectedGrowth: '+6% over 5yr',
        jobOutlook: 'Moderate',
        comparison: currentSalary > 0 ? {
            currentSalary,
            vsMedian: currentSalary >= median
                ? `+$${(currentSalary - median).toLocaleString()} above median`
                : `-$${(median - currentSalary).toLocaleString()} below median`,
        } : null,
        source: 'BLS OES 2024 estimate (server offline — ranges are approximate)',
        _offline: true,
    };
}

const COLORS = {
    teal: '#00f5c4', purple: '#7c6aff', pink: '#ff6b9d',
    amber: '#ffb347', blue: '#4fc3f7',
    muted: '#8a8a9a', glassBorder: '#2C2E3A',
    green: '#66bb6a', red: '#ff6b6b',
    indigo: '#4B3CAF', cyan: '#30D5C8',
};
const PIE_COLORS = [COLORS.teal, COLORS.cyan, COLORS.purple, COLORS.pink, COLORS.amber, COLORS.blue, COLORS.green];

// ---- Custom tooltip ----
function DollarTooltip(props: TooltipProps<number, string>) {
    const { active, payload, label } = props as {
        active?: boolean;
        payload?: Array<{ color?: string; name?: string; value?: number | string }>;
        label?: string | number;
    };
    if (!active || !payload?.length) return null;
    return (
        <div style={{ background: '#1A2A43', border: `1px solid ${COLORS.glassBorder}`, borderRadius: 10, padding: '10px 14px', color: '#fff', fontSize: 13, boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
            <p style={{ margin: '0 0 4px', color: COLORS.muted }}>{String(label ?? '')}</p>
            {payload.map((p: { color?: string; name?: string; value?: number | string }, i: number) => (
                <p key={i} style={{ margin: '2px 0', color: String(p.color ?? '#fff') }}>
                    {String(p.name ?? '')}: <strong>{formatDollar(Number(p.value ?? 0))}</strong>
                </p>
            ))}
        </div>
    );
}

// ---- Y-axis formatter ----
function yAxisDollar(v: number) {
    const abs = Math.abs(v);
    const sign = v < 0 ? '-' : '';
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}$${Math.round(abs / 1_000)}K`;
    return `${sign}$${Math.round(abs)}`;
}

interface Props {
    profile: UserProfile;
    onReset?: () => void;
    onLogout?: () => void;
}

export function Dashboard({ profile, onReset, onLogout }: Props) {
    const navigate = useNavigate();
    const [showResetConfirm, setShowResetConfirm] = useState(false);
    const [logScale, setLogScale] = useState(false);
    const [fiveYearZoom, setFiveYearZoom] = useState(false);
    const [checkedItems, setCheckedItems] = useState<Set<number>>(new Set());
    const [celebAnim, setCelebAnim] = useState<number | null>(null);

    // ── Live MCP data state ──
    const [marketData, setMarketData] = useState<Record<string, unknown> | null>(null);
    const [jobData, setJobData] = useState<Record<string, unknown> | null>(null);
    const [liveDataTime, setLiveDataTime] = useState<Date | null>(null);
    const [liveLoading, setLiveLoading] = useState(true);

    const city = profile.futureCity || profile.currentCity || '';

    // ── Prefetch MCP tools on mount ──
    const loadLiveData = useCallback(async () => {
        setLiveLoading(true);
        const [market, job] = await Promise.all([
            fetchTool<Record<string, unknown>>('get_market_data', {}),
            profile.career
                ? fetchTool<Record<string, unknown>>('get_job_market_data', {
                    career: profile.career,
                    city,
                    currentSalary: profile.salary ?? 0,
                })
                : Promise.resolve(null),
        ]);
        // If server is unreachable, fall back to reference data so cards never show all dashes
        setMarketData(market ?? STATIC_MARKET_FALLBACK);
        setJobData(job ?? (profile.career
            ? buildOfflineSalaryData(profile.career, city, profile.salary ?? 0)
            : null));
        setLiveDataTime(new Date());
        setLiveLoading(false);
    }, [profile.career, profile.salary, city]);

    useEffect(() => {
        loadLiveData();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const salary = profile.salary ?? 0;
    const expenses = profile.derivedMonthlyExpenses ?? 0;
    const taxRate = estimateEffectiveTaxRate(salary);

    const cashFlow: CashFlow = useMemo(
        () => calcMonthlyCashFlow(salary, taxRate, expenses),
        [salary, taxRate, expenses],
    );

    // Monte Carlo confidence band
    const projectionYears = Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22));
    const monteCarlo: MonteCarloResult[] = useMemo(
        () => projectNetWorthMonteCarlo(profile, projectionYears),
        [profile, projectionYears],
    );

    const milestones: Milestones = useMemo(() => calcMilestones(profile), [profile]);

    const debtRate = getDebtInterestRate(profile.debtBreakdown ?? 'student');
    const debtPayoff = useMemo(() => {
        if ((profile.debtAmount ?? 0) <= 0) return null;
        const r = debtRate / 12;
        const payment = Math.round(((profile.debtAmount!) * r) / (1 - Math.pow(1 + r, -120)));
        return calcDebtPayoff(profile.debtAmount!, debtRate, payment);
    }, [profile.debtAmount, debtRate]);

    const emergencyGoal = calcEmergencyFundGoal(expenses);

    // ── New calculators ──
    const match401k = useMemo(() => calc401kGrowth(profile), [profile]);
    const incomeData = useMemo(() => calcIncomeGrowthData(profile), [profile]);
    // ── Chart data ──
    const startAge = profile.age ?? 22;
    const yearlyData = monteCarlo
        .filter((_, i) => i % 12 === 0)
        .map(mc => {
            const yr = Math.floor(mc.month / 12);
            return {
                year: yr,
                label: yr === 0 ? `Age ${startAge}` : `Age ${startAge + yr}`,
                'Best Case': mc.p90,
                'Expected': mc.p50,
                'Poor Market': mc.p10,
            };
        });
    const tickInterval = projectionYears <= 15 ? 1 : projectionYears <= 30 ? 5 : 10;

    // Fed SCF median net worth by age cohort (2022 data, conservative growth to 2025)
    const FED_MEDIAN_NET_WORTH: Record<number, number> = {
        18: 8000, 20: 10000, 22: 12000, 24: 15000, 25: 22000,
        30: 39000, 35: 88000, 40: 135000, 45: 200000, 50: 281000,
        55: 350000, 60: 446000, 65: 600000, 70: 550000, 75: 450000,
    };
    function getMedianPeerNetWorth(age: number): number {
        const keys = Object.keys(FED_MEDIAN_NET_WORTH).map(Number).sort((a, b) => a - b);
        const lo = keys.filter(k => k <= age).at(-1);
        const hi = keys.filter(k => k > age).at(0);
        if (lo === undefined) return FED_MEDIAN_NET_WORTH[keys[0]];
        if (hi === undefined) return FED_MEDIAN_NET_WORTH[keys[keys.length - 1]];
        const t = (age - lo) / (hi - lo);
        return Math.round(FED_MEDIAN_NET_WORTH[lo] + t * (FED_MEDIAN_NET_WORTH[hi] - FED_MEDIAN_NET_WORTH[lo]));
    }

    const netWorthData = yearlyData
        .filter((d, i) => i === 0 || i === yearlyData.length - 1 || d.year % tickInterval === 0)
        .map(d => ({
            ...d,
            'US Median Peer': getMedianPeerNetWorth((profile.age ?? 22) + d.year),
        }));

    const rawBudgetData = [
        { name: 'Rent', value: profile.derivedRent ?? 0 },
        { name: 'Transport', value: profile.derivedTransportCost ?? 0 },
        { name: 'Food', value: profile.derivedGroceryCost ?? 0 },
        { name: 'Hobbies', value: profile.derivedHobbyBudget ?? 0 },
        { name: 'Subscriptions', value: profile.derivedConvenienceCost ?? 0 },
        { name: 'Health Insurance', value: profile.derivedHealthInsuranceCost ?? 0 },
        { name: 'Savings', value: Math.max(0, cashFlow.surplus) },
    ].filter(d => d.value > 0);
    const MAX_PIE_SLICES = 6;
    const budgetData = rawBudgetData.length > MAX_PIE_SLICES
        ? [
            ...rawBudgetData.slice(0, MAX_PIE_SLICES - 1),
            { name: 'Others', value: rawBudgetData.slice(MAX_PIE_SLICES - 1).reduce((s, d) => s + d.value, 0) },
        ]
        : rawBudgetData;

    const debtData = debtPayoff && !debtPayoff.neverPaidOff
        ? buildDebtCurve(profile.debtAmount ?? 0, debtRate, debtPayoff.monthlyPayment, debtPayoff.payoffMonth)
            .filter((_, i, arr) => {
                if (i === 0 || i === arr.length - 1) return true;
                return i % 12 === 0;
            })
        : null;

    const actionPlan = buildActionPlan(profile, cashFlow, emergencyGoal, milestones, debtPayoff);
    const riskLabel = ({ conservative: '🛡️ Conservative (5.5%/yr)', moderate: '⚖️ Moderate (7%/yr)', aggressive: '🚀 Aggressive (9%/yr)' })[profile.riskProfile ?? 'moderate'];

    const handleReset = () => {
        setShowResetConfirm(true);
    };

    const confirmReset = () => {
        setShowResetConfirm(false);
        if (onReset) onReset();
    };

    return (
        <>
            <div className="app-bg">
                <div className="blob blob-teal" /><div className="blob blob-purple" /><div className="blob blob-mid" />
            </div>
            <div className="app-shell">
                {/* Start Over Confirmation Modal */}
                {showResetConfirm && (
                    <div className="confirm-overlay">
                        <div className="confirm-dialog glass-card">
                            <div className="confirm-icon">⚠️</div>
                            <h3 className="confirm-title">Start Over?</h3>
                            <p className="confirm-body">
                                This will permanently delete your financial profile and all projections. You'll need to answer all 31 questions again.
                            </p>
                            <div className="confirm-actions">
                                <button className="confirm-btn-cancel" onClick={() => setShowResetConfirm(false)}>Cancel</button>
                                <button className="confirm-btn-danger" onClick={confirmReset}>↺ Yes, Start Over</button>
                            </div>
                        </div>
                    </div>
                )}
                <header className="topbar">
                    <div className="topbar-brand">
                        <div className="topbar-logo">
                            <img src="/logo.png" alt="Wealthwise AI" />
                        </div>
                        <span className="topbar-name">Wealth<span>wise</span> AI</span>
                    </div>
                    <div className="topbar-actions">
                        <button className="topbar-badge dash-back-btn" onClick={() => navigate('/chat')}>💬 Ask AI</button>
                        <button className="topbar-badge dash-back-btn" onClick={() => navigate('/intake')}>↩ Redo Intake</button>
                        <button className="topbar-badge dash-back-btn" onClick={() => downloadPlanAsJSON(profile, milestones, cashFlow)}>📥 Download Plan</button>
                        {onReset && (
                            <button className="topbar-badge dash-back-btn" onClick={handleReset} style={{ opacity: 0.7 }}>↺ Start Over</button>
                        )}
                        {onLogout && (
                            <button className="topbar-badge dash-back-btn" onClick={onLogout} style={{ opacity: 0.75 }}>🚪 Sign Out</button>
                        )}
                    </div>
                </header>

                <div className="dashboard-scroll">

                    {/* ══ ROW 1: LIVE MARKET BANNER (full width) ══ */}
                    <div className="bento-6">
                        <MarketBanner
                            marketData={marketData}
                            loading={liveLoading}
                            lastUpdated={liveDataTime}
                            onRefresh={loadLiveData}
                            onAskAI={(q) => navigate('/chat', { state: { prefill: q } })}
                        />
                    </div>

                    {/* ══ ROW 2: KPI STRIP (full width) ══ */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <h2 className="dash-title">📊 Your Financial Overview</h2>
                            <div className="kpi-row">
                                <KPI label="Take-Home/mo" value={formatDollar(cashFlow.netMonthly)} />
                                <KPI label="Monthly Surplus" value={formatDollar(cashFlow.surplus)} highlight={cashFlow.isNegative ? 'red' : 'green'} />
                                <KPI label="Savings Rate" value={`${Math.round(cashFlow.savingsRate * 100)}%`} />
                                <KPI label="Risk Profile" value={riskLabel} />
                                {(profile.sideIncome ?? 0) > 0 && (
                                    <KPI label="Side Income" value={formatDollar(profile.sideIncome!) + '/mo'} highlight="green" />
                                )}
                            </div>
                            {cashFlow.isNegative && (
                                <div className="alert-box alert-warning">
                                    ⚠️ Your estimated expenses exceed your take-home pay. Consider reducing costs or increasing income before investing.
                                </div>
                            )}
                            <p className="dash-source">Source: BLS OES 2024 salary data, IRS Rev. Proc. 2024-61 (2025 tax brackets)</p>
                        </section>
                    </div>

                    {/* ══ ROW 4: ACTION PLAN (full width) ══ */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <h2 className="dash-title">🎯 Your Personalised Action Plan</h2>
                            <div className="action-plan">
                                {actionPlan.map((step, i) => (
                                    <div
                                        key={i}
                                        className={`action-step${checkedItems.has(i) ? ' action-step-done' : ''}`}
                                        onClick={() => {
                                            setCheckedItems(prev => {
                                                const next = new Set(prev);
                                                if (next.has(i)) {
                                                    next.delete(i);
                                                } else {
                                                    next.add(i);
                                                    setCelebAnim(i);
                                                    setTimeout(() => setCelebAnim(a => a === i ? null : a), 1400);
                                                }
                                                return next;
                                            });
                                        }}
                                    >
                                        <span className="action-num">{checkedItems.has(i) ? '✓' : i + 1}</span>
                                        <div className="action-body">
                                            <strong style={{ textDecoration: checkedItems.has(i) ? 'line-through' : 'none', opacity: checkedItems.has(i) ? 0.5 : 1 }}>{step.title}</strong>
                                            <p style={{ opacity: checkedItems.has(i) ? 0.5 : 1 }}>{step.detail}</p>
                                        </div>
                                        {celebAnim === i && <span className="celebrate-anim">🎉</span>}
                                    </div>
                                ))}
                            </div>
                            <p className="dash-source" style={{ marginTop: 8 }}>
                                Click any item to check it off. Source: BLS OES 2024, HUD FMR 2025, IRS 2025 tax brackets.
                            </p>
                        </section>
                    </div>

                    {/* ══ ROW 5: NET WORTH CHART (full width) ══ */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 4 }}>
                                <h2 className="dash-title" style={{ margin: 0 }}>📈 Net Worth to Retirement (Age {profile.retirementAge ?? 65}) — Confidence Band</h2>
                                <div style={{ display: 'flex', gap: 8 }}>
                                    <button
                                        onClick={() => setFiveYearZoom(v => !v)}
                                        style={{
                                            padding: '5px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                                            border: `1.5px solid ${fiveYearZoom ? 'rgba(255,179,71,0.6)' : 'rgba(255,255,255,0.15)'}`,
                                            background: fiveYearZoom ? 'rgba(255,179,71,0.1)' : 'rgba(255,255,255,0.05)',
                                            color: fiveYearZoom ? '#ffb347' : '#8a8a9a',
                                            transition: 'all 0.2s',
                                        }}
                                    >
                                        {fiveYearZoom ? '🔍 Next 5 Yrs' : '🔭 Full View'}
                                    </button>
                                    <button
                                        onClick={() => setLogScale(v => !v)}
                                        style={{
                                            padding: '5px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                                            border: `1.5px solid ${logScale ? 'rgba(0,245,196,0.6)' : 'rgba(255,255,255,0.15)'}`,
                                            background: logScale ? 'rgba(0,245,196,0.1)' : 'rgba(255,255,255,0.05)',
                                            color: logScale ? '#00f5c4' : '#8a8a9a',
                                            transition: 'all 0.2s',
                                        }}
                                    >
                                        {logScale ? '📉 Log Scale' : '📉 Linear Scale'}
                                    </button>
                                </div>
                            </div>
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height={380}>
                                    <AreaChart data={fiveYearZoom ? netWorthData.filter(d => d.year <= 5) : netWorthData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                                        <defs>
                                            <linearGradient id="gP90" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={COLORS.teal} stopOpacity={0.25} />
                                                <stop offset="95%" stopColor={COLORS.teal} stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="gP50" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={COLORS.purple} stopOpacity={0.30} />
                                                <stop offset="95%" stopColor={COLORS.purple} stopOpacity={0} />
                                            </linearGradient>
                                            <linearGradient id="gP10" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor={COLORS.pink} stopOpacity={0.15} />
                                                <stop offset="95%" stopColor={COLORS.pink} stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                                        <XAxis dataKey="label" tick={{ fill: COLORS.muted, fontSize: 11 }} interval={0} angle={-45} textAnchor="end" height={55} />
                                        <YAxis tickFormatter={yAxisDollar} tick={{ fill: COLORS.muted, fontSize: 11 }} width={76} scale={logScale ? 'log' : 'auto'} domain={logScale ? [1000, 'auto'] : ['auto', 'auto']} allowDataOverflow />
                                        <Tooltip content={<DollarTooltip />} />
                                        <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                                        <Area type="monotone" dataKey="Best Case" stroke={COLORS.teal} fill="url(#gP90)" strokeWidth={1.5} strokeDasharray="6 3" />
                                        <Area type="monotone" dataKey="Expected" stroke={COLORS.purple} fill="url(#gP50)" strokeWidth={2.5} />
                                        <Area type="monotone" dataKey="Poor Market" stroke={COLORS.pink} fill="url(#gP10)" strokeWidth={1.5} strokeDasharray="4 3" />
                                        <Area type="monotone" dataKey="US Median Peer" stroke={COLORS.muted} fill="none" strokeWidth={1.5} strokeDasharray="3 4" dot={false} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                            <p className="dash-source">
                                <strong>Expected</strong> = {riskLabel} mean return · <strong>Best Case</strong> = P90 · <strong>Poor Market</strong> = P10
                                · 3% salary growth, 2.5% expense inflation, career promotion bumps at year 3 & 7.
                            </p>
                        </section>
                    </div>

                    {/* ══ ROW 6: SALARY PERCENTILE(3col) + TAX BRACKET(3col) ══ */}
                    {profile.career && (
                        <div className="bento-3">
                            <SalaryPercentileCard
                                jobData={jobData}
                                loading={liveLoading}
                                career={profile.career}
                                salary={profile.salary ?? 0}
                                city={city}
                                onRefresh={loadLiveData}
                            />
                        </div>
                    )}
                    <div className={profile.career ? 'bento-3' : 'bento-6'}>
                        <TaxBracketCard profile={profile} salary={salary} formatDollar={formatDollar} />
                    </div>

                    {/* ══ ROW 7: INCOME GROWTH (full width) ══ */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <h2 className="dash-title">📈 Income Growth Trajectory ({profile.salaryGrowthRate === 'fast' ? 'Fast 🚀' : profile.salaryGrowthRate === 'flat' ? 'Flat 📊' : 'Steady 📈'} Growth)</h2>
                            <div className="chart-container">
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={incomeData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                                        <XAxis dataKey="label" tick={{ fill: COLORS.muted, fontSize: 11 }} interval={Math.max(0, Math.floor(incomeData.length / 8))} />
                                        <YAxis tickFormatter={yAxisDollar} tick={{ fill: COLORS.muted, fontSize: 11 }} width={68} />
                                        <Tooltip content={<DollarTooltip />} />
                                        <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                                        <Bar dataKey="baseSalary" name="Base Salary" stackId="income" fill={COLORS.teal} radius={[0, 0, 0, 0]} />
                                        {(profile.sideIncome ?? 0) > 0 && (
                                            <Bar dataKey="sideIncome" name="Side Income" stackId="income" fill={COLORS.amber} />
                                        )}
                                        {(profile.employer401kMatch ?? 0) > 0 && (
                                            <Bar dataKey="matchValue" name="401(k) Match" stackId="income" fill={COLORS.purple} radius={[4, 4, 0, 0]} />
                                        )}
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                            <p className="dash-source">
                                Growth rate: {profile.salaryGrowthRate === 'fast' ? '8%/yr (years 1-5), promotion bumps at yr 3 & 7' : profile.salaryGrowthRate === 'flat' ? '1.5%/yr (COL adjustments only)' : '4%/yr with annual raises'}.
                                {(profile.sideIncome ?? 0) > 0 && ` Side income: ${formatDollar(profile.sideIncome!)}/mo (held constant).`}
                                {(profile.employer401kMatch ?? 0) > 0 && ` · 🏦 Your ${match401k.matchPctLabel} employer match adds ${formatDollar(match401k.yearlyMatch)}/yr — projected to ${formatDollar(match401k.projected40yr)} at retirement (growing annuity at ${riskLabel.split('(')[1]?.replace(')', '') || '7%/yr'}).`}
                            </p>
                        </section>
                    </div>

                    {/* ══ ROW 8: BUDGET PIE(3col) + DEBT PAYOFF(3col conditional) ══ */}
                    <div className={debtPayoff ? 'bento-3' : 'bento-6'}>
                        <section className="dash-section">
                            <h2 className="dash-title">🥧 Monthly Budget Breakdown</h2>
                            {budgetData.length === 0 ? (
                                <p className="dash-source" style={{ textAlign: 'center', padding: '30px 0' }}>Complete your intake profile to see your budget breakdown.</p>
                            ) : (
                                <div className="chart-row">
                                    <div style={{ flex: '0 0 220px' }}>
                                        <ResponsiveContainer width="100%" height={220}>
                                            <PieChart>
                                                <Pie data={budgetData} cx="50%" cy="50%" innerRadius={45} outerRadius={80} paddingAngle={3} dataKey="value">
                                                    {budgetData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                                                </Pie>
                                                <Tooltip content={<DollarTooltip />} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="budget-legend">
                                        {budgetData.map((d, i) => (
                                            <div key={d.name} className="budget-legend-item">
                                                <span className="legend-dot" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                                                <span className="legend-label">{d.name}</span>
                                                <span className="legend-value">{formatDollar(d.value)}/mo</span>
                                            </div>
                                        ))}
                                        <div className="budget-legend-item" style={{ borderTop: '1px solid rgba(255,255,255,0.1)', marginTop: 8, paddingTop: 8 }}>
                                            <span className="legend-label" style={{ fontWeight: 700 }}>Total Monthly</span>
                                            <span className="legend-value" style={{ fontWeight: 700 }}>{formatDollar(expenses + Math.max(0, cashFlow.surplus))}/mo</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {profile.healthInsurance === 'parents' && (
                                <div className="alert-box alert-info">
                                    ⚠️ At age 26, you'll need your own health insurance plan. Budget an additional <strong>{formatDollar(250)}–{formatDollar(350)}/mo</strong> starting age 26.
                                </div>
                            )}
                        </section>
                    </div>
                    {debtPayoff && (
                        <div className="bento-3">
                            <section className="dash-section">
                                <h2 className="dash-title">💳 Debt Payoff — {
                                    profile.debtBreakdown === 'credit_card' ? 'Credit Card (24% APR)' :
                                        profile.debtBreakdown === 'car' ? 'Auto Loan (6.5% APR)' :
                                            profile.debtBreakdown === 'mixed' ? 'Mixed Debt (12% blended APR)' :
                                                'Student Loans (5.5% APR)'
                                }</h2>
                                {debtPayoff.neverPaidOff ? (
                                    <div className="alert-box alert-warning">
                                        ⚠️ Your current payment of {formatDollar(debtPayoff.monthlyPayment)}/mo doesn't cover the monthly interest.
                                        Increase payments to at least {formatDollar(Math.ceil((profile.debtAmount! * debtRate / 12) * 1.1))}/mo.
                                    </div>
                                ) : debtData && (
                                    <>
                                        <div className="chart-container">
                                            <ResponsiveContainer width="100%" height={220}>
                                                <BarChart data={debtData.filter(d => d.month > 0)} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                                                    <XAxis dataKey="label" tick={{ fill: COLORS.muted, fontSize: 11 }} />
                                                    <YAxis tickFormatter={yAxisDollar} tick={{ fill: COLORS.muted, fontSize: 11 }} width={55} />
                                                    <Tooltip content={<DollarTooltip />} />
                                                    <Legend verticalAlign="top" height={30} wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
                                                    <Bar dataKey="Interest" name="Interest" stackId="pay" fill={COLORS.pink} />
                                                    <Bar dataKey="Principal" name="Principal" stackId="pay" fill={COLORS.teal} radius={[4, 4, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </div>
                                        <p className="dash-source">
                                            Debt-free in <strong>{debtPayoff.payoffMonth < 12
                                                ? `${debtPayoff.payoffMonth} month${debtPayoff.payoffMonth !== 1 ? 's' : ''}`
                                                : `${(debtPayoff.payoffMonth / 12).toFixed(1)} years`}</strong> ·
                                            Total interest: {formatDollar(debtPayoff.totalInterest)} ·
                                            Payment: {formatDollar(debtPayoff.monthlyPayment)}/mo
                                            {profile.debtBreakdown === 'credit_card' && (
                                                <> · <strong style={{ color: COLORS.red }}>⚠️ Credit card rates are 4× student loan rates — prioritize this debt!</strong></>
                                            )}
                                        </p>
                                    </>
                                )}
                            </section>
                        </div>
                    )}

                    {/* ══ ROW 10: MILESTONES (full width) ══ */}
                    <div className="bento-6">
                        <section className="dash-section">
                            <h2 className="dash-title">🏁 Milestone Timeline</h2>
                            {milestones.timeline.length > 0 ? (
                                <div className="milestone-list">
                                    {milestones.timeline.map((m, i) => (
                                        <div key={i} className="milestone-card">
                                            <div className="milestone-month">{m.month < 12
                                                ? `${m.month} month${m.month !== 1 ? 's' : ''}`
                                                : `~${(m.month / 12).toFixed(1)} years`}</div>
                                            <div className="milestone-label">{m.label}</div>
                                            {m.value > 0 && <div className="milestone-value">{formatDollar(m.value)}</div>}
                                        </div>
                                    ))}
                                    {profile.kidsTimeline === '2to3' && (
                                        <div className="milestone-card milestone-life-event">
                                            <div className="milestone-month">~2-3 years</div>
                                            <div className="milestone-label">👶 First child (estimated +$1,400/mo)</div>
                                            <div className="milestone-value">{formatDollar(17000)}/yr</div>
                                        </div>
                                    )}
                                    {profile.kidsTimeline === '5plus' && (
                                        <div className="milestone-card milestone-life-event">
                                            <div className="milestone-month">~5+ years</div>
                                            <div className="milestone-label">👶 First child (estimated +$1,400/mo)</div>
                                            <div className="milestone-value">{formatDollar(17000)}/yr</div>
                                        </div>
                                    )}
                                    {profile.healthInsurance === 'parents' && (profile.age ?? 22) < 26 && (
                                        <div className="milestone-card milestone-life-event">
                                            <div className="milestone-month">Age 26</div>
                                            <div className="milestone-label">🏥 Insurance: Parents' plan ends</div>
                                            <div className="milestone-value">+{formatDollar(250)}/mo</div>
                                        </div>
                                    )}
                                    {profile.homeTimeline === 'within5' && (
                                        <div className="milestone-card milestone-life-event">
                                            <div className="milestone-month">~3-5 years</div>
                                            <div className="milestone-label">🏠 Home purchase target</div>
                                            <div className="milestone-value">{formatDollar(60000)} down</div>
                                        </div>
                                    )}
                                    {profile.shortTermGoal === 'wedding' && (
                                        <div className="milestone-card milestone-life-event">
                                            <div className="milestone-month">~2-3 years</div>
                                            <div className="milestone-label">💍 Wedding fund target</div>
                                            <div className="milestone-value">{formatDollar(30000)}</div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="dash-muted">Add salary and expense data to see milestones.</p>
                            )}
                        </section>
                    </div>

                    {/* ══ ROW 11: WHAT-IF SLIDERS (full width) ══ */}
                    <div className="bento-6">
                        <WhatIfPanel
                            profile={profile}
                            cashFlow={cashFlow}
                            formatDollar={formatDollar}
                        />
                    </div>

                    {/* ══ ROW 12: PORTFOLIO ALLOCATION (full width) ══ */}
                    <div className="bento-6">
                        <PortfolioSection profile={profile} surplus={cashFlow.surplus} />
                    </div>

                    {/* ══ ROW 13: ASK AI CTA ══ */}
                    <div className="bento-6">
                        <section className="dash-section" style={{ textAlign: 'center', padding: '28px 32px' }}>
                            <h2 className="dash-title" style={{ marginBottom: 8 }}>🤖 Have a What-If Question?</h2>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 20, maxWidth: 520, margin: '0 auto 20px' }}>
                                Your AI advisor has access to live market data, tax calculators, housing prices, and salary benchmarks.
                                Ask anything — &ldquo;Should I rent or buy?&rdquo;, &ldquo;What if I negotiate a raise?&rdquo;, &ldquo;How do I pay off debt faster?&rdquo;
                            </p>
                            <button
                                className="hero-cta-primary"
                                style={{ fontSize: 15, padding: '12px 32px' }}
                                onClick={() => navigate('/chat')}
                            >
                                💬 Ask Your AI Advisor
                            </button>
                            <p className="dash-source" style={{ marginTop: 14 }}>Powered by Gemini 2.5 Flash + 9 MCP financial tools.</p>
                        </section>
                    </div>

                </div>
            </div>
        </>
    );
}

// ---- Sub-components ----
function KPI({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
    const color = highlight === 'red' ? '#ff6b6b' : highlight === 'green' ? COLORS.teal : '#ffffff';
    return (
        <div className="kpi-card">
            <span className="kpi-label">{label}</span>
            <span className="kpi-value" style={{ color }}>{value}</span>
        </div>
    );
}

function buildDebtCurve(principal: number, rate: number, payment: number, months: number) {
    const r = rate / 12;
    let remaining = principal;
    return Array.from({ length: Math.min(months + 1, 601) }, (_, m) => {
        let intPaid = 0;
        let princPaid = 0;
        if (m > 0) {
            intPaid = remaining * r;
            princPaid = Math.min(Math.max(payment - intPaid, 0), remaining);
            remaining = Math.max(0, remaining - princPaid);
        }
        return {
            month: m,
            label: m < 12 ? `${m}mo` : `Y${(m / 12).toFixed(1)}`,
            Remaining: Math.round(remaining),
            Principal: Math.round(princPaid),
            Interest: Math.round(intPaid),
        };
    });
}

// ---- What-If Sliders ----
function WhatIfPanel({ profile, cashFlow, formatDollar: fmt }: {
    profile: UserProfile; cashFlow: CashFlow; formatDollar: (n: number) => string;
}) {
    const baseSalary = profile.salary ?? 65000;
    const [salaryAdj, setSalaryAdj] = useState(0);
    const [savingsAdj, setSavingsAdj] = useState(Math.round(cashFlow.savingsRate * 100));
    const [riskAdj, setRiskAdj] = useState(profile.riskProfile === 'aggressive' ? 2 : profile.riskProfile === 'conservative' ? 0 : 1);

    const adjSalary = Math.round(baseSalary * (1 + salaryAdj / 100));
    const riskMap = ['conservative', 'moderate', 'aggressive'] as const;
    const adjRisk = riskMap[riskAdj];
    const returnMap = { conservative: 5.5, moderate: 7, aggressive: 9 };

    // Projected 10-year net worth with adjustments
    const baseProjection = useMemo(() => {
        const years = 10;
        const annual = baseSalary;
        const rate = returnMap[profile.riskProfile ?? 'moderate'] / 100;
        const savings = cashFlow.savingsRate;
        const monthlyInvest = (annual / 12) * (1 - estimateEffectiveTaxRate(annual)) * savings;
        return Math.round(monthlyInvest * 12 * ((Math.pow(1 + rate, years) - 1) / rate));
    }, [baseSalary, cashFlow.savingsRate, profile.riskProfile]);

    const adjProjection = useMemo(() => {
        const years = 10;
        const rate = returnMap[adjRisk] / 100;
        const adjTakeHome = (adjSalary / 12) * (1 - estimateEffectiveTaxRate(adjSalary));
        const monthlyInvest = adjTakeHome * (savingsAdj / 100);
        return Math.round(monthlyInvest * 12 * ((Math.pow(1 + rate, years) - 1) / rate));
    }, [adjSalary, savingsAdj, adjRisk]);

    const diff = adjProjection - baseProjection;

    return (
        <section className="dash-section">
            <h2 className="dash-title">🎛️ What-If Scenario Planner</h2>
            <div className="whatif-panel">
                <div className="whatif-slider-row">
                    <span className="whatif-label">Salary</span>
                    <input type="range" className="whatif-slider" min={-30} max={50} value={salaryAdj}
                        onChange={e => setSalaryAdj(Number(e.target.value))} />
                    <span className="whatif-value">{fmt(adjSalary)}/yr {salaryAdj > 0 ? `(+${salaryAdj}%)` : salaryAdj < 0 ? `(${salaryAdj}%)` : ''}</span>
                </div>
                <div className="whatif-slider-row">
                    <span className="whatif-label">Savings Rate</span>
                    <input type="range" className="whatif-slider" min={0} max={50} value={savingsAdj}
                        onChange={e => setSavingsAdj(Number(e.target.value))} />
                    <span className="whatif-value">{savingsAdj}%</span>
                </div>
                <div className="whatif-slider-row">
                    <span className="whatif-label">Risk Profile</span>
                    <input type="range" className="whatif-slider" min={0} max={2} step={1} value={riskAdj}
                        onChange={e => setRiskAdj(Number(e.target.value))} />
                    <span className="whatif-value">{['🛡️ Conservative', '⚖️ Moderate', '🚀 Aggressive'][riskAdj]} ({returnMap[adjRisk]}%)</span>
                </div>
            </div>
            <div className="kpi-row" style={{ marginTop: 16 }}>
                <KPI label="Current 10yr Projection" value={fmt(baseProjection)} />
                <KPI label="What-If 10yr Projection" value={fmt(adjProjection)} highlight={diff >= 0 ? 'green' : 'red'} />
                <KPI label="Difference" value={`${diff >= 0 ? '+' : ''}${fmt(diff)}`} highlight={diff >= 0 ? 'green' : 'red'} />
            </div>
            <p className="dash-source">Adjust sliders to see how salary, savings rate, and risk profile affect your 10-year investment growth.</p>
        </section>
    );
}

// ---- Portfolio Allocation ----
function PortfolioSection({ profile, surplus }: { profile: UserProfile; surplus: number }) {
    const allocation = useMemo(() => calcPortfolioAllocation(profile, surplus), [profile, surplus]);

    return (
        <section className="dash-section">
            <h2 className="dash-title">📊 Recommended Portfolio Allocation</h2>
            <p style={{ fontSize: 12, color: '#7c6aff', fontWeight: 600, marginBottom: 10, marginTop: -4 }}>
                ✶ AI-generated based on your {profile.riskProfile ?? 'moderate'} risk tolerance
            </p>
            <p className="dash-source" style={{ marginTop: 0, marginBottom: 14, fontStyle: 'normal', color: 'var(--text-secondary)', fontSize: 13 }}>
                How to split your <strong style={{ color: '#00f5c4' }}>{formatDollar(Math.max(0, surplus))}/mo</strong> surplus across accounts:
            </p>
            <div className="portfolio-cards">
                {allocation.map((slice, i) => (
                    <div key={i} className="portfolio-card">
                        <div className="portfolio-card-header">
                            <span>{slice.emoji}</span>
                            <span>{slice.name}</span>
                        </div>
                        <div className="portfolio-pct" style={{ color: slice.color }}>{slice.pct}%</div>
                        <div className="portfolio-amount">{formatDollar(slice.monthlyAmount)}/mo</div>
                        <div className="portfolio-bar">
                            <div className="portfolio-bar-fill" style={{ width: `${slice.pct}%`, background: slice.color }} />
                        </div>
                        <div className="portfolio-amount">{slice.note}</div>
                    </div>
                ))}
            </div>
            <p className="dash-source">
                Allocation follows the priority waterfall: Emergency Fund → Debt → 401(k) Match → Roth IRA → Brokerage → Goals.
                Adjust based on your personal priorities and tax situation.
            </p>
        </section>
    );
}

// ---- Market Banner ----
interface MarketBannerProps {
    marketData: Record<string, unknown> | null;
    loading: boolean;
    lastUpdated: Date | null;
    onRefresh: () => void;
    onAskAI: (q: string) => void;
}
function MarketBanner({ marketData, loading, lastUpdated, onRefresh, onAskAI }: MarketBannerProps) {
    const minutesAgo = lastUpdated
        ? Math.floor((Date.now() - lastUpdated.getTime()) / 60000)
        : null;

    const badges: Array<{ label: string; key: string; suffix?: string; prompt: string }> = [
        { label: 'S&P 500', key: 'sp500', suffix: '', prompt: 'How is the S&P 500 performing right now and what does it mean for my portfolio?' },
        { label: 'Fed Funds', key: 'fedFundsRate', suffix: '%', prompt: 'What is the current Fed Funds Rate and how does it affect savings accounts and loans?' },
        { label: '10-Yr Yield', key: 'tenYearYield', suffix: '%', prompt: 'Explain the current 10-year Treasury yield and its impact on mortgages.' },
        { label: 'HYSA APY', key: 'hysaAvgAPY', suffix: '%', prompt: 'What are the best High Yield Savings Account rates right now?' },
        { label: 'VIX', key: 'vix', suffix: '', prompt: 'What does the current VIX level mean for market volatility and my investments?' },
        { label: 'CPI (YoY)', key: 'inflation', suffix: '%', prompt: 'How does the current CPI inflation rate affect my purchasing power and investments?' },
    ];

    const getValue = (key: string) => {
        if (!marketData) return null;
        const data = marketData as Record<string, unknown>;
        const indicators = (data.marketIndicators as Record<string, unknown>) ?? {};
        // Look at top-level, then .data, then .marketIndicators
        const val = data[key] ?? (data.data as Record<string, unknown>)?.[key] ?? indicators[key] ?? null;
        if (val === null || val === undefined) return null;
        // Handle nested objects like sp500: { level: 5234 }
        if (typeof val === 'object') {
            const nested = (val as Record<string, unknown>).level ?? (val as Record<string, unknown>).value ?? null;
            return nested !== null ? Number(nested) : null;
        }
        // Parse float from strings like "4.25%" or "4.25-4.50%" or "2.8% (CPI YoY)"
        const n = parseFloat(String(val));
        return isNaN(n) ? null : n;
    };

    return (
        <section className="dash-section market-banner-section">
            <div className="market-banner-header">
                <h2 className="dash-title" style={{ marginBottom: 0 }}>📡 Live Market Pulse</h2>
                <div className="market-banner-meta">
                    {minutesAgo !== null && (
                        <span className="market-banner-time">
                            Updated {minutesAgo === 0 ? 'just now' : `${minutesAgo}m ago`}
                        </span>
                    )}
                    <button className="market-refresh-btn" onClick={onRefresh} disabled={loading}>
                        {loading ? '⏳' : '🔄'} Refresh
                    </button>
                </div>
            </div>
            <div className="market-badges-row">
                {badges.map((b) => {
                    const val = getValue(b.key);
                    return (
                        <button
                            key={b.key}
                            className={`market-badge${loading || val === null ? ' market-badge-skeleton' : ''}`}
                            onClick={() => onAskAI(b.prompt)}
                            title="Ask AI about this metric"
                        >
                            <span className="market-badge-label">{b.label}</span>
                            <span className="market-badge-value">
                                {val !== null ? `${val.toLocaleString()}${b.suffix}` : '—'}
                            </span>
                        </button>
                    );
                })}
            </div>
            <p className="dash-source">
                Click any metric to ask AI for context.{' '}
                {marketData
                    ? (marketData as Record<string, unknown>).source === 'Yahoo Finance (live)'
                        ? `Live data via Yahoo Finance · as of ${(marketData as Record<string, unknown>).asOf ?? 'today'}.`
                        : `Reference data as of ${(marketData as Record<string, unknown>).asOf ?? 'Mar 2026'} · add ALPHA_VANTAGE_KEY to .env for live quotes.`
                    : 'Server offline — showing reference data.'}
            </p>
        </section>
    );
}

// ---- Salary Percentile Card ----
interface SalaryPercentileCardProps {
    jobData: Record<string, unknown> | null;
    loading: boolean;
    career: string;
    salary: number;
    city: string;
    onRefresh?: () => void;
}
function SalaryPercentileCard({ jobData, loading, career, salary, city, onRefresh }: SalaryPercentileCardProps) {
    const navigate = useNavigate();
    const percentiles = useMemo(() => {
        if (!jobData) return null;
        const raw = jobData as Record<string, unknown>;
        // Data may be nested under salaryRange (tool response shape) or data or top-level
        const d = (raw.salaryRange as Record<string, unknown>)
            ?? (raw.data as Record<string, unknown>)
            ?? raw;
        const p25 = Number(d.p25 ?? d.percentile_25 ?? 0);
        const p50 = Number(d.median ?? d.p50 ?? d.percentile_50 ?? 0);
        const p75 = Number(d.p75 ?? d.percentile_75 ?? 0);
        const p90 = Number(d.p90 ?? d.percentile_90 ?? 0);
        if (!p25 && !p50) return null;
        return { p25, p50, p75, p90 };
    }, [jobData]);

    const userPct = useMemo(() => {
        if (!percentiles || !salary) return null;
        const { p25, p50, p75, p90 } = percentiles;
        if (salary <= p25) return Math.round((salary / p25) * 25);
        if (salary <= p50) return Math.round(25 + ((salary - p25) / (p50 - p25)) * 25);
        if (salary <= p75) return Math.round(50 + ((salary - p50) / (p75 - p50)) * 25);
        if (salary <= p90) return Math.round(75 + ((salary - p75) / (p90 - p75)) * 15);
        return 95;
    }, [percentiles, salary]);

    const barColor = userPct !== null
        ? userPct < 50 ? '#ff6b6b' : userPct >= 75 ? '#00f5c4' : '#f0c040'
        : '#7c6aff';

    if (loading) {
        return (
            <section className="dash-section">
                <h2 className="dash-title">💼 Salary Market Position</h2>
                <div className="salary-skeleton-bar" />
            </section>
        );
    }

    if (!percentiles) {
        return (
            <section className="dash-section">
                <h2 className="dash-title">💼 Salary Market Position</h2>
                <p className="dash-source">Could not load salary benchmarks for <strong>{career}</strong>. <button className="link-btn" onClick={onRefresh}>Retry</button></p>
            </section>
        );
    }

    const { p25, p50, p75, p90 } = percentiles;
    const trackMax = p90 * 1.05;
    const toX = (v: number) => Math.min(100, (v / trackMax) * 100);

    return (
        <section className="dash-section">
            <h2 className="dash-title">💼 Salary Market Position</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: 13 }}>
                How your <strong style={{ color: '#00f5c4' }}>{formatDollar(salary)}/yr</strong> salary compares to {career} roles{city ? ` in ${city}` : ''} (BLS OES 2024).
            </p>
            <div className="salary-bar-wrap">
                <div className="salary-bar-track">
                    {/* Shaded band P25–P75 */}
                    <div
                        className="salary-band"
                        style={{ left: `${toX(p25)}%`, width: `${toX(p75) - toX(p25)}%` }}
                    />
                    {/* Tick marks */}
                    {[p25, p50, p75, p90].map((v, i) => (
                        <div key={i} className="salary-tick" style={{ left: `${toX(v)}%` }}>
                            <div className="salary-tick-line" />
                            <div className="salary-tick-label">{['P25', 'Med', 'P75', 'P90'][i]}<br />{formatDollar(v)}</div>
                        </div>
                    ))}
                    {/* User dot */}
                    {userPct !== null && (
                        <div
                            className="salary-user-dot"
                            style={{ left: `${toX(salary)}%`, background: barColor }}
                            title={`Your salary: ${formatDollar(salary)}`}
                        />
                    )}
                </div>
            </div>
            <div className="salary-result-row">
                <span style={{ color: barColor, fontWeight: 700, fontSize: 15 }}>
                    {userPct !== null ? `You're at the ${userPct}th percentile` : '—'}
                </span>
                {userPct !== null && userPct < 50 && (
                    <span className="salary-cta">
                        💬 <button className="link-btn" onClick={() => navigate('/chat', { state: { prefill: `How can I negotiate my ${career} salary above the market median of ${formatDollar(p50)}/yr?` } })}>Ask AI how to negotiate above median</button>
                    </span>
                )}
                {userPct !== null && userPct >= 75 && (
                    <span className="salary-cta" style={{ color: '#00f5c4' }}>
                        🏆 Top quartile — maximize your 401(k) and Roth IRA now!
                    </span>
                )}
            </div>
            <p className="dash-source">
                {(jobData as Record<string, unknown>)?._offline
                    ? '⚠️ Server offline — showing BLS estimates (approximate). Start the server for precise data.'
                    : 'Source: BLS Occupational Employment Statistics 2024. P25/Median/P75/P90 shown for your career category.'}
            </p>
        </section>
    );
}

// ---- Tax Bracket Visualizer ----
interface TaxBracketCardProps {
    profile: UserProfile;
    salary: number;
    formatDollar: (n: number) => string;
}
function TaxBracketCard({ profile, salary, formatDollar }: TaxBracketCardProps) {
    // 2025 Federal income tax brackets (single filer)
    const SINGLE_BRACKETS = [
        { rate: 0.10, min: 0, max: 11925, label: '10%' },
        { rate: 0.12, min: 11925, max: 48475, label: '12%' },
        { rate: 0.22, min: 48475, max: 103350, label: '22%' },
        { rate: 0.24, min: 103350, max: 197300, label: '24%' },
        { rate: 0.32, min: 197300, max: 250525, label: '32%' },
        { rate: 0.35, min: 250525, max: 626350, label: '35%' },
        { rate: 0.37, min: 626350, max: Infinity, label: '37%' },
    ];
    const STANDARD_DEDUCTION = 15000; // 2025

    const taxableIncome = Math.max(0, salary - STANDARD_DEDUCTION);
    const noTax = taxableIncome === 0;

    const segments = useMemo(() => {
        const segs: Array<{ rate: number; label: string; dollars: number; color: string }> = [];
        const colors = ['#4ade80', '#a3e635', '#facc15', '#fb923c', '#f87171', '#e879f9', '#818cf8'];
        let remaining = taxableIncome;
        for (let i = 0; i < SINGLE_BRACKETS.length && remaining > 0; i++) {
            const b = SINGLE_BRACKETS[i];
            const width = b.max === Infinity ? remaining : Math.min(remaining, b.max - b.min);
            if (width <= 0) continue;
            segs.push({ rate: b.rate, label: b.label, dollars: width, color: colors[i] });
            remaining -= width;
        }
        return segs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [taxableIncome]);

    const marginalBracket = SINGLE_BRACKETS.find(b => taxableIncome > b.min && taxableIncome <= b.max)
        ?? SINGLE_BRACKETS[SINGLE_BRACKETS.length - 1];

    const totalTax = segments.reduce((sum, s) => sum + s.dollars * s.rate, 0);
    const effectiveRate = taxableIncome > 0 ? (totalTax / taxableIncome) * 100 : 0;
    const totalWidth = taxableIncome;

    // 401k tip: how much to contribute to potentially drop a bracket
    const prevBracket = SINGLE_BRACKETS[SINGLE_BRACKETS.indexOf(marginalBracket) - 1];
    const dropAmount = prevBracket ? Math.ceil(taxableIncome - prevBracket.max) : 0;

    return (
        <section className="dash-section">
            <h2 className="dash-title">🧾 2025 Federal Tax Bracket Breakdown</h2>

            {noTax ? (
                <>
                    <div className="alert-box" style={{ borderColor: 'rgba(0,245,196,0.3)', background: 'rgba(0,245,196,0.08)' }}>
                        🎉 No federal income tax owed! Your {formatDollar(salary)}/yr salary is fully within the ${STANDARD_DEDUCTION.toLocaleString()} standard deduction.
                    </div>
                    <p className="dash-source">2025 IRS Rev. Proc. 2024-61. Single filer standard deduction: ${STANDARD_DEDUCTION.toLocaleString()}.</p>
                </>
            ) : (
                <>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: 13 }}>
                        Your salary of <strong style={{ color: '#00f5c4' }}>{formatDollar(salary)}/yr</strong> minus the ${STANDARD_DEDUCTION.toLocaleString()} standard deduction
                        = <strong style={{ color: '#fff' }}>{formatDollar(taxableIncome)}</strong> taxable income.
                    </p>

            {/* Stacked horizontal bar */}
            <div className="tax-bracket-bar">
                {segments.map((s, i) => (
                    <div
                        key={i}
                        className="bracket-segment"
                        style={{
                            width: `${(s.dollars / totalWidth) * 100}%`,
                            background: s.color,
                        }}
                        title={`${s.label}: ${formatDollar(s.dollars)} taxed at ${s.label}`}
                    >
                        {(s.dollars / totalWidth) > 0.08 && (
                            <span className="bracket-segment-label">{s.label}</span>
                        )}
                    </div>
                ))}
            </div>

            {/* Legend */}
            <div className="bracket-legend">
                {segments.map((s, i) => (
                    <div key={i} className="bracket-legend-item">
                        <span className="bracket-legend-dot" style={{ background: s.color }} />
                        <span>{s.label} bracket: {formatDollar(Math.round(s.dollars * s.rate))} tax on {formatDollar(s.dollars)}</span>
                    </div>
                ))}
            </div>

            <div className="kpi-row" style={{ marginTop: 14 }}>
                <KPI label="Marginal Rate" value={marginalBracket.label} highlight="red" />
                <KPI label="Effective Rate" value={`${effectiveRate.toFixed(1)}%`} />
                <KPI label="Est. Federal Tax" value={formatDollar(Math.round(totalTax))} highlight="red" />
            </div>

            {/* 401k optimization tip */}
            {dropAmount > 0 && dropAmount < 23500 && profile && (
                <div className="alert-box" style={{ marginTop: 14, borderColor: 'rgba(124,106,255,0.4)', background: 'rgba(124,106,255,0.08)' }}>
                    💡 <strong>401(k) Tip:</strong> Contributing {formatDollar(dropAmount)} more per year to your pre-tax 401(k) would drop you into the {prevBracket.label} bracket, saving {formatDollar(Math.round(dropAmount * marginalBracket.rate))} in federal taxes.
                </div>
            )}

            <p className="dash-source">
                2025 IRS Rev. Proc. 2024-61. Single filer brackets. Does not include state income tax, FICA, or AMT.{' '}
                {profile?.healthInsurance === 'marketplace' && 'Marketplace ACA premiums may reduce your AGI if self-employed.'}
            </p>
                </>
            )}
        </section>
    );
}

