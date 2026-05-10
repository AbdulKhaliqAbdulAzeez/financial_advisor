// ============================================================
//  types.ts — Wealthwise AI V4 core types
// ============================================================

export interface UserProfile {
    // ---- Personal Info ----
    age: number;
    retirementAge: number;
    currentCity: string;
    moveIntent: boolean;
    futureCity: string;
    hasPartner: boolean;
    relationshipStatus?: 'single' | 'dating_separate' | 'engaged' | 'married' | 'domestic_partner' | 'coparent';
    financeMergeLevel?: 'separate' | 'split_bills' | 'mostly_combined' | 'fully_combined';
    marriageTimeline?: 'none' | 'maybe' | '1to2' | '3to5' | 'already';
    partnerIncome: number;
    partnerIncomeConfidence?: 'estimated' | 'known';
    partnerDebtMonthly?: number;
    kidsTimeline: 'none' | '5plus' | '2to3' | 'already';
    dependentsCount?: number;
    childcareMonthly?: number;
    firstChildTimeline?: 'none' | '1to2' | '3to5' | '5plus';
    familySupportMonthly?: number;

    // ---- Career & Income ----
    wentToCollege: boolean;
    pursuingGradSchool: boolean;
    gradLevel: 'masters' | 'doctorate' | 'none';
    career: string;
    salary: number;
    salaryConfirmed: boolean;
    salaryGrowthRate: 'fast' | 'steady' | 'flat';
    sideIncome: number;
    employer401kMatch: number;
    hasSigningBonus: boolean;
    hasRSUs: boolean;
    hasTuitionReimbursement: boolean;
    healthInsurance: 'employer' | 'parents' | 'marketplace' | 'none';

    // ---- Career Path (new questions) ----
    careerTrajectory?: 'management' | 'ic' | 'undecided';
    careerCompanyType?: 'startup' | 'bigtech' | 'government' | 'nonprofit' | 'other';
    remotePreference?: 'remote' | 'hybrid' | 'office';
    commuteMonthly?: number;

    // ---- Career Risk Assessment (Phase 3) ----
    layoffRiskPerception?: 'low' | 'moderate' | 'high';
    industryVolatility?: 'stable' | 'moderate' | 'volatile';
    unemploymentBufferMonths?: number;

    // ---- Side Income Enrichment (Phase 3) ----
    sideIncomeStability?: 'stable' | 'variable' | 'seasonal';

    // ---- Lifestyle & Expenses ----
    housing: 'roommates' | 'solo_rent' | 'buy';
    homeTarget: number;
    homeTimeline: 'within5' | 'someday' | 'never' | 'already';
    housingMonthly?: number;
    utilitiesMonthly?: number;
    internetMonthly?: number;
    parkingMonthly?: number;
    housingMoveRisk?: 'low' | 'medium' | 'high';
    transport: 'car_finance' | 'transit' | 'own_car';
    transportMode?: 'transit' | 'own_paid' | 'finance' | 'lease' | 'company' | 'mixed';
    carPaymentMonthly?: number;
    carInsuranceMonthly?: number;
    fuelMonthly?: number;
    maintenanceMonthly?: number;
    vehicleReplacementCycleYears?: number;
    leaseTermMonths?: number;
    leaseMileageCap?: number;
    food: 'strict_groceries' | 'mix' | 'delivery_heavy';
    hobbies: 'tech_gaming' | 'sports_fitness' | 'travel_events' | 'everything';
    conveniences: 'heavy_delivery' | 'basic_subs' | 'lean';
    spendingAwareness: 'tracks' | 'occasional' | 'unaware';
    budgetingStyle?: 'detailed' | 'loose' | 'balance_check' | 'none';
    eatOutMealsPerWeek?: number;
    subscriptionMonthly?: number;
    impulseSpendFrequency?: 'rare' | 'monthly' | 'weekly';
    annualIrregularCosts?: number;

    // ---- Employer Benefits Enrichment (Phase 3) ----
    vestingScheduleYears?: number;
    healthInsurancePremium?: number;

    // ---- Debt & Savings ----
    debtAmount: number;
    debtBreakdown: 'student' | 'credit_card' | 'car' | 'mixed';
    debtPaymentPhase: 'deferment' | 'minimum' | 'accelerated';
    debtAccounts?: DebtAccount[];
    savings: number;
    existingAccounts: 'none' | '401k' | 'ira' | 'brokerage' | 'crypto';
    riskProfile: 'conservative' | 'moderate' | 'aggressive';

    // ---- Wealth-Building Preferences (Phase 3) ----
    taxStrategyPreference?: 'traditional' | 'roth' | 'balanced' | 'unsure';
    liquidityPreference?: 'max_invest' | 'balanced' | 'cash_heavy';
    autoInvestBehavior?: 'auto' | 'manual' | 'not_yet';

    // ---- Goals & Wrap-up ----
    shortTermGoal: 'travel' | 'wedding' | 'house_down' | 'car' | 'none';
    shortTermGoalAmount?: number;
    financialLiteracy: 'beginner' | 'basic' | 'savvy' | 'expert';
    emergencyReady: 'cash' | 'card' | 'family';
    emergencyFundMonths?: number;
    liquidCash?: number;

    // ---- Personal Info Enrichment (Phase 3) ----
    retirementAgeConfidence?: 'firm' | 'flexible' | 'unsure';
    downPaymentTarget?: number;

    // ---- Derived by brain.ts (not directly asked) ----
    /** Monthly rent estimate from city data + housing choice */
    derivedRent?: number;
    /** Monthly transport cost from city data + transport choice */
    derivedTransportCost?: number;
    /** Monthly grocery/food cost from city data + food choice */
    derivedGroceryCost?: number;
    /** Monthly hobby sinking fund */
    derivedHobbyBudget?: number;
    /** Monthly convenience/subscription spend */
    derivedConvenienceCost?: number;
    /** Monthly health insurance cost */
    derivedHealthInsuranceCost?: number;
    /** Sum of all derived monthly expense line items */
    derivedMonthlyExpenses?: number;
    /** COL multiplier for the effective city (1.0 = national avg) */
    colMultiplier?: number;
}

export const DEFAULT_PROFILE: UserProfile = {
    age: 22,
    retirementAge: 65,
    currentCity: '',
    moveIntent: false,
    futureCity: '',
    hasPartner: false,
    relationshipStatus: 'single',
    financeMergeLevel: 'separate',
    marriageTimeline: 'none',
    partnerIncome: 0,
    partnerIncomeConfidence: 'estimated',
    partnerDebtMonthly: 0,
    kidsTimeline: 'none',
    dependentsCount: 0,
    childcareMonthly: 0,
    firstChildTimeline: 'none',
    familySupportMonthly: 0,
    wentToCollege: true,
    pursuingGradSchool: false,
    gradLevel: 'none',
    career: '',
    salary: 65000,
    salaryConfirmed: false,
    salaryGrowthRate: 'steady',
    sideIncome: 0,
    employer401kMatch: 0,
    hasSigningBonus: false,
    hasRSUs: false,
    hasTuitionReimbursement: false,
    healthInsurance: 'employer',
    commuteMonthly: 0,
    layoffRiskPerception: 'moderate',
    industryVolatility: 'moderate',
    unemploymentBufferMonths: 3,
    sideIncomeStability: 'variable',
    vestingScheduleYears: 0,
    healthInsurancePremium: 0,
    housing: 'solo_rent',
    homeTarget: 0,
    homeTimeline: 'someday',
    housingMonthly: 0,
    utilitiesMonthly: 0,
    internetMonthly: 0,
    parkingMonthly: 0,
    housingMoveRisk: 'low',
    transport: 'transit',
    transportMode: 'transit',
    carPaymentMonthly: 0,
    carInsuranceMonthly: 0,
    fuelMonthly: 0,
    maintenanceMonthly: 0,
    vehicleReplacementCycleYears: 6,
    leaseTermMonths: 0,
    leaseMileageCap: 0,
    food: 'mix',
    hobbies: 'everything',
    conveniences: 'basic_subs',
    spendingAwareness: 'occasional',
    budgetingStyle: 'loose',
    eatOutMealsPerWeek: 0,
    subscriptionMonthly: 0,
    impulseSpendFrequency: 'rare',
    annualIrregularCosts: 0,
    debtAmount: 0,
    debtBreakdown: 'student',
    debtPaymentPhase: 'minimum',
    debtAccounts: [],
    savings: 0,
    existingAccounts: 'none',
    riskProfile: 'moderate',
    taxStrategyPreference: 'unsure',
    liquidityPreference: 'balanced',
    autoInvestBehavior: 'not_yet',
    shortTermGoal: 'none',
    shortTermGoalAmount: 0,
    retirementAgeConfidence: 'flexible',
    downPaymentTarget: 0,
    emergencyFundMonths: 3,
    liquidCash: 0,
    financialLiteracy: 'basic',
    emergencyReady: 'cash',
};

export interface DebtAccount {
    type: 'student' | 'credit_card' | 'car' | 'personal' | 'medical' | 'other';
    balance: number;
    apr: number;
    minimumPayment: number;
    rateType?: 'fixed' | 'variable';
}

export interface ChatMessage {
    id: string;
    role: 'ai' | 'user';
    text: string;
    quickReplies?: string[];
    /** 'gemini' = real AI response, 'template' = server-side fallback */
    source?: 'gemini' | 'template';
    visualization?: ChatVisualization;
    visualizations?: ChatVisualization[];
}

export interface ChatVisualization {
    type: ChatVisualizationType;
}

export type ChatVisualizationType =
    | 'health-score'
    | 'net-worth'
    | 'cash-flow'
    | 'fire-gauge'
    | 'budget'
    | 'timeline'
    | 'debt';

export type StepId =
    // Personal Info
    | 'intro'
    | 'age_retirement'
    | 'location_current'
    | 'location_move_intent'
    | 'location_destination'
    | 'relationship_status'
    | 'relationship_finance_merge'
    | 'relationship_marriage_timeline'
    | 'relationship_partner_income'
    | 'relationship_partner_debt'
    | 'family_planning'
    | 'family_dependents_count'
    | 'family_childcare'
    | 'family_support'
    // Career & Income
    | 'career_college'
    | 'career_grad_school'
    | 'career_field'
    | 'career_salary_confirm'
    | 'career_salary_custom'
    | 'salary_growth'
    | 'career_trajectory'
    | 'career_company_type'
    | 'career_remote'
    | 'career_layoff_risk'
    | 'career_industry_volatility'
    | 'career_unemployment_buffer'
    | 'side_income'
    | 'employer_401k'
    | 'employer_benefits'
    | 'health_insurance'
    // Lifestyle & Expenses
    | 'lifestyle_housing'
    | 'homeownership_goals'
    | 'housing_monthly_amount'
    | 'housing_utilities'
    | 'housing_move_risk'
    | 'lifestyle_transport'
    | 'transport_vehicle_payment'
    | 'transport_running_costs'
    | 'transport_lease_details'
    | 'transport_replacement_cycle'
    | 'lifestyle_food'
    | 'hobbies'
    | 'conveniences'
    | 'spending_awareness'
    | 'spending_budgeting_style'
    | 'spending_dining_frequency'
    | 'spending_subscription_amount'
    | 'spending_impulse_frequency'
    | 'spending_irregular_costs'
    // Debt & Savings
    | 'lifestyle_debt'
    | 'debt_breakdown'
    | 'debt_payments'
    | 'debt_account_details'
    | 'investments_savings'
    | 'existing_accounts'
    | 'investments_risk'
    | 'wealth_tax_strategy'
    | 'wealth_liquidity_pref'
    | 'wealth_auto_invest'
    // Goals & Wrap-up
    | 'short_term_goals'
    | 'financial_literacy'
    | 'safety_net'
    | 'done';
