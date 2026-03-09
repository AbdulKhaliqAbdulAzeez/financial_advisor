// ============================================================
//  projections.ts — Financial Projection Engine
//  Pure math functions: net worth trajectory, debt payoff,
//  cash flow, milestones. No side effects.
// ============================================================

import type { UserProfile } from './types';

// ---- Types ----

export interface MonthSnapshot {
    month: number;
    netWorth: number;
    totalSaved: number;      // cumulative cash saved (HYSA)
    totalInvested: number;   // cumulative invested (brokerage)
    debtRemaining: number;
    investmentGrowth: number; // cumulative compound returns
}

export interface DebtPayoff {
    payoffMonth: number;  // 0 if no debt, Infinity if never paid off
    totalPaid: number;
    totalInterest: number;
    monthlyPayment: number;
    neverPaidOff: boolean;
}

export interface CashFlow {
    grossMonthly: number;
    netMonthly: number;
    expenses: number;
    surplus: number;        // net - expenses (can be negative)
    savingsRate: number;    // surplus / net (capped 0–1)
    isNegative: boolean;    // true if surplus < 0
    effectiveTaxRate: number;
}

export interface MilestoneEntry {
    month: number;
    label: string;
    value: number;
}

export interface Milestones {
    emergencyFundMonth: number;
    debtFreeMonth: number;
    hundredKMonth: number;
    timeline: MilestoneEntry[];
}

// ---- Growth rates by risk profile (annual) ----

const ANNUAL_RETURN: Record<string, number> = {
    conservative: 0.055,
    moderate: 0.07,
    aggressive: 0.09,
};

const SALARY_GROWTH_ANNUAL = 0.03; // 3% avg annual raises
const EXPENSE_INFLATION_ANNUAL = 0.025; // 2.5% annual expense inflation
const HYSA_APY = 0.045;            // high-yield savings rate

// ---- Core: Net Worth Trajectory ----

/**
 * Projects month-by-month net worth over `years`.
 * Returns an array of (years * 12 + 1) snapshots (month 0 = starting state).
 *
 * Logic:
 *  1. Monthly take-home = salary × (1 – effectiveTaxRate) / 12
 *  2. Surplus = take-home – expenses – debt payment
 *  3. Phase 1 (emergency fund): surplus → HYSA until 3× expenses saved
 *  4. Phase 2 (investing):      surplus → brokerage, compounding monthly
 *  5. Salary grows 3%/yr. Expenses grow 2.5%/yr (inflation). Investment returns compound monthly.
 */
export function projectNetWorth(profile: UserProfile, years: number): MonthSnapshot[] {
    const salary = profile.salary ?? 0;
    const baseExpenses = profile.derivedMonthlyExpenses ?? 0;
    const startingSavings = profile.savings ?? 0;
    const debtPrincipal = profile.debtAmount ?? 0;
    const risk = profile.riskProfile ?? 'moderate';
    const annualReturn = ANNUAL_RETURN[risk] ?? 0.07;
    const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
    const monthlyHYSA = Math.pow(1 + HYSA_APY, 1 / 12) - 1;

    // Estimate a combined federal+state+FICA effective rate
    const effectiveTaxRate = estimateEffectiveTaxRate(salary);

    // Debt monthly payment: standard 10-year amortization at 5.5%
    const debtRate = 0.055;
    let debtMonthly = 0;
    if (debtPrincipal > 0) {
        const r = debtRate / 12;
        debtMonthly = Math.round((debtPrincipal * r) / (1 - Math.pow(1 + r, -120)));
    }

    const emergencyGoal = baseExpenses * 3;
    const totalMonths = years * 12;
    const snapshots: MonthSnapshot[] = [];

    let currentSalary = salary;
    let currentExpenses = baseExpenses;
    let cashSaved = startingSavings;
    let invested = 0;
    let investmentGrowth = 0;
    let debtRemaining = debtPrincipal;

    // Month 0 snapshot
    snapshots.push({
        month: 0,
        netWorth: cashSaved - debtRemaining,
        totalSaved: cashSaved,
        totalInvested: 0,
        debtRemaining,
        investmentGrowth: 0,
    });

    for (let m = 1; m <= totalMonths; m++) {
        // Annual salary bump
        if (m > 1 && m % 12 === 1) {
            currentSalary *= (1 + SALARY_GROWTH_ANNUAL);
            currentExpenses *= (1 + EXPENSE_INFLATION_ANNUAL);
        }

        const monthlyGross = currentSalary / 12;
        const monthlyNet = monthlyGross * (1 - effectiveTaxRate);

        // Debt payment
        let debtPay = 0;
        if (debtRemaining > 0) {
            const interest = debtRemaining * (debtRate / 12);
            debtPay = Math.min(debtMonthly, debtRemaining + interest);
            debtRemaining = Math.max(0, debtRemaining + interest - debtPay);
        }

        const surplus = monthlyNet - currentExpenses - debtPay;

        // Grow existing HYSA savings
        cashSaved += cashSaved * monthlyHYSA;

        // Grow existing investments
        const returnThisMonth = invested * monthlyReturn;
        invested += returnThisMonth;
        investmentGrowth += returnThisMonth;

        // Allocate surplus
        if (surplus > 0) {
            if (cashSaved < emergencyGoal) {
                // Phase 1: fill emergency fund
                const toHYSA = Math.min(surplus, emergencyGoal - cashSaved);
                cashSaved += toHYSA;
                const toInvest = surplus - toHYSA;
                if (toInvest > 0) invested += toInvest;
            } else {
                // Phase 2: all surplus → investments
                invested += surplus;
            }
        } else {
            // Negative surplus: draw from savings
            cashSaved += surplus; // surplus is negative
            if (cashSaved < 0) {
                // Savings exhausted, debt grows conceptually
                cashSaved = 0;
            }
        }

        snapshots.push({
            month: m,
            netWorth: cashSaved + invested - debtRemaining,
            totalSaved: Math.round(cashSaved),
            totalInvested: Math.round(invested),
            debtRemaining: Math.round(debtRemaining * 100) / 100,
            investmentGrowth: Math.round(investmentGrowth),
        });
    }

    return snapshots;
}

// ---- Debt Payoff Calculator ----

export function calcDebtPayoff(
    principal: number,
    annualRate: number,
    monthlyPayment: number
): DebtPayoff {
    if (principal <= 0) {
        return { payoffMonth: 0, totalPaid: 0, totalInterest: 0, monthlyPayment: 0, neverPaidOff: false };
    }

    const monthlyRate = annualRate / 12;
    let remaining = principal;
    let totalPaid = 0;
    let month = 0;
    const maxMonths = 600; // 50 years cap

    // Check if payment can cover interest
    const firstInterest = remaining * monthlyRate;
    if (monthlyPayment <= firstInterest) {
        return {
            payoffMonth: Infinity,
            totalPaid: Infinity,
            totalInterest: Infinity,
            monthlyPayment,
            neverPaidOff: true,
        };
    }

    while (remaining > 0 && month < maxMonths) {
        month++;
        const interest = remaining * monthlyRate;
        const payment = Math.min(monthlyPayment, remaining + interest);
        remaining = remaining + interest - payment;
        totalPaid += payment;

        if (remaining < 0.01) {
            remaining = 0;
        }
    }

    return {
        payoffMonth: month,
        totalPaid: Math.round(totalPaid * 100) / 100,
        totalInterest: Math.round((totalPaid - principal) * 100) / 100,
        monthlyPayment,
        neverPaidOff: remaining > 0,
    };
}

// ---- Monthly Cash Flow ----

export function calcMonthlyCashFlow(
    annualSalary: number,
    effectiveTaxRate: number,
    monthlyExpenses: number
): CashFlow {
    const grossMonthly = annualSalary / 12;
    const netMonthly = grossMonthly * (1 - effectiveTaxRate);
    const surplus = netMonthly - monthlyExpenses;
    const savingsRate = netMonthly > 0 ? Math.max(0, Math.min(1, surplus / netMonthly)) : 0;

    return {
        grossMonthly: Math.round(grossMonthly),
        netMonthly: Math.round(netMonthly),
        expenses: monthlyExpenses,
        surplus: Math.round(surplus),
        savingsRate: Math.round(savingsRate * 1000) / 1000,
        isNegative: surplus < 0,
        effectiveTaxRate,
    };
}

// ---- Emergency Fund Goal ----

export function calcEmergencyFundGoal(monthlyExpenses: number): number {
    return monthlyExpenses * 3;
}

// ---- Milestones ----

export function calcMilestones(profile: UserProfile): Milestones {
    // Use runProjection (same engine as Monte Carlo) so milestones and chart are consistent
    const meanReturn = ANNUAL_RETURN[profile.riskProfile ?? 'moderate'] ?? 0.07;
    const trajectory = runProjection(profile, 40, meanReturn); // 40-year projection
    const expenses = profile.derivedMonthlyExpenses ?? 0;
    const emergencyGoal = expenses * 3;
    const hasDebt = (profile.debtAmount ?? 0) > 0;

    let emergencyFundMonth = 0;
    let debtFreeMonth = 0;
    let hundredKMonth = 0;
    const timeline: MilestoneEntry[] = [];

    for (const snap of trajectory) {
        // Emergency fund
        if (emergencyFundMonth === 0 && snap.totalSaved >= emergencyGoal && emergencyGoal > 0) {
            emergencyFundMonth = snap.month;
            timeline.push({
                month: snap.month,
                label: `\u2705 Emergency fund reached ($${Math.round(emergencyGoal).toLocaleString()})`,
                value: emergencyGoal,
            });
        }

        // Debt-free
        if (hasDebt && debtFreeMonth === 0 && snap.debtRemaining <= 0 && snap.month > 0) {
            debtFreeMonth = snap.month;
            timeline.push({
                month: snap.month,
                label: '\ud83c\udf89 Debt-free!',
                value: 0,
            });
        }

        // $100K net worth
        if (hundredKMonth === 0 && snap.netWorth >= 100000) {
            hundredKMonth = snap.month;
            timeline.push({
                month: snap.month,
                label: '\ud83d\udcb0 $100K net worth milestone',
                value: 100000,
            });
        }

        // Once we have all milestones, no need to keep scanning
        if (emergencyFundMonth > 0 && (!hasDebt || debtFreeMonth > 0) && hundredKMonth > 0) {
            break;
        }
    }

    // If no debt, mark debtFreeMonth as 0 (already free)
    if (!hasDebt) debtFreeMonth = 0;

    // Sort timeline by month
    timeline.sort((a, b) => a.month - b.month);

    return {
        emergencyFundMonth,
        debtFreeMonth,
        hundredKMonth,
        timeline,
    };
}

// ---- Tax Estimate Helper (exported for Dashboard use — Phase 4.2) ----

// 2025 federal tax brackets (single filer, IRS Rev. Proc. 2024-61)
const FEDERAL_BRACKETS_2025 = [
    { limit: 11_925,  rate: 0.10 },
    { limit: 48_475,  rate: 0.12 },
    { limit: 103_350, rate: 0.22 },
    { limit: 197_300, rate: 0.24 },
    { limit: 250_525, rate: 0.32 },
    { limit: 626_350, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
];
const STANDARD_DEDUCTION_2025 = 15_000;
const SS_WAGE_BASE_2025 = 176_100; // Social Security wage base

/**
 * Computes an approximate combined effective tax rate:
 *   Federal income tax (2025 brackets, standard deduction)
 * + FICA: SS at 6.2% capped at $176,100 wage base + Medicare at 1.45% uncapped
 * + State average (4%)
 */
export function estimateEffectiveTaxRate(annualIncome: number): number {
    if (annualIncome <= 0) return 0;

    // FICA: SS capped at SS_WAGE_BASE_2025; Medicare uncapped
    const ficaBase = Math.min(annualIncome, SS_WAGE_BASE_2025);
    const fica = ficaBase * 0.062 + annualIncome * 0.0145;

    // Federal progressive tax on taxable income
    const taxableIncome = Math.max(0, annualIncome - STANDARD_DEDUCTION_2025);
    let federalTax = 0;
    let prev = 0;
    for (const { limit, rate } of FEDERAL_BRACKETS_2025) {
        if (taxableIncome <= prev) break;
        federalTax += (Math.min(taxableIncome, limit) - prev) * rate;
        prev = limit;
    }

    const stateAvg = 0.04;
    return Math.min((fica + federalTax) / annualIncome + stateAvg, 0.50);
}

// ============================================================
//  Phase 2.1 — Promotion Bump Logic
// ============================================================

/** Career fields that see significant title-jump salary increases */
const HIGH_GROWTH_CAREERS = [
    'software', 'engineer', 'developer', 'data', 'machine learning',
    'finance', 'investment', 'consulting', 'law', 'medicine', 'physician',
    'nurse practitioner', 'pharmacist', 'product manager', 'marketing manager',
];

/**
 * Returns true if the career field is known for large promotion jumps.
 * Used to apply a +15% bump at months 36 and 84.
 */
export function isHighGrowthCareer(career: string): boolean {
    const lower = (career ?? '').toLowerCase();
    return HIGH_GROWTH_CAREERS.some(kw => lower.includes(kw));
}

/**
 * Returns a salary multiplier for a given month, accounting for
 * standard 3%/yr growth + promotion bumps at months 36 and 84
 * for high-growth career fields.
 */
export function getPromotionMultiplier(month: number, career: string, baseMultiplier: number): number {
    let mult = baseMultiplier;
    if (isHighGrowthCareer(career)) {
        if (month === 37) mult *= 1.15; // Junior → Mid promotion ~year 3
        if (month === 85) mult *= 1.15; // Mid → Senior promotion ~year 7
    }
    return mult;
}

// ============================================================
//  Phase 2.2 — Monte Carlo Simulation
// ============================================================

export interface MonteCarloResult {
    /** Month index */
    month: number;
    /** P10 = poor market year (10th percentile) */
    p10: number;
    /** P50 = average market (50th percentile / median) */
    p50: number;
    /** P90 = great market year (90th percentile) */
    p90: number;
}

const VOLATILITY: Record<string, number> = {
    conservative: 0.06,  // bonds: low volatility
    moderate: 0.15,  // balanced: moderate volatility
    aggressive: 0.20,  // equities: high volatility
};

/**
 * Runs a simplified scenario model using three deterministic annual
 * return rates (P10 / P50 / P90).
 *
 * Uses the log-normal CAGR equivalence: for a geometric Brownian motion
 * model where log-returns are i.i.d. Normal(μ, σ²), the P10 compound
 * annual growth rate over T years is:
 *
 *   CAGR_P10 = exp(μ - 1.282 × σ / √T) − 1 ≈ μ − 1.282 × (σ / √T)
 *
 * σ/√T is correct here — it converts the terminal-wealth percentile
 * (which spreads as σ√T in log space) back to an equivalent annual rate.
 * The fan still visually widens in dollar terms because of compounding.
 */
export function projectNetWorthMonteCarlo(
    profile: UserProfile,
    years: number,
): MonteCarloResult[] {
    const risk = profile.riskProfile ?? 'moderate';
    const meanReturn = ANNUAL_RETURN[risk] ?? 0.07;
    const sigma = VOLATILITY[risk] ?? 0.15;
    const Z = 1.282; // 90th percentile z-score

    // Horizon-adjusted volatility: longer horizons → tighter band
    const horizonSigma = sigma / Math.sqrt(Math.max(1, years));

    const r10 = Math.max(0.001, meanReturn - Z * horizonSigma); // P10: poor sequence
    const r50 = meanReturn;                                      // P50: average
    const r90 = meanReturn + Z * horizonSigma;                   // P90: great sequence

    function runScenario(annualReturn: number): MonthSnapshot[] {
        return runProjection(profile, years, annualReturn);
    }

    const p10Snaps = runScenario(r10);
    const p50Snaps = runScenario(r50);
    const p90Snaps = runScenario(r90);

    return p50Snaps.map((snap, i) => ({
        month: snap.month,
        p10: Math.round(p10Snaps[i]?.netWorth ?? 0),
        p50: Math.round(snap.netWorth),
        p90: Math.round(p90Snaps[i]?.netWorth ?? 0),
    }));
}

/**
 * Internal helper: run projection with a custom annual return + promotion bumps.
 */
function runProjection(profile: UserProfile, years: number, annualReturn: number): MonthSnapshot[] {
    const salary = profile.salary ?? 0;
    const baseExpenses = profile.derivedMonthlyExpenses ?? 0;
    const startingSavings = profile.savings ?? 0;
    const debtPrincipal = profile.debtAmount ?? 0;
    const career = profile.career ?? '';

    const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
    const monthlyHYSA = Math.pow(1 + HYSA_APY, 1 / 12) - 1;
    const effectiveTaxRate = estimateEffectiveTaxRate(salary);

    const debtRate = 0.055;
    let debtMonthly = 0;
    if (debtPrincipal > 0) {
        const r = debtRate / 12;
        debtMonthly = Math.round((debtPrincipal * r) / (1 - Math.pow(1 + r, -120)));
    }

    const emergencyGoal = baseExpenses * 3;
    const totalMonths = years * 12;
    const snapshots: MonthSnapshot[] = [];

    let salaryMultiplier = 1.0;
    let currentExpenses = baseExpenses;
    let cashSaved = startingSavings;
    let invested = 0;
    let investmentGrowth = 0;
    let debtRemaining = debtPrincipal;

    snapshots.push({
        month: 0, netWorth: cashSaved - debtRemaining,
        totalSaved: cashSaved, totalInvested: 0,
        debtRemaining, investmentGrowth: 0,
    });

    for (let m = 1; m <= totalMonths; m++) {
        // Standard annual 3% raise + expense inflation
        if (m > 1 && m % 12 === 1) {
            salaryMultiplier *= (1 + SALARY_GROWTH_ANNUAL);
            currentExpenses *= (1 + EXPENSE_INFLATION_ANNUAL);
        }

        // Promotion bumps (Phase 2.1)
        salaryMultiplier = getPromotionMultiplier(m, career, salaryMultiplier);

        const currentSalary = salary * salaryMultiplier;
        const monthlyNet = (currentSalary / 12) * (1 - effectiveTaxRate);

        // Debt
        let debtPay = 0;
        if (debtRemaining > 0) {
            const interest = debtRemaining * (debtRate / 12);
            debtPay = Math.min(debtMonthly, debtRemaining + interest);
            debtRemaining = Math.max(0, debtRemaining + interest - debtPay);
        }

        const surplus = monthlyNet - currentExpenses - debtPay;

        cashSaved += cashSaved * monthlyHYSA;
        const returnThisMonth = invested * monthlyReturn;
        invested += returnThisMonth;
        investmentGrowth += returnThisMonth;

        if (surplus > 0) {
            if (cashSaved < emergencyGoal) {
                const toHYSA = Math.min(surplus, emergencyGoal - cashSaved);
                cashSaved += toHYSA;
                const toInvest = surplus - toHYSA;
                if (toInvest > 0) invested += toInvest;
            } else {
                invested += surplus;
            }
        } else {
            cashSaved = Math.max(0, cashSaved + surplus);
        }

        snapshots.push({
            month: m,
            netWorth: cashSaved + invested - debtRemaining,
            totalSaved: Math.round(cashSaved),
            totalInvested: Math.round(invested),
            debtRemaining: Math.round(debtRemaining * 100) / 100,
            investmentGrowth: Math.round(investmentGrowth),
        });
    }
    return snapshots;
}

// ============================================================
//  Phase 4.2 — Action Plan (moved from Dashboard.tsx)
// ============================================================

export interface ActionStep { title: string; detail: string; }

export function buildActionPlan(
    profile: UserProfile,
    cashFlow: CashFlow,
    emergencyGoal: number,
    milestones: Milestones,
    debtPayoff: DebtPayoff | null,
): ActionStep[] {
    const steps: ActionStep[] = [];

    const monthlyTransfer = cashFlow.surplus > 0 ? Math.floor(cashFlow.surplus * 0.5) : 150;
    steps.push({
        title: `Build a $${Math.round(emergencyGoal).toLocaleString()} emergency fund`,
        detail: `Open a High-Yield Savings Account (4–5% APY) and auto-transfer $${monthlyTransfer.toLocaleString()}/mo until you hit 3× monthly expenses.`,
    });

    if (debtPayoff && !debtPayoff.neverPaidOff && debtPayoff.payoffMonth > 0) {
        const payoffLabel = debtPayoff.payoffMonth < 12
            ? `${debtPayoff.payoffMonth} month${debtPayoff.payoffMonth !== 1 ? 's' : ''}`
            : `${(debtPayoff.payoffMonth / 12).toFixed(1)} years`;
        steps.push({
            title: `Pay off $${(profile.debtAmount ?? 0).toLocaleString()} in debt`,
            detail: `At $${debtPayoff.monthlyPayment.toLocaleString()}/mo you'll be debt-free in ${payoffLabel}, paying $${Math.round(debtPayoff.totalInterest).toLocaleString()} in total interest.`,
        });
    } else if (debtPayoff?.neverPaidOff) {
        const minPayment = Math.ceil(((profile.debtAmount ?? 0) * 0.055 / 12) * 1.1);
        steps.push({
            title: '⚠️ Increase your debt payments immediately',
            detail: `Your current payment doesn't cover interest — debt is growing. Raise your payment above $${minPayment.toLocaleString()}/mo.`,
        });
    }

    steps.push({
        title: 'Capture your full 401(k) employer match',
        detail: `If your employer offers a match, contribute at least the minimum to capture it — unmatched contributions are free money you're leaving on the table.`,
    });

    if (cashFlow.surplus > 500) {
        steps.push({
            title: 'Open a Roth IRA',
            detail: `Contribute up to $7,000/year (~$583/mo). At your ${profile.riskProfile ?? 'moderate'} risk profile, this compounds completely tax-free.`,
        });
    }

    if (milestones.hundredKMonth > 0) {
        const yrs = Math.round(milestones.hundredKMonth / 12);
        steps.push({
            title: 'Hit your first $100K net worth',
            detail: `Based on your trajectory you'll reach this milestone in ~${yrs} year${yrs !== 1 ? 's' : ''}. The first $100K is the hardest — after that, compounding does the heavy lifting.`,
        });
    }

    if (isHighGrowthCareer(profile.career ?? '')) {
        steps.push({
            title: '🚀 Negotiate your promotion (Year 3)',
            detail: `In ${profile.career ?? 'your field'}, a title jump at ~3 years can increase your salary 15–25%. Track your wins, update your portfolio, and initiate the conversation before your review cycle.`,
        });
    }

    return steps;
}

// ============================================================
//  V4.5 — New Dashboard Calculators
// ============================================================

// ---- 401(k) Match Growth Calculator ----

export interface Match401kData {
    yearlyContribution: number;
    yearlyMatch: number;
    matchPctLabel: string;
    projected40yr: number;
}

export function calc401kGrowth(profile: UserProfile): Match401kData {
    const salary = profile.salary ?? 65000;
    const matchRate = profile.employer401kMatch ?? 0;
    const risk = profile.riskProfile ?? 'moderate';
    const r = ANNUAL_RETURN[risk] ?? 0.07; // annual investment return
    const g = SALARY_GROWTH_ANNUAL;         // 3% contribution growth (tracks salary)
    const n = Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22));

    // Assume 6% employee contribution if match > 0
    const contributionRate = matchRate > 0 ? 0.06 : 0;
    const yearlyContribution = Math.round(salary * contributionRate);
    const yearlyMatch = Math.round(salary * Math.min(matchRate, contributionRate));

    // Growing annuity FV: contributions grow with salary each year
    //   FV = P × [(1+r)^n − (1+g)^n] / (r − g)   when r ≠ g
    //   FV = P × n × (1+r)^(n−1)                  when r = g (L'Hôpital)
    const totalAnnual = yearlyContribution + yearlyMatch;
    const fv = Math.abs(r - g) < 1e-9
        ? totalAnnual * n * Math.pow(1 + r, n - 1)
        : totalAnnual * (Math.pow(1 + r, n) - Math.pow(1 + g, n)) / (r - g);

    return {
        yearlyContribution,
        yearlyMatch,
        matchPctLabel: `${Math.round(matchRate * 100)}%`,
        projected40yr: Math.round(fv),
    };
}

// ---- Income Growth Trajectory ----

export interface IncomeYearData {
    year: number;
    label: string;
    baseSalary: number;
    sideIncome: number;
    matchValue: number;
    total: number;
}

export function calcIncomeGrowthData(profile: UserProfile): IncomeYearData[] {
    const salary = profile.salary ?? 65000;
    const side = (profile.sideIncome ?? 0) * 12; // annualized
    const matchRate = profile.employer401kMatch ?? 0;
    const growthRate = profile.salaryGrowthRate ?? 'steady';
    const career = profile.career ?? '';
    const years = Math.min(15, Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22)));
    const startAge = profile.age ?? 22;

    const growthMap: Record<string, number> = { fast: 0.08, steady: 0.04, flat: 0.015 };
    const baseGrowth = growthMap[growthRate] ?? 0.04;

    const data: IncomeYearData[] = [];
    let currentSalary = salary;

    for (let y = 0; y <= years; y++) {
        if (y > 0) {
            currentSalary *= (1 + baseGrowth);
            // Promotion bumps for high-growth careers
            if (isHighGrowthCareer(career) && (y === 3 || y === 7)) {
                currentSalary *= 1.15;
            }
        }
        const matchVal = Math.round(currentSalary * Math.min(matchRate, 0.06));
        data.push({
            year: y,
            label: `Age ${startAge + y}`,
            baseSalary: Math.round(currentSalary),
            sideIncome: Math.round(side),
            matchValue: matchVal,
            total: Math.round(currentSalary + side + matchVal),
        });
    }
    return data;
}

// ---- Goal Progress Tracker ----

export interface GoalProgress {
    name: string;
    emoji: string;
    target: number;
    monthlyAllocation: number;
    monthsToGoal: number;
    progressPct: number;
}

export function calcGoalProgress(profile: UserProfile, monthlySurplus: number): GoalProgress[] {
    const goals: GoalProgress[] = [];
    const savingsAvailable = Math.max(0, monthlySurplus);
    const existing = profile.savings ?? 0;

    // Short-term goal
    const goalTargets: Record<string, { name: string; emoji: string; target: number; allocPct: number }> = {
        travel: { name: 'Travel Fund', emoji: '✈️', target: 5000, allocPct: 0.15 },
        wedding: { name: 'Wedding', emoji: '💍', target: 30000, allocPct: 0.25 },
        house_down: { name: 'Down Payment', emoji: '🏠', target: Math.round(300000 * 0.2), allocPct: 0.30 },
        car: { name: 'New Car', emoji: '🚗', target: 15000, allocPct: 0.20 },
    };

    const goalKey = profile.shortTermGoal ?? 'none';
    if (goalKey !== 'none' && goalTargets[goalKey]) {
        const g = goalTargets[goalKey];
        const alloc = Math.round(savingsAvailable * g.allocPct);
        const remaining = Math.max(0, g.target - existing * 0.1); // 10% of savings toward goal
        const months = alloc > 0 ? Math.ceil(remaining / alloc) : Infinity;
        goals.push({
            name: g.name,
            emoji: g.emoji,
            target: g.target,
            monthlyAllocation: alloc,
            monthsToGoal: months,
            progressPct: Math.min(100, Math.round(((g.target - remaining) / g.target) * 100)),
        });
    }

    // Homeownership goal
    if (profile.homeTimeline === 'within5') {
        const homeTarget = 60000; // Rough down payment
        const alloc = Math.round(savingsAvailable * 0.25);
        const months = alloc > 0 ? Math.ceil(homeTarget / alloc) : Infinity;
        goals.push({
            name: 'Home Down Payment',
            emoji: '🏠',
            target: homeTarget,
            monthlyAllocation: alloc,
            monthsToGoal: months,
            progressPct: Math.min(100, Math.round((existing / homeTarget) * 100)),
        });
    }

    return goals;
}

// ---- Debt Breakdown Interest Rates ----

export function getDebtInterestRate(breakdown: string): number {
    switch (breakdown) {
        case 'credit_card': return 0.24;
        case 'car': return 0.065;
        case 'mixed': return 0.12;
        case 'student':
        default: return 0.055;
    }
}
