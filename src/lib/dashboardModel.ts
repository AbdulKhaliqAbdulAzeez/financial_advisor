import type { UserProfile } from './types';
import {
    projectNetWorthScenarios,
    calcCurrentCashFlow,
    calcDebtPayoff,
    calcEmergencyFundGoal,
    calcMilestones,
    calcFIRE,
    calcSavingsRateTrend,
    buildActionPlan,
    calc401kGrowth,
    calcIncomeGrowthData,
    getDebtInterestRate,
    type ActionStep,
    type CashFlow,
    type DebtPayoff,
    type FIREResult,
    type IncomeYearData,
    type Match401kData,
    type Milestones,
    type ScenarioProjectionResult,
    type SavingsRateTrendPoint,
} from './projections';

export interface BudgetSlice {
    name: string;
    value: number;
}

export interface NetWorthChartPoint {
    year: number;
    label: string;
    'Best Case': number;
    'Expected': number;
    'Poor Market': number;
    'US Median Peer': number;
}

export interface DashboardProjectionAssumptions {
    startAge: number;
    retirementAge: number;
    projectionYears: number;
    riskLabel: string;
    salaryGrowthLabel: string;
    salaryGrowthDescription: string;
    salaryGrowthProfile: UserProfile['salaryGrowthRate'];
    sideIncomeMonthly: number;
    partnerIncomeAnnual: number;
    employerMatchRate: number;
    expenseInflationAnnual: number;
    debtStrategyLabel: string;
    accountMixLabel: string;
}

export interface SavingsInvestingSummary {
    takeHomeMonthly: number;
    monthlySurplus: number;
    savingsRate: number;
    monthlyExpenses: number;
    budgetedMonthlyTotal: number;
    emergencyFundGoal: number;
}

export interface DashboardProjectionModel {
    assumptions: DashboardProjectionAssumptions;
    cashFlow: CashFlow;
    savingsSummary: SavingsInvestingSummary;
    scenarioProjection: ScenarioProjectionResult[];
    netWorthData: NetWorthChartPoint[];
    milestones: Milestones;
    debtRate: number;
    debtPayoff: DebtPayoff | null;
    emergencyGoal: number;
    match401k: Match401kData;
    incomeData: IncomeYearData[];
    budgetData: BudgetSlice[];
    actionPlan: ActionStep[];
    fire: FIREResult;
    savingsRateTrend: SavingsRateTrendPoint[];
}

const EXPENSE_INFLATION_ANNUAL = 0.025;
const MAX_PIE_SLICES = 6;

const RISK_LABELS: Record<NonNullable<UserProfile['riskProfile']>, string> = {
    conservative: '🛡️ Conservative (5.5%/yr)',
    moderate: '⚖️ Moderate (7%/yr)',
    aggressive: '🚀 Aggressive (9%/yr)',
};

const FED_MEDIAN_NET_WORTH: Record<number, number> = {
    18: 8000,
    20: 10000,
    22: 12000,
    24: 15000,
    25: 22000,
    30: 39000,
    35: 88000,
    40: 135000,
    45: 200000,
    50: 281000,
    55: 350000,
    60: 446000,
    65: 600000,
    70: 550000,
    75: 450000,
};

function getSalaryGrowthDescription(growthRate: UserProfile['salaryGrowthRate']): string {
    switch (growthRate) {
        case 'fast':
            return '8%/yr (years 1-5), then 5%/yr, plus promotion bumps at yr 3 & 7';
        case 'flat':
            return '1.5%/yr (COL adjustments only)';
        case 'steady':
        default:
            return '4%/yr with annual raises';
    }
}

function getSalaryGrowthLabel(growthRate: UserProfile['salaryGrowthRate']): string {
    switch (growthRate) {
        case 'fast':
            return 'Fast 🚀';
        case 'flat':
            return 'Flat 📊';
        case 'steady':
        default:
            return 'Steady 📈';
    }
}

function getDebtStrategyLabel(phase: UserProfile['debtPaymentPhase']): string {
    switch (phase) {
        case 'deferment':
            return 'Deferment';
        case 'accelerated':
            return 'Accelerated payoff';
        case 'minimum':
        default:
            return 'Minimum payments';
    }
}

function getAccountMixLabel(existingAccounts: UserProfile['existingAccounts']): string {
    switch (existingAccounts) {
        case '401k':
            return '401(k)-heavy starting balance';
        case 'ira':
            return 'IRA-heavy starting balance';
        case 'brokerage':
            return 'Brokerage-heavy starting balance';
        case 'crypto':
            return 'High-volatility starting balance';
        case 'none':
        default:
            return 'Cash-heavy starting balance';
    }
}

function getMedianPeerNetWorth(age: number): number {
    const keys = Object.keys(FED_MEDIAN_NET_WORTH).map(Number).sort((a, b) => a - b);
    const lo = keys.filter(k => k <= age).at(-1);
    const hi = keys.filter(k => k > age).at(0);

    if (lo === undefined) return FED_MEDIAN_NET_WORTH[keys[0]];
    if (hi === undefined) return FED_MEDIAN_NET_WORTH[keys[keys.length - 1]];

    const t = (age - lo) / (hi - lo);
    return Math.round(FED_MEDIAN_NET_WORTH[lo] + t * (FED_MEDIAN_NET_WORTH[hi] - FED_MEDIAN_NET_WORTH[lo]));
}

function buildBudgetData(profile: UserProfile, cashFlow: CashFlow): BudgetSlice[] {
    const savingsValue = Math.max(0, cashFlow.surplus);

    // Expense items only — 'Savings' is handled separately so it can never
    // be silently absorbed into the 'Others' collapse bucket.
    const expenseItems: BudgetSlice[] = [
        { name: 'Rent',             value: profile.derivedRent ?? 0 },
        { name: 'Transport',        value: profile.derivedTransportCost ?? 0 },
        { name: 'Food',             value: profile.derivedGroceryCost ?? 0 },
        { name: 'Hobbies',          value: profile.derivedHobbyBudget ?? 0 },
        { name: 'Subscriptions',    value: profile.derivedConvenienceCost ?? 0 },
        { name: 'Health Insurance', value: profile.derivedHealthInsuranceCost ?? 0 },
    ].filter(item => item.value > 0);

    // Reserve one pie slot for Savings when surplus is positive.
    const maxExpSlices = savingsValue > 0 ? MAX_PIE_SLICES - 1 : MAX_PIE_SLICES;

    let result: BudgetSlice[];
    if (expenseItems.length <= maxExpSlices) {
        result = expenseItems;
    } else {
        result = [
            ...expenseItems.slice(0, maxExpSlices - 1),
            {
                name: 'Others',
                value: expenseItems.slice(maxExpSlices - 1).reduce((sum, item) => sum + item.value, 0),
            },
        ];
    }

    // Always append Savings as its own named slice — never merged into Others.
    if (savingsValue > 0) {
        result.push({ name: 'Savings', value: savingsValue });
    }

    return result;
}

export function buildDashboardProjectionModel(profile: UserProfile): DashboardProjectionModel {
    const expenses = profile.derivedMonthlyExpenses ?? 0;
    const startAge = profile.age ?? 22;
    const retirementAge = profile.retirementAge ?? 65;
    const projectionYears = Math.max(1, retirementAge - startAge);
    const riskProfile = profile.riskProfile ?? 'moderate';

    const cashFlow = calcCurrentCashFlow(profile);
    const scenarioProjection = projectNetWorthScenarios(profile, projectionYears);
    const milestones = calcMilestones(profile);
    const debtRate = getDebtInterestRate(profile.debtBreakdown ?? 'student');
    const debtPayoff = (profile.debtAmount ?? 0) > 0
        ? (() => {
            const monthlyRate = debtRate / 12;
            const payment = Math.round(((profile.debtAmount ?? 0) * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -120)));
            return calcDebtPayoff(profile.debtAmount ?? 0, debtRate, payment);
        })()
        : null;
    const emergencyGoal = calcEmergencyFundGoal(expenses, riskProfile);
    const match401k = calc401kGrowth(profile);
    const incomeData = calcIncomeGrowthData(profile);
    const budgetData = buildBudgetData(profile, cashFlow);
    const actionPlan = buildActionPlan(profile, cashFlow, emergencyGoal, milestones, debtPayoff);
    const fire = calcFIRE(profile, cashFlow);
    const savingsRateTrend = calcSavingsRateTrend(profile);

    const tickInterval = projectionYears <= 15 ? 1 : projectionYears <= 30 ? 5 : 10;
    const netWorthData = scenarioProjection
        .filter((_, index) => index % 12 === 0)
        .map(point => {
            const year = Math.floor(point.month / 12);
            return {
                year,
                label: year === 0 ? `Age ${startAge}` : `Age ${startAge + year}`,
                'Best Case': point.p90,
                'Expected': point.p50,
                'Poor Market': point.p10,
                'US Median Peer': getMedianPeerNetWorth(startAge + year),
            };
        })
        .filter((point, index, points) => index === 0 || index === points.length - 1 || point.year % tickInterval === 0);

    return {
        assumptions: {
            startAge,
            retirementAge,
            projectionYears,
            riskLabel: RISK_LABELS[riskProfile],
            salaryGrowthLabel: getSalaryGrowthLabel(profile.salaryGrowthRate ?? 'steady'),
            salaryGrowthDescription: getSalaryGrowthDescription(profile.salaryGrowthRate ?? 'steady'),
            salaryGrowthProfile: profile.salaryGrowthRate ?? 'steady',
            sideIncomeMonthly: Math.max(0, profile.sideIncome ?? 0),
            partnerIncomeAnnual: profile.hasPartner ? Math.max(0, profile.partnerIncome ?? 0) : 0,
            employerMatchRate: Math.max(0, profile.employer401kMatch ?? 0),
            expenseInflationAnnual: EXPENSE_INFLATION_ANNUAL,
            debtStrategyLabel: getDebtStrategyLabel(profile.debtPaymentPhase ?? 'minimum'),
            accountMixLabel: getAccountMixLabel(profile.existingAccounts ?? 'none'),
        },
        cashFlow,
        savingsSummary: {
            takeHomeMonthly: cashFlow.netMonthly,
            monthlySurplus: cashFlow.surplus,
            savingsRate: cashFlow.savingsRate,
            monthlyExpenses: expenses,
            budgetedMonthlyTotal: expenses + Math.max(0, cashFlow.surplus),
            emergencyFundGoal: emergencyGoal,
        },
        scenarioProjection,
        netWorthData,
        milestones,
        debtRate,
        debtPayoff,
        emergencyGoal,
        match401k,
        incomeData,
        budgetData,
        actionPlan,
        fire,
        savingsRateTrend,
    };
}
