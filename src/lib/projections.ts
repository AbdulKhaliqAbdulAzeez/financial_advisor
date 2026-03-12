// ============================================================
//  projections.ts — Financial Projection Engine
//  Pure math functions: net worth trajectory, debt payoff,
//  cash flow, milestones. No side effects.
// ============================================================

import type { UserProfile } from './types';
import { getCOLMultiplier, getEffectiveCityData, lookupCity } from './cityData';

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
    confidence?: 'high' | 'medium' | 'low';
    category?: 'financial' | 'life-event' | 'goal';
    icon?: string;
}

export interface Milestones {
    emergencyFundMonth: number;
    debtFreeMonth: number;
    hundredKMonth: number;
    timeline: MilestoneEntry[];
}

// ---- COL-adjusted goal helpers ----

const NATIONAL_MEDIAN_HOME_PRICE = 400_000;
const BASE_WEDDING_COST = 30_000;
const BASE_CHILD_ANNUAL_COST = 17_000;

/** Down payment = 20% of home target or city median home price */
export function getAdjustedHomeDownPayment(profile: UserProfile): number {
    if ((profile.homeTarget ?? 0) > 0) {
        return Math.round((profile.homeTarget * 0.20) / 100) * 100;
    }
    const col = profile.colMultiplier ?? getCOLMultiplier(profile.futureCity || profile.currentCity || '');
    const cityMedianHome = NATIONAL_MEDIAN_HOME_PRICE * col;
    return Math.round((cityMedianHome * 0.20) / 100) * 100;
}

/** Wedding fund scaled by COL multiplier */
export function getAdjustedWeddingFund(profile: UserProfile): number {
    const col = profile.colMultiplier ?? getCOLMultiplier(profile.futureCity || profile.currentCity || '');
    return Math.round((BASE_WEDDING_COST * col) / 100) * 100;
}

/** Annual child cost scaled by COL multiplier */
export function getAdjustedChildCost(profile: UserProfile): number {
    const col = profile.colMultiplier ?? getCOLMultiplier(profile.futureCity || profile.currentCity || '');
    return Math.round((BASE_CHILD_ANNUAL_COST * col) / 100) * 100;
}

// ---- FIRE (Financial Independence, Retire Early) ----

export interface FIREResult {
    fireNumber: number;
    coastFIREAge: number | null;
    yearsToFIRE: number;
    progressPct: number;
    status: 'on-track' | 'behind' | 'ahead';
}

/** Annual expenses × 25 (4% rule) */
export function calcFIRENumber(profile: UserProfile): number {
    const monthlyExpenses = profile.derivedMonthlyExpenses ?? 0;
    return monthlyExpenses * 12 * 25;
}

/**
 * Coast-FIRE age: the age at which current savings, growing at the expected annual return,
 * will reach the FIRE number by retirement age — with no further contributions.
 * Returns null if already past coast-FIRE or if FIRE number is 0.
 */
export function calcCoastFIREAge(profile: UserProfile): number | null {
    const fireNumber = calcFIRENumber(profile);
    if (fireNumber <= 0) return null;

    const currentSavings = profile.savings ?? 0;
    if (currentSavings <= 0) return null;

    const annualReturn = ANNUAL_RETURN[profile.riskProfile ?? 'moderate'] ?? 0.07;
    const currentAge = profile.age ?? 22;
    const retirementAge = profile.retirementAge ?? 65;

    // Find the earliest age where savings * (1+r)^(retirementAge - age) >= fireNumber
    for (let age = currentAge; age <= retirementAge; age++) {
        const yearsToRetire = retirementAge - age;
        const futureValue = currentSavings * Math.pow(1 + annualReturn, yearsToRetire);
        if (futureValue >= fireNumber) return age;
    }
    return null;
}

/**
 * Full FIRE calculation: years to FIRE at current savings rate, progress %, status.
 */
export function calcFIRE(profile: UserProfile, cashFlow: CashFlow): FIREResult {
    const fireNumber = calcFIRENumber(profile);
    const currentSavings = profile.savings ?? 0;
    const progressPct = fireNumber > 0 ? Math.min(100, Math.round((currentSavings / fireNumber) * 100)) : 0;

    if (fireNumber <= 0) {
        return { fireNumber: 0, coastFIREAge: null, yearsToFIRE: 0, progressPct: 0, status: 'on-track' };
    }

    const annualReturn = ANNUAL_RETURN[profile.riskProfile ?? 'moderate'] ?? 0.07;
    const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
    const monthlySavings = Math.max(0, cashFlow.surplus);

    // Simulate month by month to find how many years until netWorth >= fireNumber
    let balance = currentSavings;
    let months = 0;
    const maxMonths = 100 * 12;
    while (balance < fireNumber && months < maxMonths) {
        months++;
        balance = balance * (1 + monthlyReturn) + monthlySavings;
    }

    const yearsToFIRE = months >= maxMonths ? Infinity : Math.round(months / 12);
    const retirementYears = Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22));
    const coastFIREAge = calcCoastFIREAge(profile);

    let status: FIREResult['status'] = 'on-track';
    if (yearsToFIRE < retirementYears * 0.8) status = 'ahead';
    else if (yearsToFIRE > retirementYears * 1.2) status = 'behind';

    return { fireNumber, coastFIREAge, yearsToFIRE, progressPct, status };
}

// ---- Savings Rate Trend (12-month forward projection) ----

export interface SavingsRateTrendPoint {
    month: number;
    savingsRate: number;
}

/**
 * Projects 12-month savings rate trend as expenses inflate.
 * savingsRate = (takeHome - expenses × (1 + inflation)^month) / takeHome
 */
export function calcSavingsRateTrend(profile: UserProfile): SavingsRateTrendPoint[] {
    const expenses = profile.derivedMonthlyExpenses ?? 0;
    const cashFlow = calcCurrentCashFlow(profile);
    const takeHome = cashFlow.netMonthly;
    if (takeHome <= 0) return Array.from({ length: 13 }, (_, i) => ({ month: i, savingsRate: 0 }));

    const monthlyInflation = Math.pow(1 + EXPENSE_INFLATION_ANNUAL, 1 / 12) - 1;
    const points: SavingsRateTrendPoint[] = [];

    for (let m = 0; m <= 12; m++) {
        const inflatedExpenses = expenses * Math.pow(1 + monthlyInflation, m);
        const rate = Math.max(0, Math.min(1, (takeHome - inflatedExpenses) / takeHome));
        points.push({ month: m, savingsRate: Math.round(rate * 1000) / 1000 });
    }
    return points;
}

// ---- Growth rates by risk profile (annual) ----

const ANNUAL_RETURN: Record<string, number> = {
    conservative: 0.055,
    moderate: 0.07,
    aggressive: 0.09,
};

const EXPENSE_INFLATION_ANNUAL = 0.025; // 2.5% annual expense inflation
const HYSA_APY = 0.045;            // high-yield savings rate
const EMPLOYEE_401K_CONTRIBUTION_RATE = 0.06;
const EMPLOYEE_401K_LIMIT_2025 = 23_500;
const DEFERMENT_MONTHS = 12;
const ACCELERATED_DEBT_SURPLUS_SHARE = 0.5;
const CHILDCARE_EARLY_YEARS_MONTHLY = 1_800;
const CHILDCARE_SCHOOL_YEARS_MONTHLY = 950;
const CHILDCARE_YOUNG_ADULT_MONTHLY = 600;
const CHILDCARE_COST_INFLATION_ANNUAL = 0.04;
const CHILDCARE_DURATION_YEARS = 22;
const CHILDCARE_EARLY_YEARS_DURATION = 5;
const CHILDCARE_SCHOOL_YEARS_DURATION = 18;

const STARTING_INVESTED_SHARE: Record<UserProfile['existingAccounts'], number> = {
    none: 0,
    '401k': 0.85,
    ira: 0.80,
    brokerage: 0.75,
    crypto: 0.90,
};

interface AnnualTaxEstimate {
    taxableIncome: number;
    federalTax: number;
    ficaTax: number;
    stateTax: number;
    totalTax: number;
    netIncome: number;
    effectiveTaxRate: number;
    pretaxContribution: number;
}

interface HouseholdIncomeEstimate {
    grossAnnual: number;
    netAnnual: number;
    totalTaxAnnual: number;
    effectiveTaxRate: number;
    employee401kAnnual: number;
    employerMatchAnnual: number;
    sideIncomeAnnual: number;
    partnerIncomeAnnual: number;
}

interface LifestyleCreepConfig {
    creepShare: number;
    maxSavingsRate: number;
}

function getAnnualSalaryGrowthRate(growthRate: UserProfile['salaryGrowthRate'], yearNumber: number): number {
    switch (growthRate) {
        case 'fast':
            return yearNumber <= 5 ? 0.08 : 0.05;
        case 'flat':
            return 0.015;
        case 'steady':
        default:
            return 0.04;
    }
}

function getChildcareStartMonth(kidsTimeline: UserProfile['kidsTimeline']): number | null {
    switch (kidsTimeline) {
        case 'already':
            return 0;
        case '2to3':
            return 30;
        case '5plus':
            return 72;
        case 'none':
        default:
            return null;
    }
}

function getLifestyleCreepConfig(profile: UserProfile): LifestyleCreepConfig {
    let creepShare = 0.32;
    let maxSavingsRate = 0.28;

    switch (profile.spendingAwareness ?? 'occasional') {
        case 'tracks':
            creepShare = 0.18;
            maxSavingsRate = 0.36;
            break;
        case 'unaware':
            creepShare = 0.45;
            maxSavingsRate = 0.20;
            break;
        case 'occasional':
        default:
            creepShare = 0.32;
            maxSavingsRate = 0.28;
            break;
    }

    if ((profile.conveniences ?? 'basic_subs') === 'heavy_delivery') {
        creepShare += 0.05;
        maxSavingsRate -= 0.03;
    }

    if ((profile.conveniences ?? 'basic_subs') === 'lean') {
        creepShare -= 0.04;
        maxSavingsRate += 0.03;
    }

    if ((profile.housing ?? 'solo_rent') === 'buy') {
        creepShare += 0.03;
        maxSavingsRate -= 0.02;
    }

    return {
        creepShare: Math.min(0.55, Math.max(0.12, creepShare)),
        maxSavingsRate: Math.min(0.40, Math.max(0.12, maxSavingsRate)),
    };
}

export function applyChildcareExpenses(profile: UserProfile, month: number): number {
    // If the user explicitly provided their current childcare cost (Phase 2),
    // that's already included in derivedMonthlyExpenses — skip the estimate model.
    if ((profile.childcareMonthly ?? 0) > 0) return 0;

    const startMonth = getChildcareStartMonth(profile.kidsTimeline ?? 'none');
    if (startMonth === null || month < startMonth) return 0;

    const childAgeMonths = month - startMonth;
    if (childAgeMonths >= CHILDCARE_DURATION_YEARS * 12) return 0;

    const childAgeYears = childAgeMonths / 12;
    const inflationMultiplier = Math.pow(1 + CHILDCARE_COST_INFLATION_ANNUAL, childAgeYears);

    let baseMonthlyCost = CHILDCARE_YOUNG_ADULT_MONTHLY;
    if (childAgeMonths < CHILDCARE_EARLY_YEARS_DURATION * 12) {
        baseMonthlyCost = CHILDCARE_EARLY_YEARS_MONTHLY;
    } else if (childAgeMonths < CHILDCARE_SCHOOL_YEARS_DURATION * 12) {
        baseMonthlyCost = CHILDCARE_SCHOOL_YEARS_MONTHLY;
    }

    return baseMonthlyCost * inflationMultiplier;
}

export function applyLifestyleCreep(
    profile: UserProfile,
    baseInflatedExpenses: number,
    startingGrossMonthly: number,
    currentGrossMonthly: number,
    currentNetMonthly: number,
    childcareShock = 0,
): number {
    const { creepShare, maxSavingsRate } = getLifestyleCreepConfig(profile);
    const incomeGrowth = Math.max(0, currentGrossMonthly - startingGrossMonthly);
    let adjustedExpenses = baseInflatedExpenses + childcareShock + incomeGrowth * creepShare;

    if (currentNetMonthly > 0) {
        const targetMaxSurplus = currentNetMonthly * maxSavingsRate;
        const currentSurplus = currentNetMonthly - adjustedExpenses;
        if (currentSurplus > targetMaxSurplus) {
            adjustedExpenses += currentSurplus - targetMaxSurplus;
        }
    }

    return adjustedExpenses;
}

function getStartingBalanceAllocation(profile: UserProfile): { cashSaved: number; invested: number } {
    const startingSavings = Math.max(0, profile.savings ?? 0);
    const investedShare = STARTING_INVESTED_SHARE[profile.existingAccounts ?? 'none'] ?? 0;
    const invested = startingSavings * investedShare;
    return {
        cashSaved: startingSavings - invested,
        invested,
    };
}

function calcFederalIncomeTax(taxableIncome: number): number {
    let federalTax = 0;
    let prev = 0;

    for (const { limit, rate } of FEDERAL_BRACKETS_2025) {
        if (taxableIncome <= prev) break;
        federalTax += (Math.min(taxableIncome, limit) - prev) * rate;
        prev = limit;
    }

    return federalTax;
}

function estimateAnnualNetIncome(annualIncome: number, pretaxContribution = 0): AnnualTaxEstimate {
    if (annualIncome <= 0) {
        return {
            taxableIncome: 0,
            federalTax: 0,
            ficaTax: 0,
            stateTax: 0,
            totalTax: 0,
            netIncome: 0,
            effectiveTaxRate: 0,
            pretaxContribution: 0,
        };
    }

    const safePretaxContribution = Math.max(0, Math.min(annualIncome, pretaxContribution));
    const ficaBase = Math.min(annualIncome, SS_WAGE_BASE_2025);
    const ficaTax = ficaBase * 0.062 + annualIncome * 0.0145;
    const taxableIncome = Math.max(0, annualIncome - safePretaxContribution);
    const federalTaxableIncome = Math.max(0, taxableIncome - STANDARD_DEDUCTION_2025);
    const federalTax = calcFederalIncomeTax(federalTaxableIncome);
    const stateTax = taxableIncome * 0.04;
    const totalTax = federalTax + ficaTax + stateTax;

    return {
        taxableIncome,
        federalTax,
        ficaTax,
        stateTax,
        totalTax,
        netIncome: annualIncome - safePretaxContribution - totalTax,
        effectiveTaxRate: totalTax / annualIncome,
        pretaxContribution: safePretaxContribution,
    };
}

function calcAnnual401kContributions(annualSalary: number, employerMatchRate: number) {
    if (annualSalary <= 0 || employerMatchRate <= 0) {
        return { employeeAnnual: 0, employerAnnual: 0 };
    }

    const employeeAnnual = Math.min(annualSalary * EMPLOYEE_401K_CONTRIBUTION_RATE, EMPLOYEE_401K_LIMIT_2025);
    const achievedContributionRate = annualSalary > 0 ? employeeAnnual / annualSalary : 0;
    const employerAnnual = annualSalary * Math.min(employerMatchRate, achievedContributionRate);

    return { employeeAnnual, employerAnnual };
}

function estimateHouseholdAnnualNetIncome(profile: UserProfile, currentSalaryAnnual: number): HouseholdIncomeEstimate {
    const sideIncomeAnnual = Math.max(0, profile.sideIncome ?? 0) * 12;
    const partnerIncomeAnnual = profile.hasPartner ? Math.max(0, profile.partnerIncome ?? 0) : 0;
    const { employeeAnnual, employerAnnual } = calcAnnual401kContributions(currentSalaryAnnual, profile.employer401kMatch ?? 0);
    const userGrossAnnual = currentSalaryAnnual + sideIncomeAnnual;
    const userEstimate = estimateAnnualNetIncome(userGrossAnnual, employeeAnnual);
    const partnerEstimate = estimateAnnualNetIncome(partnerIncomeAnnual, 0);
    const grossAnnual = userGrossAnnual + partnerIncomeAnnual;
    const totalTaxAnnual = userEstimate.totalTax + partnerEstimate.totalTax;

    return {
        grossAnnual,
        netAnnual: userEstimate.netIncome + partnerEstimate.netIncome,
        totalTaxAnnual,
        effectiveTaxRate: grossAnnual > 0 ? totalTaxAnnual / grossAnnual : 0,
        employee401kAnnual: employeeAnnual,
        employerMatchAnnual: employerAnnual,
        sideIncomeAnnual,
        partnerIncomeAnnual,
    };
}

function getDebtAmortizationMonths(breakdown: UserProfile['debtBreakdown']): number {
    switch (breakdown) {
        case 'car':
            return 60;
        case 'mixed':
            return 84;
        case 'credit_card':
            return 180;
        case 'student':
        default:
            return 120;
    }
}

function calcMinimumDebtPayment(balance: number, annualRate: number, breakdown: UserProfile['debtBreakdown']): number {
    if (balance <= 0) return 0;

    const monthlyRate = annualRate / 12;
    const interest = balance * monthlyRate;

    if (breakdown === 'credit_card') {
        return Math.max(balance * 0.03, interest + balance * 0.01, 25);
    }

    const months = getDebtAmortizationMonths(breakdown);
    if (monthlyRate <= 0) return balance / months;
    return (balance * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
}

function calcDebtPaymentForMonth(
    profile: UserProfile,
    month: number,
    debtRemaining: number,
    monthlyNetBeforeDebt: number,
    monthlyExpenses: number,
): { annualRate: number; interest: number; payment: number } {
    const annualRate = getDebtInterestRate(profile.debtBreakdown ?? 'student');
    if (debtRemaining <= 0) return { annualRate, interest: 0, payment: 0 };

    const monthlyRate = annualRate / 12;
    const interest = debtRemaining * monthlyRate;

    if ((profile.debtPaymentPhase ?? 'minimum') === 'deferment' && month <= DEFERMENT_MONTHS) {
        return { annualRate, interest, payment: 0 };
    }

    let payment = calcMinimumDebtPayment(debtRemaining, annualRate, profile.debtBreakdown ?? 'student');

    if ((profile.debtPaymentPhase ?? 'minimum') === 'accelerated') {
        const preDebtSurplus = Math.max(0, monthlyNetBeforeDebt - monthlyExpenses);
        payment += preDebtSurplus * ACCELERATED_DEBT_SURPLUS_SHARE;
    }

    payment = Math.min(payment, debtRemaining + interest);

    return { annualRate, interest, payment };
}

function buildAnnualSalarySeries(profile: UserProfile, years: number): number[] {
    const baseSalary = profile.salary ?? 0;
    const salaries = [baseSalary];
    let currentSalary = baseSalary;

    for (let year = 1; year <= years; year++) {
        currentSalary *= (1 + getAnnualSalaryGrowthRate(profile.salaryGrowthRate ?? 'steady', year));
        if (isHighGrowthCareer(profile.career ?? '') && (year === 3 || year === 7)) {
            currentSalary *= 1.15;
        }
        salaries.push(currentSalary);
    }

    return salaries;
}

// ---- Core: Net Worth Trajectory ----

/**
 * Projects month-by-month net worth over `years`.
 * Returns an array of (years * 12 + 1) snapshots (month 0 = starting state).
 *
 * Logic:
 *  1. Gross income updates with raises, promotions, side income, and partner income
 *  2. Taxes are recomputed dynamically with current income and pre-tax 401(k) contributions
 *  3. Debt payments adapt to debt type + payment strategy
 *  4. Phase 1 (emergency fund): surplus → HYSA until 3× expenses saved
 *  5. Phase 2 (investing):      surplus + 401(k) contributions/match → investments
 */
export function projectNetWorth(profile: UserProfile, years: number): MonthSnapshot[] {
    const risk = profile.riskProfile ?? 'moderate';
    const annualReturn = ANNUAL_RETURN[risk] ?? 0.07;
    return runScenarioProjection(profile, years, annualReturn);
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

export function calcCurrentCashFlow(profile: UserProfile): CashFlow {
    const expenses = (profile.derivedMonthlyExpenses ?? 0) + applyChildcareExpenses(profile, 0);
    const householdIncome = estimateHouseholdAnnualNetIncome(profile, profile.salary ?? 0);
    const grossMonthly = householdIncome.grossAnnual / 12;
    const netMonthly = householdIncome.netAnnual / 12;
    const surplus = netMonthly - expenses;
    const savingsRate = netMonthly > 0 ? Math.max(0, Math.min(1, surplus / netMonthly)) : 0;

    return {
        grossMonthly: Math.round(grossMonthly),
        netMonthly: Math.round(netMonthly),
        expenses,
        surplus: Math.round(surplus),
        savingsRate: Math.round(savingsRate * 1000) / 1000,
        isNegative: surplus < 0,
        effectiveTaxRate: householdIncome.effectiveTaxRate,
    };
}

// ---- Emergency Fund Goal ----

const EMERGENCY_FUND_MONTHS: Record<string, number> = {
    aggressive: 3,
    moderate: 6,
    conservative: 9,
};

export function calcEmergencyFundGoal(monthlyExpenses: number, riskProfile?: string): number {
    const months = EMERGENCY_FUND_MONTHS[riskProfile ?? 'moderate'] ?? 6;
    return monthlyExpenses * months;
}

// ---- Milestones (enriched with COL, confidence, and category) ----

export function calcMilestones(profile: UserProfile): Milestones {
    const meanReturn = ANNUAL_RETURN[profile.riskProfile ?? 'moderate'] ?? 0.07;
    const years = Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22));
    const trajectory = runScenarioProjection(profile, years, meanReturn);
    const expenses = profile.derivedMonthlyExpenses ?? 0;
    const riskProfile = profile.riskProfile ?? 'moderate';
    const emergencyGoal = calcEmergencyFundGoal(expenses, riskProfile);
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
                label: `Emergency fund fully funded ($${Math.round(emergencyGoal).toLocaleString()})`,
                value: emergencyGoal,
                confidence: 'high',
                category: 'financial',
                icon: '✅',
            });
        }

        // Debt-free
        if (hasDebt && debtFreeMonth === 0 && snap.debtRemaining <= 0 && snap.month > 0) {
            debtFreeMonth = snap.month;
            timeline.push({
                month: snap.month,
                label: 'Debt-free!',
                value: 0,
                confidence: 'high',
                category: 'financial',
                icon: '🎉',
            });
        }

        // $100K net worth
        if (hundredKMonth === 0 && snap.netWorth >= 100_000) {
            hundredKMonth = snap.month;
            timeline.push({
                month: snap.month,
                label: '$100K net worth milestone',
                value: 100_000,
                confidence: 'medium',
                category: 'financial',
                icon: '💰',
            });
        }

        if (emergencyFundMonth > 0 && (!hasDebt || debtFreeMonth > 0) && hundredKMonth > 0) {
            break;
        }
    }

    if (!hasDebt) debtFreeMonth = 0;

    // ── Life-event milestones (COL-adjusted, dynamic) ──

    // Kids
    if (profile.kidsTimeline === '2to3') {
        const childCost = getAdjustedChildCost(profile);
        timeline.push({
            month: 30,
            label: `First child (est. +$${Math.round(childCost / 12).toLocaleString()}/mo)`,
            value: childCost,
            confidence: 'medium',
            category: 'life-event',
            icon: '👶',
        });
    } else if (profile.kidsTimeline === '5plus') {
        const childCost = getAdjustedChildCost(profile);
        timeline.push({
            month: 72,
            label: `First child (est. +$${Math.round(childCost / 12).toLocaleString()}/mo)`,
            value: childCost,
            confidence: 'low',
            category: 'life-event',
            icon: '👶',
        });
    }

    // Age-26 insurance (only for users under 26 on parents' plan)
    if (profile.healthInsurance === 'parents' && (profile.age ?? 22) < 26) {
        const monthsUntil26 = (26 - (profile.age ?? 22)) * 12;
        timeline.push({
            month: monthsUntil26,
            label: "Insurance: Parents' plan ends",
            value: 250,
            confidence: 'high',
            category: 'life-event',
            icon: '🏥',
        });
    }

    // Home purchase — COL-adjusted
    if (profile.homeTimeline === 'within5') {
        const downPayment = getAdjustedHomeDownPayment(profile);
        timeline.push({
            month: 48,
            label: 'Home purchase target',
            value: downPayment,
            confidence: 'medium',
            category: 'goal',
            icon: '🏠',
        });
    }

    // Wedding fund — COL-adjusted
    if (profile.shortTermGoal === 'wedding') {
        const weddingFund = getAdjustedWeddingFund(profile);
        timeline.push({
            month: 30,
            label: 'Wedding fund target',
            value: weddingFund,
            confidence: 'medium',
            category: 'goal',
            icon: '💍',
        });
    }

    // Sort all milestones chronologically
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
 * Computes an approximate combined effective tax rate.
 * When `partnerIncomeAnnual` is provided, the rate is derived from separate
 * user and partner tax estimates so bracket creep stays realistic as household
 * income evolves over time.
 */
export function estimateEffectiveTaxRate(
    annualIncome: number,
    pretaxContribution = 0,
    partnerIncomeAnnual = 0,
): number {
    if (annualIncome <= 0 && partnerIncomeAnnual <= 0) return 0;

    if (partnerIncomeAnnual > 0) {
        const userEstimate = estimateAnnualNetIncome(Math.max(0, annualIncome), pretaxContribution);
        const partnerEstimate = estimateAnnualNetIncome(Math.max(0, partnerIncomeAnnual), 0);
        const grossAnnual = Math.max(0, annualIncome) + Math.max(0, partnerIncomeAnnual);
        if (grossAnnual <= 0) return 0;

        return Math.min((userEstimate.totalTax + partnerEstimate.totalTax) / grossAnnual, 0.50);
    }

    return Math.min(estimateAnnualNetIncome(annualIncome, pretaxContribution).effectiveTaxRate, 0.50);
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
//  Phase 2.2 — Scenario-Based Projection Band
// ============================================================

export interface ScenarioProjectionResult {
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
export function projectNetWorthScenarios(
    profile: UserProfile,
    years: number,
): ScenarioProjectionResult[] {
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
        return runScenarioProjection(profile, years, annualReturn);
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

// Backwards-compatible alias retained for existing callers/tests.
export type MonteCarloResult = ScenarioProjectionResult;
export const projectNetWorthMonteCarlo = projectNetWorthScenarios;

/**
 * Internal helper: run a deterministic scenario projection with a custom annual return.
 */
function runScenarioProjection(profile: UserProfile, years: number, annualReturn: number): MonthSnapshot[] {
    const baseSalary = profile.salary ?? 0;
    const baseExpenses = profile.derivedMonthlyExpenses ?? 0;
    const debtPrincipal = profile.debtAmount ?? 0;
    const career = profile.career ?? '';

    const monthlyReturn = Math.pow(1 + annualReturn, 1 / 12) - 1;
    const monthlyHYSA = Math.pow(1 + HYSA_APY, 1 / 12) - 1;

    const totalMonths = years * 12;
    const snapshots: MonthSnapshot[] = [];
    const startingBalances = getStartingBalanceAllocation(profile);
    const startingHouseholdIncome = estimateHouseholdAnnualNetIncome(profile, baseSalary);
    const startingGrossMonthly = startingHouseholdIncome.grossAnnual / 12;

    let salaryMultiplier = 1.0;
    let inflationAdjustedBaseExpenses = baseExpenses;
    let cashSaved = startingBalances.cashSaved;
    let invested = startingBalances.invested;
    let investmentGrowth = 0;
    let debtRemaining = debtPrincipal;
    let currentSalary = baseSalary;
    let currentHouseholdIncome = startingHouseholdIncome;
    let currentGrossMonthly = currentHouseholdIncome.grossAnnual / 12;
    let currentMonthlyEmployee401k = currentHouseholdIncome.employee401kAnnual / 12;
    let currentMonthlyEmployerMatch = currentHouseholdIncome.employerMatchAnnual / 12;
    let currentEffectiveTaxRate = estimateEffectiveTaxRate(
        currentHouseholdIncome.grossAnnual - currentHouseholdIncome.partnerIncomeAnnual,
        currentHouseholdIncome.employee401kAnnual,
        currentHouseholdIncome.partnerIncomeAnnual,
    );
    let currentNetMonthly = currentGrossMonthly * (1 - currentEffectiveTaxRate) - currentMonthlyEmployee401k;
    let currentExpenses = applyLifestyleCreep(
        profile,
        inflationAdjustedBaseExpenses,
        startingGrossMonthly,
        currentGrossMonthly,
        currentNetMonthly,
        applyChildcareExpenses(profile, 0),
    );

    snapshots.push({
        month: 0,
        netWorth: cashSaved + invested - debtRemaining,
        totalSaved: Math.round(cashSaved),
        totalInvested: Math.round(invested),
        debtRemaining, investmentGrowth: 0,
    });

    for (let m = 1; m <= totalMonths; m++) {
        // Dynamic salary growth + annual expense inflation + yearly tax bracket recalculation.
        if (m > 1 && m % 12 === 1) {
            const yearNumber = Math.floor((m - 1) / 12);
            salaryMultiplier *= (1 + getAnnualSalaryGrowthRate(profile.salaryGrowthRate ?? 'steady', yearNumber));
            inflationAdjustedBaseExpenses *= (1 + EXPENSE_INFLATION_ANNUAL);

            currentSalary = baseSalary * salaryMultiplier;
            currentHouseholdIncome = estimateHouseholdAnnualNetIncome(profile, currentSalary);
            currentGrossMonthly = currentHouseholdIncome.grossAnnual / 12;
            currentMonthlyEmployee401k = currentHouseholdIncome.employee401kAnnual / 12;
            currentMonthlyEmployerMatch = currentHouseholdIncome.employerMatchAnnual / 12;
            currentEffectiveTaxRate = estimateEffectiveTaxRate(
                currentHouseholdIncome.grossAnnual - currentHouseholdIncome.partnerIncomeAnnual,
                currentHouseholdIncome.employee401kAnnual,
                currentHouseholdIncome.partnerIncomeAnnual,
            );
            currentNetMonthly = currentGrossMonthly * (1 - currentEffectiveTaxRate) - currentMonthlyEmployee401k;
        }

        // Promotion bumps
        salaryMultiplier = getPromotionMultiplier(m, career, salaryMultiplier);
        currentSalary = baseSalary * salaryMultiplier;

        // Refresh household taxes whenever a promotion changes annual earnings mid-loop.
        currentHouseholdIncome = estimateHouseholdAnnualNetIncome(profile, currentSalary);
        currentGrossMonthly = currentHouseholdIncome.grossAnnual / 12;
        currentMonthlyEmployee401k = currentHouseholdIncome.employee401kAnnual / 12;
        currentMonthlyEmployerMatch = currentHouseholdIncome.employerMatchAnnual / 12;
        currentEffectiveTaxRate = estimateEffectiveTaxRate(
            currentHouseholdIncome.grossAnnual - currentHouseholdIncome.partnerIncomeAnnual,
            currentHouseholdIncome.employee401kAnnual,
            currentHouseholdIncome.partnerIncomeAnnual,
        );
        currentNetMonthly = currentGrossMonthly * (1 - currentEffectiveTaxRate) - currentMonthlyEmployee401k;

        const childcareShock = applyChildcareExpenses(profile, m);
        currentExpenses = applyLifestyleCreep(
            profile,
            inflationAdjustedBaseExpenses,
            startingGrossMonthly,
            currentGrossMonthly,
            currentNetMonthly,
            childcareShock,
        );
        const currentEmergencyGoal = calcEmergencyFundGoal(currentExpenses, profile.riskProfile);

        const debtPlan = calcDebtPaymentForMonth(profile, m, debtRemaining, currentNetMonthly, currentExpenses);
        const debtPay = Math.min(debtPlan.payment, debtRemaining + debtPlan.interest);

        if (debtRemaining > 0) {
            debtRemaining = Math.max(0, debtRemaining + debtPlan.interest - debtPay);
        }

        const surplus = currentNetMonthly - currentExpenses - debtPay;

        cashSaved += cashSaved * monthlyHYSA;
        const returnThisMonth = invested * monthlyReturn;
        invested += returnThisMonth;
        investmentGrowth += returnThisMonth;
        invested += currentMonthlyEmployee401k + currentMonthlyEmployerMatch;

        if (surplus > 0) {
            if (cashSaved < currentEmergencyGoal) {
                const toHYSA = Math.min(surplus, currentEmergencyGoal - cashSaved);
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
    const n = Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22));
    const salarySeries = buildAnnualSalarySeries(profile, n);
    const currentContribution = calcAnnual401kContributions(salary, matchRate);
    let futureValue = 0;

    for (let year = 0; year < n; year++) {
        futureValue *= (1 + r);
        const annualContribution = calcAnnual401kContributions(salarySeries[year], matchRate);
        futureValue += annualContribution.employeeAnnual + annualContribution.employerAnnual;
    }

    return {
        yearlyContribution: Math.round(currentContribution.employeeAnnual),
        yearlyMatch: Math.round(currentContribution.employerAnnual),
        matchPctLabel: `${Math.round(matchRate * 100)}%`,
        projected40yr: Math.round(futureValue),
    };
}

// ---- Income Growth Trajectory ----

export interface IncomeYearData {
    year: number;
    label: string;
    baseSalary: number;
    sideIncome: number;
    partnerIncome: number;
    matchValue: number;
    total: number;
}

export function calcIncomeGrowthData(profile: UserProfile): IncomeYearData[] {
    const salary = profile.salary ?? 65000;
    const side = (profile.sideIncome ?? 0) * 12; // annualized
    const partner = profile.hasPartner ? (profile.partnerIncome ?? 0) : 0;
    const matchRate = profile.employer401kMatch ?? 0;
    const years = Math.min(15, Math.max(1, (profile.retirementAge ?? 65) - (profile.age ?? 22)));
    const startAge = profile.age ?? 22;
    const salarySeries = buildAnnualSalarySeries(profile, years);
    const calYear = new Date().getFullYear();

    const data: IncomeYearData[] = [];
    for (let y = 0; y <= years; y++) {
        const currentSalary = salarySeries[y] ?? salary;
        const matchVal = Math.round(calcAnnual401kContributions(currentSalary, matchRate).employerAnnual);
        const yr2 = String(calYear + y).slice(-2);
        data.push({
            year: y,
            label: `Age ${startAge + y} '${yr2}`,
            baseSalary: Math.round(currentSalary),
            sideIncome: Math.round(side),
            partnerIncome: Math.round(partner),
            matchValue: matchVal,
            total: Math.round(currentSalary + side + partner + matchVal),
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
