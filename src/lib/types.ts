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
    partnerIncome: number;
    kidsTimeline: 'none' | '5plus' | '2to3' | 'already';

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

    // ---- Lifestyle & Expenses ----
    housing: 'roommates' | 'solo_rent' | 'buy';
    homeTarget: number;
    homeTimeline: 'within5' | 'someday' | 'never' | 'already';
    transport: 'car_finance' | 'transit' | 'own_car';
    food: 'strict_groceries' | 'mix' | 'delivery_heavy';
    hobbies: 'tech_gaming' | 'sports_fitness' | 'travel_events' | 'everything';
    conveniences: 'heavy_delivery' | 'basic_subs' | 'lean';
    spendingAwareness: 'tracks' | 'occasional' | 'unaware';

    // ---- Debt & Savings ----
    debtAmount: number;
    debtBreakdown: 'student' | 'credit_card' | 'car' | 'mixed';
    debtPaymentPhase: 'deferment' | 'minimum' | 'accelerated';
    savings: number;
    existingAccounts: 'none' | '401k' | 'ira' | 'brokerage' | 'crypto';
    riskProfile: 'conservative' | 'moderate' | 'aggressive';

    // ---- Goals & Wrap-up ----
    shortTermGoal: 'travel' | 'wedding' | 'house_down' | 'car' | 'none';
    financialLiteracy: 'beginner' | 'basic' | 'savvy' | 'expert';
    emergencyReady: 'cash' | 'card' | 'family';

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
    partnerIncome: 0,
    kidsTimeline: 'none',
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
    housing: 'solo_rent',
    homeTarget: 0,
    homeTimeline: 'someday',
    transport: 'transit',
    food: 'mix',
    hobbies: 'everything',
    conveniences: 'basic_subs',
    spendingAwareness: 'occasional',
    debtAmount: 0,
    debtBreakdown: 'student',
    debtPaymentPhase: 'minimum',
    savings: 0,
    existingAccounts: 'none',
    riskProfile: 'moderate',
    shortTermGoal: 'none',
    financialLiteracy: 'basic',
    emergencyReady: 'cash',
};

export interface ChatMessage {
    id: string;
    role: 'ai' | 'user';
    text: string;
    quickReplies?: string[];
    /** 'gemini' = real AI response, 'template' = server-side fallback */
    source?: 'gemini' | 'template';
}

export type StepId =
    // Personal Info
    | 'intro'
    | 'age_retirement'
    | 'location_current'
    | 'location_move_intent'
    | 'location_destination'
    | 'relationship_status'
    | 'family_planning'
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
    | 'side_income'
    | 'employer_401k'
    | 'employer_benefits'
    | 'health_insurance'
    // Lifestyle & Expenses
    | 'lifestyle_housing'
    | 'homeownership_goals'
    | 'lifestyle_transport'
    | 'lifestyle_food'
    | 'hobbies'
    | 'conveniences'
    | 'spending_awareness'
    // Debt & Savings
    | 'lifestyle_debt'
    | 'debt_breakdown'
    | 'debt_payments'
    | 'investments_savings'
    | 'existing_accounts'
    | 'investments_risk'
    // Goals & Wrap-up
    | 'short_term_goals'
    | 'financial_literacy'
    | 'safety_net'
    | 'done';
