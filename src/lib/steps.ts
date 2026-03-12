// ============================================================
//  steps.ts — Branching intake step definitions (V5 — 35 steps)
//  Uses brain.ts for contextual messages and parser.ts for NLP
// ============================================================

import type { UserProfile, StepId, DebtAccount } from './types';
import {
    housingContext, transportContext, salaryWithCOL, commentOnHorizon,
    riskPersonality, debtPaymentEstimate,
    estimateSalary, adjustSalaryForCity, deriveMonthlyExpenses,
} from './brain';
import { getEffectiveCityData } from './cityData';
import {
    extractAgeRange, extractDollar, isNegation,
    formatDollar, normalizeToOption,
} from './parser';

export interface Step {
    id: StepId;
    message: (profile: Partial<UserProfile>) => string;
    quickReplies?: (profile: Partial<UserProfile>) => string[];
    placeholder?: string;
    /** Returns next StepId based on raw input + current profile */
    next: (input: string, profile: Partial<UserProfile>) => StepId;
    /** Returns profile patch from parsed input */
    parse: (input: string, profile: Partial<UserProfile>) => Partial<UserProfile>;
}

/** Generates default debt account(s) from total debt + breakdown type */
function buildDefaultDebtAccounts(debt: number, breakdown: string): DebtAccount[] {
    if (debt <= 0) return [];
    if (breakdown === 'mixed') {
        const studentPortion = Math.round(debt * 0.7);
        const ccPortion = debt - studentPortion;
        return [
            { type: 'student', balance: studentPortion, apr: 0.055, minimumPayment: Math.round((studentPortion * (0.055 / 12)) * 1.02) },
            { type: 'credit_card', balance: ccPortion, apr: 0.22, minimumPayment: Math.max(25, Math.round((ccPortion * (0.22 / 12)) * 1.02)) },
        ];
    }
    const apr = breakdown === 'credit_card' ? 0.22 : breakdown === 'car' ? 0.065 : 0.055;
    const type = breakdown === 'credit_card' ? 'credit_card' as const : breakdown === 'car' ? 'car' as const : 'student' as const;
    return [{ type, balance: debt, apr, minimumPayment: Math.round((debt * (apr / 12)) * 1.02) }];
}

// ============================================================
//  Step Definitions — Grouped by theme
// ============================================================
export const STEPS: Record<StepId, Step> = {

    // ════════════════════════════════════════════════════════════
    //  INTRO
    // ════════════════════════════════════════════════════════════

    intro: {
        id: 'intro',
        message: () =>
            `👋 Welcome to **Wealthwise AI**!\n\nI'm your personal financial strategist. Instead of boring spreadsheets, I'm going to ask you a few questions about the life you want to build after graduation — then I'll project your future net worth.\n\nReady to map it out?`,
        quickReplies: () => [`Let's build my future 🚀`, `I'm ready!`],
        next: () => 'age_retirement',
        parse: () => ({}),
    },

    // ════════════════════════════════════════════════════════════
    //  PERSONAL INFO
    // ════════════════════════════════════════════════════════════

    age_retirement: {
        id: 'age_retirement',
        message: () =>
            `⏳ First — how old are you right now, and at what age would you love to officially **retire** (or at least have the *option* to stop working)?\n\nYou can type both like: **22, retire at 65**`,
        placeholder: 'e.g. 22, retire at 65',
        next: () => 'location_current',
        parse: (input) => {
            const { age, retirementAge } = extractAgeRange(input);
            // Detect confidence from language
            const lower = input.toLowerCase();
            let retirementAgeConfidence: 'firm' | 'flexible' | 'unsure' = 'flexible';
            if (/definitely|exactly|for sure|must|firm|set on/i.test(lower)) retirementAgeConfidence = 'firm';
            else if (/maybe|not sure|unsure|around|flexible|ish|hopefully/i.test(lower)) retirementAgeConfidence = 'unsure';
            return { age: age.value, retirementAge: retirementAge.value, retirementAgeConfidence };
        },
    },

    location_current: {
        id: 'location_current',
        message: () => `📍 Where are you living right now? *(City, State — or Zip Code is fine too)*`,
        placeholder: 'e.g. Jersey City, NJ',
        next: () => 'location_move_intent',
        parse: (input) => ({ currentCity: input.trim() }),
    },

    location_move_intent: {
        id: 'location_move_intent',
        message: (p) =>
            `Got it — **${p.currentCity || 'your city'}**! Are you planning to stay there after graduation, or are you moving somewhere new?`,
        quickReplies: () => [`Staying put 🏡`, `Moving to a new city ✈️`],
        next: (input) =>
            /mov|relocat|leav|different|another|new city/i.test(input)
                ? 'location_destination'
                : 'relationship_status',
        parse: (input) => ({
            moveIntent: /mov|relocat|leav|different|another|new city/i.test(input),
        }),
    },

    location_destination: {
        id: 'location_destination',
        message: () => `✈️ Awesome! What city or zip code are you aiming for?`,
        placeholder: 'e.g. Austin, TX or 78701',
        next: () => 'relationship_status',
        parse: (input) => ({ futureCity: input.trim() }),
    },

    // -- RELATIONSHIP STATUS (PHASE 1 EXPANDED) --
    relationship_status: {
        id: 'relationship_status',
        message: () =>
            `🏠 Which best describes your current household situation? This helps me model shared income, taxes, and expenses correctly.`,
        quickReplies: () => [
            `Single`,
            `Dating (separate finances)`,
            `Engaged`,
            `Married / domestic partner`,
            `Co-parenting`,
        ],
        next: (input, profile) => {
            const status = profile.relationshipStatus ?? normalizeToOption(input, [
                { value: 'single' as const, keywords: ['single', 'solo', 'alone', 'myself'] },
                { value: 'married' as const, keywords: ['married', 'spouse', 'wife', 'husband'] },
                { value: 'domestic_partner' as const, keywords: ['domestic partner', 'civil union'] },
                { value: 'dating_separate' as const, keywords: ['dating', 'separate finances', 'boyfriend', 'girlfriend'] },
                { value: 'engaged' as const, keywords: ['engaged', 'fiancé', 'fiance', 'fiancée'] },
                { value: 'coparent' as const, keywords: ['co-parent', 'coparent'] },
            ]);
            return status === 'single' ? 'family_planning' : 'relationship_partner_income';
        },
        parse: (input) => {
            const status = normalizeToOption(input, [
                { value: 'single' as const, keywords: ['single', 'solo', 'alone', 'myself', '🧍'] },
                { value: 'married' as const, keywords: ['married', 'spouse', 'wife', 'husband'] },
                { value: 'domestic_partner' as const, keywords: ['domestic partner', 'civil union'] },
                { value: 'dating_separate' as const, keywords: ['dating', 'separate finances', 'boyfriend', 'girlfriend', 'with a partner'] },
                { value: 'engaged' as const, keywords: ['engaged', 'fiancé', 'fiance', 'fiancée'] },
                { value: 'coparent' as const, keywords: ['co-parent', 'coparent'] },
            ]) ?? 'single';

            return {
                relationshipStatus: status,
                hasPartner: status !== 'single',
            };
        },
    },

    relationship_partner_income: {
        id: 'relationship_partner_income',
        message: () =>
            `💰 What is your partner's gross annual income? A range is okay if you don't know the exact number yet.`,
        quickReplies: () => [`Under $40K`, `$40K–$80K`, `$80K+`, `Not sure (estimate)`],
        placeholder: "e.g. $72,000 or 'around 90k'",
        next: () => 'family_planning',
        parse: (input) => {
            if (/not sure|estimate|rough|around|maybe/i.test(input)) {
                const amount = extractDollar(input)?.value ?? 65000;
                return {
                    hasPartner: true,
                    partnerIncome: amount,
                    partnerIncomeConfidence: 'estimated' as const,
                };
            }
            if (/under.*40/i.test(input)) return { hasPartner: true, partnerIncome: 30000, partnerIncomeConfidence: 'known' as const };
            if (/40.*80/i.test(input)) return { hasPartner: true, partnerIncome: 60000, partnerIncomeConfidence: 'known' as const };
            if (/80k\+|over.*80/i.test(input)) return { hasPartner: true, partnerIncome: 95000, partnerIncomeConfidence: 'known' as const };

            const parsed = extractDollar(input);
            return {
                hasPartner: true,
                partnerIncome: parsed?.value ?? 65000,
                partnerIncomeConfidence: 'known' as const,
            };
        },
    },

    // -- FAMILY PLANNING (PHASE 2 EXPANDED) --
    family_planning: {
        id: 'family_planning',
        message: (p) => {
            const partnerNote = p.hasPartner ? ` (with your household)` : '';
            return `👶 Are kids on the horizon${partnerNote} in the next 5–10 years? No judgment either way — but kids cost an average of **$17,000/year**, and that changes your savings trajectory significantly.`;
        },
        quickReplies: () => [`No kids planned 🚫`, `Maybe in 5+ years`, `Within 2–3 years`, `Already have kids`],
        next: (input, profile) => {
            const timeline = profile.kidsTimeline ?? normalizeToOption(input, [
                { value: 'none' as const, keywords: ['no', 'never', 'nope', '🚫', 'childfree'] },
                { value: '5plus' as const, keywords: ['5', 'maybe', 'someday', 'eventually', 'future'] },
                { value: '2to3' as const, keywords: ['2', '3', 'within', 'soon', 'few years'] },
                { value: 'already' as const, keywords: ['already', 'have kids', 'parent'] },
            ]);
            // If they already have kids → ask dependents count
            if (timeline === 'already') return 'family_dependents_count';
            // Everyone gets the family support question (elder care, etc.)
            return 'family_support';
        },
        parse: (input) => {
            const timeline = normalizeToOption(input, [
                { value: 'none' as const, keywords: ['no', 'never', 'nope', '🚫', 'childfree'] },
                { value: '5plus' as const, keywords: ['5', 'maybe', 'someday', 'eventually', 'future'] },
                { value: '2to3' as const, keywords: ['2', '3', 'within', 'soon', 'few years'] },
                { value: 'already' as const, keywords: ['already', 'have kids', 'parent'] },
            ]);
            return { kidsTimeline: timeline ?? 'none' };
        },
    },

    // -- FAMILY DEPENDENTS COUNT (conditional: kidsTimeline = 'already') --
    family_dependents_count: {
        id: 'family_dependents_count',
        message: () =>
            `👨‍👩‍👧‍👦 How many dependents are currently in your household? (Include kids and anyone else you financially support.)`,
        quickReplies: () => [`1`, `2`, `3`, `4+`],
        placeholder: 'e.g. 2',
        next: () => 'family_support',
        parse: (input) => {
            if (/4\+|four|more/i.test(input)) {
                return { dependentsCount: 4, childcareMonthly: 4 * 1000 };
            }
            const num = Number(input.match(/\d+/)?.[0] ?? '1');
            const count = Number.isFinite(num) && num > 0 ? num : 1;
            // Estimate childcare at $1,000/child/month (average daycare across US)
            return { dependentsCount: count, childcareMonthly: count * 1000 };
        },
    },

    // -- FAMILY SUPPORT (everyone gets this — elder care, etc.) --
    family_support: {
        id: 'family_support',
        message: () =>
            `👴 Do you financially support any family members? (Parents, siblings, elder care, etc.) Even small monthly contributions add up over time.`,
        quickReplies: () => [`No support obligations`, `Under $300/mo`, `$300–$800/mo`, `$800+/mo`],
        placeholder: 'e.g. $200/mo to parents',
        next: () => 'career_field',
        parse: (input) => {
            if (/no|none|not|nope/i.test(input)) return { familySupportMonthly: 0 };
            if (/under.*300/i.test(input)) return { familySupportMonthly: 200 };
            if (/300.*800/i.test(input)) return { familySupportMonthly: 550 };
            if (/800\+|over.*800/i.test(input)) return { familySupportMonthly: 1000 };

            const parsed = extractDollar(input);
            return { familySupportMonthly: parsed?.value ?? 0 };
        },
    },

    // ════════════════════════════════════════════════════════════
    //  CAREER & INCOME
    // ════════════════════════════════════════════════════════════

    career_field: {
        id: 'career_field',
        message: () =>
            `💼 What is your current or planned career field?`,
        placeholder: 'e.g. Information Technology, Nursing, Marketing',
        next: () => 'career_salary_confirm',
        parse: (input) => ({ career: input.trim() }),
    },

    career_salary_confirm: {
        id: 'career_salary_confirm',
        message: (p) => salaryWithCOL(p),
        quickReplies: () => [`Use the estimate 📊`, `Enter a custom amount ✏️`],
        next: (input) =>
            /custom|enter|own|different|my own|no|specific/i.test(input)
                ? 'career_salary_custom'
                : 'salary_growth',
        parse: (input, p) => {
            if (/custom|enter|own|different|my own|no|specific/i.test(input)) return {};
            const city = getEffectiveCityData(p);
            const { base } = estimateSalary(p.career ?? '');
            const adjusted = adjustSalaryForCity(base, city.colIndex / 100);
            return { salary: adjusted, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
        },
    },

    career_salary_custom: {
        id: 'career_salary_custom',
        message: () => `✏️ No problem! What starting salary are you expecting? *(annual, before tax)*`,
        placeholder: 'e.g. $72,000 or 72k',
        next: () => 'salary_growth',
        parse: (input, p) => {
            const result = extractDollar(input);
            const city = getEffectiveCityData(p);
            return {
                salary: result?.value ?? 65000,
                salaryConfirmed: true,
                colMultiplier: city.colIndex / 100,
            };
        },
    },

    // -- SALARY GROWTH (NEW) --
    salary_growth: {
        id: 'salary_growth',
        message: (p) =>
            `📈 How aggressively do you expect your salary to grow over the next decade? Some fields like **${p.career || 'tech'}** have steep early curves, while others are steadier.`,
        quickReplies: () => [
            `Fast growth — promotions 🚀`,
            `Steady raises 📈`,
            `Mostly flat / public sector 📊`,
        ],
        next: () => 'career_layoff_risk',
        parse: (input) => {
            const rate = normalizeToOption(input, [
                { value: 'fast' as const, keywords: ['fast', 'rapid', 'steep', 'promotion', 'aggressive', '🚀'] },
                { value: 'flat' as const, keywords: ['flat', 'public', 'government', 'stable', 'tenure', '📊'] },
                { value: 'steady' as const, keywords: ['steady', 'normal', 'average', 'raise', '📈'] },
            ]);
            return { salaryGrowthRate: rate ?? 'steady' };
        },
    },

    // -- CAREER LAYOFF RISK (Phase 3 — Career Uncertainty) --
    career_layoff_risk: {
        id: 'career_layoff_risk',
        message: (p) =>
            `🔒 How secure do you feel about job stability in **${p.career || 'your field'}**? This helps me size your emergency buffer and cash reserve recommendations.`,
        quickReplies: () => [
            `Very secure — low risk 🛡️`,
            `Fairly secure — moderate risk ⚖️`,
            `Uncertain — higher risk ⚠️`,
        ],
        next: () => 'career_unemployment_buffer',
        parse: (input) => {
            const risk = normalizeToOption(input, [
                { value: 'moderate' as const, keywords: ['fairly', 'moderate', 'okay', 'decent', '⚖️'] },
                { value: 'low' as const, keywords: ['very', 'low', 'safe', 'stable', '🛡️'] },
                { value: 'high' as const, keywords: ['uncertain', 'higher', 'risk', 'worried', 'unstable', '⚠️', 'layoff'] },
            ]) ?? 'moderate';
            return { layoffRiskPerception: risk };
        },
    },

    // -- CAREER UNEMPLOYMENT BUFFER (Phase 3) --
    career_unemployment_buffer: {
        id: 'career_unemployment_buffer',
        message: (p) => {
            const riskNote = p.layoffRiskPerception === 'high'
                ? `Given you feel less secure, a larger buffer is wise.`
                : p.layoffRiskPerception === 'low'
                    ? `With strong job security, the standard 3 months may be fine.`
                    : `The standard recommendation is 3–6 months.`;
            return `💰 If you lost your job tomorrow, how many months of expenses should your safety net cover? ${riskNote}`;
        },
        quickReplies: () => [
            `3 months (standard)`,
            `6 months (cautious)`,
            `9+ months (very cautious)`,
        ],
        next: () => 'side_income',
        parse: (input) => {
            if (/9|10|very cautious/i.test(input)) return { unemploymentBufferMonths: 9 };
            if (/6|cautious/i.test(input)) return { unemploymentBufferMonths: 6 };
            if (/3|standard/i.test(input)) return { unemploymentBufferMonths: 3 };
            const num = Number(input.match(/\d+/)?.[0] ?? '3');
            return { unemploymentBufferMonths: Number.isFinite(num) && num > 0 ? num : 3 };
        },
    },

    // -- SIDE INCOME (NEW) --
    side_income: {
        id: 'side_income',
        message: () =>
            `💵 Do you have any **side income** — freelancing, gig work, tutoring, content creation, anything? Even small amounts compound over time.`,
        quickReplies: () => [`No side income`, `Under $500/mo`, `$500–$2K/mo`, `$2K+/mo`],
        next: () => 'employer_401k',
        parse: (input) => {
            if (isNegation(input) || /no side|nothing|none/i.test(input)) return { sideIncome: 0, sideIncomeStability: 'variable' as const };
            if (/under.*500|<.*500/i.test(input)) return { sideIncome: 250, sideIncomeStability: 'variable' as const };
            if (/500.*2k|500.*2,?000/i.test(input)) return { sideIncome: 1000, sideIncomeStability: 'variable' as const };
            if (/2k\+|2,?000\+|over.*2/i.test(input)) return { sideIncome: 3000, sideIncomeStability: 'stable' as const };

            const result = extractDollar(input);
            // Detect stability from context
            let sideIncomeStability: 'stable' | 'variable' | 'seasonal' = 'variable';
            if (/stable|consistent|reliable|regular|salary|w2/i.test(input)) sideIncomeStability = 'stable';
            else if (/seasonal|summer|holiday|part.*year|some months/i.test(input)) sideIncomeStability = 'seasonal';
            return { sideIncome: result?.value ?? 0, sideIncomeStability };
        },
    },

    // -- EMPLOYER 401K MATCH (NEW) --
    employer_401k: {
        id: 'employer_401k',
        message: (p) => {
            const salaryNote = p.salary ? ` On your **${formatDollar(p.salary)}** salary` : '';
            return `🏦 Does your employer (or expected employer) offer a **401(k) match**?${salaryNote}, a 6% match means **${formatDollar(Math.round((p.salary ?? 65000) * 0.06))}/year in free money**.`;
        },
        quickReplies: () => [`Yes, they match up to 6%`, `Yes, but not sure of details`, `No match offered`, `Not sure yet`],
        next: () => 'health_insurance',
        parse: (input) => {
            if (/no match|no 401|none|not offered/i.test(input)) return { employer401kMatch: 0, vestingScheduleYears: 0 };
            if (/not sure|don'?t know|unsure/i.test(input)) return { employer401kMatch: 0.03, vestingScheduleYears: 0 }; // assume modest 3%
            // Try to extract vesting schedule
            const vestMatch = input.match(/(\d)\s*(?:year|yr)\s*vest/i);
            const vestingScheduleYears = vestMatch ? Number(vestMatch[1]) : (/immediate|instant|day one/i.test(input) ? 0 : undefined);
            // Try to extract a percentage
            const pctMatch = input.match(/(\d+)\s*%/);
            const match401k = pctMatch ? parseInt(pctMatch[1]) / 100 : (/yes|match|they do/i.test(input) ? 0.06 : 0);
            const result: Partial<import('./types').UserProfile> = { employer401kMatch: match401k };
            if (vestingScheduleYears !== undefined) result.vestingScheduleYears = vestingScheduleYears;
            return result;
        },
    },

    // -- HEALTH INSURANCE (NEW) --
    health_insurance: {
        id: 'health_insurance',
        message: (p) => {
            const ageNote = (p.age ?? 22) < 26
                ? ` Since you're **under 26**, you may still be eligible for your parents' plan.`
                : '';
            return `🏥 How's your health insurance looking?${ageNote} This affects your monthly budget more than most people realize.`;
        },
        quickReplies: (p) => {
            const chips = [`Employer plan 🏥`, `Marketplace / ACA 🛒`, `No insurance 😬`];
            if ((p.age ?? 22) < 26) chips.splice(1, 0, `Parents' plan until 26 👨‍👩‍👦`);
            return chips;
        },
        next: () => 'lifestyle_housing',
        parse: (input) => {
            const insurance = normalizeToOption(input, [
                { value: 'employer' as const, keywords: ['employer', 'work', 'company', '🏥', 'job'] },
                { value: 'parents' as const, keywords: ['parent', 'mom', 'dad', 'family', '👨', 'under 26'] },
                { value: 'marketplace' as const, keywords: ['marketplace', 'aca', 'obama', 'exchange', '🛒'] },
                { value: 'none' as const, keywords: ['no insurance', 'none', 'uninsured', '😬', 'nothing'] },
            ]);
            // Try to extract a premium amount if user mentions one
            const premium = extractDollar(input);
            const result: Partial<import('./types').UserProfile> = { healthInsurance: insurance ?? 'employer' };
            if (premium && premium.value > 0 && premium.value < 2000) result.healthInsurancePremium = premium.value;
            return result;
        },
    },

    // ════════════════════════════════════════════════════════════
    //  LIFESTYLE & EXPENSES
    // ════════════════════════════════════════════════════════════

    lifestyle_housing: {
        id: 'lifestyle_housing',
        message: (p) => housingContext(p),
        quickReplies: () => [
            `Rent with roommates 🍕`,
            `Rent my own place 🔑`,
            `Save to buy a house 🏡`,
        ],
        next: () => 'housing_monthly_amount',
        parse: (input) => {
            const housing = normalizeToOption(input, [
                { value: 'roommates' as const, keywords: ['roommate', 'share', 'split', '🍕'] },
                { value: 'buy' as const, keywords: ['buy', 'purchase', 'house', 'own', 'mortgage', '🏡'] },
                { value: 'solo_rent' as const, keywords: ['solo', 'own place', 'myself', 'alone', '🔑'] },
            ]) ?? 'solo_rent';
            // Derive homeTimeline so the dashboard shows a Down Payment goal when user wants to buy
            const homeTimeline = housing === 'buy' ? 'within5' as const : 'someday' as const;
            return { housing, homeTimeline };
        },
    },

    // -- HOUSING MONTHLY AMOUNT (Phase 2) --
    housing_monthly_amount: {
        id: 'housing_monthly_amount',
        message: (p) => {
            const city = getEffectiveCityData(p);
            const label = p.housing === 'roommates'
                ? `split rent with roommates`
                : p.housing === 'buy'
                    ? `mortgage/PITI`
                    : `solo rent`;
            const estimate = p.housing === 'roommates'
                ? Math.round(city.medianRent2BR / 2)
                : city.medianRent1BR;
            return `💵 What's your actual monthly **${label}** payment right now (or what you expect to pay)? Our estimate for your area is ~**${formatDollar(estimate)}/mo**.`;
        },
        quickReplies: (p) => {
            const city = getEffectiveCityData(p);
            const est = p.housing === 'roommates' ? Math.round(city.medianRent2BR / 2) : city.medianRent1BR;
            return [`Use estimate (${formatDollar(est)})`, `Under $1,000/mo`, `$1,000–$2,000/mo`, `$2,000+/mo`];
        },
        placeholder: 'e.g. $1,450/mo',
        next: () => 'lifestyle_transport',
        parse: (input) => {
            // Inject standard utility defaults (removed housing_utilities question)
            const defaults = { utilitiesMonthly: 130, internetMonthly: 65, parkingMonthly: 0 };
            if (/use estimate/i.test(input)) return { housingMonthly: 0, ...defaults };
            if (/under.*1,?000/i.test(input)) return { housingMonthly: 800, ...defaults };
            if (/1,?000.*2,?000/i.test(input)) return { housingMonthly: 1500, ...defaults };
            if (/2,?000\+|over.*2/i.test(input)) return { housingMonthly: 2400, ...defaults };

            const parsed = extractDollar(input);
            return { housingMonthly: parsed?.value ?? 0, ...defaults };
        },
    },

    lifestyle_transport: {
        id: 'lifestyle_transport',
        message: (p) => transportContext(p),
        quickReplies: () => [
            `No car / transit 🚇`,
            `Own paid-off car ✅`,
            `Financed car 🚘`,
            `Leased car 📄`,
            `Company car 🏢`,
        ],
        next: (input) =>
            /transit|no car|bus|train|subway|metro|🚇/i.test(input)
                ? 'lifestyle_food'
                : 'transport_vehicle_payment',
        parse: (input) => {
            const mode = normalizeToOption(input, [
                { value: 'transit' as const, keywords: ['transit', 'public', 'bus', 'metro', 'subway', 'train', '🚇', 'no car'] },
                { value: 'own_paid' as const, keywords: ['own', 'already', 'paid off', '✅'] },
                { value: 'finance' as const, keywords: ['finance', 'financed', 'loan', 'buy', '🚘'] },
                { value: 'lease' as const, keywords: ['lease', 'leased', '📄'] },
                { value: 'company' as const, keywords: ['company car', 'work car', 'fleet', '🏢'] },
                { value: 'mixed' as const, keywords: ['mixed', 'both', 'sometimes car', 'sometimes transit'] },
            ]) ?? 'transit';

            const legacyTransport = mode === 'transit'
                ? 'transit'
                : mode === 'own_paid'
                    ? 'own_car'
                    : 'car_finance';

            return {
                transportMode: mode,
                transport: legacyTransport,
            };
        },
    },

    transport_vehicle_payment: {
        id: 'transport_vehicle_payment',
        message: (p) => {
            if (p.transportMode === 'own_paid') {
                return `🚙 What's your monthly vehicle payment right now? (If paid off, just say **$0**.)`;
            }
            if (p.transportMode === 'company') {
                return `🏢 Any out-of-pocket monthly vehicle payment on top of your company car benefit?`;
            }
            if (p.transportMode === 'lease') {
                return `📄 What's your monthly lease payment?`;
            }
            return `🚘 What's your monthly vehicle payment?`;
        },
        quickReplies: () => [`No payment`, `Under $300/mo`, `$300–$600/mo`, `$600+/mo`],
        placeholder: "e.g. $420/mo",
        next: () => 'transport_running_costs',
        parse: (input, p) => {
            if (/\bno\b|\bnone\b|^\$?0$|paid off/i.test(input.trim())) return { carPaymentMonthly: 0 };
            if (/under.*300/i.test(input)) return { carPaymentMonthly: 220 };
            if (/300.*600/i.test(input)) return { carPaymentMonthly: 450 };
            if (/600\+|over.*600/i.test(input)) return { carPaymentMonthly: 725 };

            const parsed = extractDollar(input);
            const fallback = p.transportMode === 'lease' ? 420 : p.transportMode === 'finance' ? 500 : 0;
            return { carPaymentMonthly: parsed?.value ?? fallback };
        },
    },

    transport_running_costs: {
        id: 'transport_running_costs',
        message: () =>
            `⛽ About how much do you spend monthly on **insurance + fuel/charging + maintenance** combined?`,
        quickReplies: () => [`Low (~$250/mo)`, `Moderate (~$450/mo)`, `High (~$700/mo)`, `I'll enter exact costs`],
        placeholder: "e.g. $180 insurance, $140 fuel, $70 maintenance",
        next: () => 'lifestyle_food',
        parse: (input) => {
            if (/low/i.test(input)) {
                return { carInsuranceMonthly: 110, fuelMonthly: 95, maintenanceMonthly: 45 };
            }
            if (/moderate/i.test(input)) {
                return { carInsuranceMonthly: 170, fuelMonthly: 180, maintenanceMonthly: 100 };
            }
            if (/high/i.test(input)) {
                return { carInsuranceMonthly: 250, fuelMonthly: 280, maintenanceMonthly: 170 };
            }

            const nums = (input.match(/\d[\d,]*/g) ?? []).map((n) => Number(n.replace(/,/g, ''))).filter((n) => Number.isFinite(n));
            if (nums.length >= 3) {
                return {
                    carInsuranceMonthly: nums[0],
                    fuelMonthly: nums[1],
                    maintenanceMonthly: nums[2],
                };
            }

            const total = extractDollar(input)?.value ?? 450;
            return {
                carInsuranceMonthly: Math.round(total * 0.38),
                fuelMonthly: Math.round(total * 0.4),
                maintenanceMonthly: Math.round(total * 0.22),
            };
        },
    },

    lifestyle_food: {
        id: 'lifestyle_food',
        message: () =>
            `🍔 Be honest about your food habits — are you a master meal-prepper, or do you expect to eat out / order delivery a few times a week?`,
        quickReplies: () => [
            `Strictly groceries 🛒`,
            `Mix of both 🌯`,
            `I hate cooking 🥡`,
        ],
        next: () => 'hobbies',
        parse: (input) => {
            const food = normalizeToOption(input, [
                { value: 'strict_groceries' as const, keywords: ['strict', 'grocer', 'cook', 'meal prep', '🛒'] },
                { value: 'delivery_heavy' as const, keywords: ['hate', 'delivery', 'order', 'takeout', '🥡', 'doordash', 'ubereats'] },
                { value: 'mix' as const, keywords: ['mix', 'both', 'sometimes', '🌯'] },
            ]);
            return { food: food ?? 'mix' };
        },
    },

    hobbies: {
        id: 'hobbies',
        message: () =>
            `🎮 What do you usually spend money on outside of work? *(We factor hobby budgets into your projection!)*`,
        quickReplies: () => [
            `Tech & Gaming 🖥️`,
            `Sports & Fitness 🏋️`,
            `Travel & Events 🎟️`,
            `A little of everything 🤹`,
        ],
        next: () => 'spending_subscription_amount',
        parse: (input) => {
            const hobbies = normalizeToOption(input, [
                { value: 'tech_gaming' as const, keywords: ['tech', 'gaming', 'game', 'pc', 'computer', 'server', 'home lab', '🖥️'] },
                { value: 'sports_fitness' as const, keywords: ['sport', 'gym', 'fit', 'workout', 'run', 'bike', '🏋️'] },
                { value: 'travel_events' as const, keywords: ['travel', 'concert', 'event', 'trip', 'festival', '🎟️'] },
                { value: 'everything' as const, keywords: ['everything', 'all', 'mix', 'variety', 'little of', '🤹'] },
            ]);
            return { hobbies: hobbies ?? 'everything' };
        },
    },

    spending_subscription_amount: {
        id: 'spending_subscription_amount',
        message: () =>
            `📱 About how much do you spend per month on subscriptions and recurring apps/services?`,
        quickReplies: () => [`Under $50/mo`, `$50–$150/mo`, `$150+/mo`],
        placeholder: 'e.g. $85/mo',
        next: () => 'spending_irregular_costs',
        parse: (input) => {
            let monthly = 65;
            if (/under.*50|<.*50/i.test(input)) monthly = 35;
            else if (/50.*150/i.test(input)) monthly = 95;
            else if (/150\+|over.*150/i.test(input)) monthly = 185;
            else monthly = extractDollar(input)?.value ?? 65;

            const conveniences = monthly <= 50 ? 'lean' : monthly >= 150 ? 'heavy_delivery' : 'basic_subs';
            return {
                subscriptionMonthly: monthly,
                conveniences,
            };
        },
    },

    spending_irregular_costs: {
        id: 'spending_irregular_costs',
        message: () =>
            `🗓️ Any predictable annual costs (travel, gifts, registration, medical, etc.)?`,
        quickReplies: () => [`Under $1,000/yr`, `$1,000–$4,000/yr`, `$4,000+/yr`, `Not sure`],
        placeholder: 'e.g. $2,500/year',
        next: () => 'lifestyle_debt',
        parse: (input) => {
            if (/not sure/i.test(input)) return { annualIrregularCosts: 1500 };
            if (/under.*1,?000|<.*1/i.test(input)) return { annualIrregularCosts: 800 };
            if (/1,?000.*4,?000|1.*4/i.test(input)) return { annualIrregularCosts: 2500 };
            if (/4,?000\+|over.*4/i.test(input)) return { annualIrregularCosts: 5000 };

            const parsed = extractDollar(input);
            return { annualIrregularCosts: parsed?.value ?? 0 };
        },
    },

    // ════════════════════════════════════════════════════════════
    //  DEBT & SAVINGS
    // ════════════════════════════════════════════════════════════

    lifestyle_debt: {
        id: 'lifestyle_debt',
        message: () =>
            `📉 Are you carrying any student loans, car loans, or credit card debt into your post-grad life? If so, roughly how much?`,
        placeholder: "e.g. $25,000 in student loans, or 'No debt'",
        quickReplies: () => [`No debt 🎉`, `Under $10K`, `$10K – $30K`, `$30K+`],
        next: (input) => {
            if (isNegation(input) || /no debt|debt.?free|🎉/i.test(input)) return 'investments_savings';
            return 'debt_breakdown';
        },
        parse: (input) => {
            if (isNegation(input) || /no debt|debt.?free|🎉/i.test(input)) {
                return { debtAmount: 0 };
            }
            if (/under.*10k|<.*10/i.test(input)) return { debtAmount: 7000 };
            if (/10k.*30k|10.*30/i.test(input)) return { debtAmount: 20000 };
            if (/30k\+|30,?000\+|over.*30/i.test(input)) return { debtAmount: 38000 };

            const result = extractDollar(input);
            return { debtAmount: result?.value ?? 0 };
        },
    },

    // -- DEBT BREAKDOWN (NEW — conditional: only if debt > 0) --
    debt_breakdown: {
        id: 'debt_breakdown',
        message: (p) =>
            `💳 You mentioned **${formatDollar(p.debtAmount ?? 0)}** in debt. Can you break that down? Different debt types have very different interest rates — credit cards at **24% APR** vs. student loans at **5.5%** changes your payoff strategy completely.`,
        quickReplies: () => [
            `All student loans 🎓`,
            `Mix of student + credit card`,
            `Mostly credit card 💳`,
            `Car loan 🚗`,
        ],
        next: () => 'debt_account_details',
        parse: (input) => {
            const breakdown = normalizeToOption(input, [
                { value: 'student' as const, keywords: ['student', 'loan', '🎓', 'school'] },
                { value: 'credit_card' as const, keywords: ['credit', 'card', '💳', 'cc'] },
                { value: 'car' as const, keywords: ['car', 'auto', 'vehicle', '🚗'] },
                { value: 'mixed' as const, keywords: ['mix', 'both', 'multiple', 'combo'] },
            ]);
            return { debtBreakdown: breakdown ?? 'student' };
        },
    },

    // -- DEBT ACCOUNT DETAILS (Phase 2 — per-account APR/minimum) --
    debt_account_details: {
        id: 'debt_account_details',
        message: (p) => {
            const breakdown = p.debtBreakdown ?? 'student';
            const debt = p.debtAmount ?? 0;
            const exampleAPR = breakdown === 'credit_card' ? '24%' : breakdown === 'car' ? '6.5%' : '5.5%';
            return `📋 For a smarter payoff strategy, knowing your **interest rates** helps a lot. What APR are you paying on your **${formatDollar(debt)}** debt?\n\nFor example: "${breakdown === 'mixed' ? '$15K student at 5.5%, $5K credit card at 24%' : `${exampleAPR} APR`}"`;
        },
        quickReplies: (p) => {
            const breakdown = p.debtBreakdown ?? 'student';
            if (breakdown === 'credit_card') return [`~20–24% APR`, `Under 15% (promo)`, `Not sure — use estimates`];
            if (breakdown === 'car') return [`~5–7% APR`, `Under 5% APR`, `Not sure — use estimates`];
            if (breakdown === 'mixed') return [`I'll enter details`, `Not sure — use estimates`];
            return [`~5–6% (federal)`, `~7–8% (private)`, `Not sure — use estimates`];
        },
        placeholder: "e.g. 5.5% APR or '$15K at 5.5%, $5K at 24%'",
        next: () => 'investments_savings',
        parse: (input, p) => {
            const debt = p.debtAmount ?? 0;
            const breakdown = p.debtBreakdown ?? 'student';

            // If user skips, generate default accounts
            if (/not sure|estimate|skip|don'?t know/i.test(input)) {
                return { debtAccounts: buildDefaultDebtAccounts(debt, breakdown) };
            }

            // Try to parse multiple accounts: "$15K at 5.5%, $5K at 24%" — requires $ sign
            const accountMatches = [...input.matchAll(/\$([\d,]+)\s*k?\s*(?:at|@)?\s*([\d.]+)\s*%/gi)];
            if (accountMatches.length > 0) {
                const accounts = accountMatches.map(m => {
                    let balance = Number(m[1].replace(/,/g, ''));
                    if (balance < 1000) balance *= 1000; // "$15K" → 15000
                    const apr = Number(m[2]) / 100;
                    const type = apr > 0.15 ? 'credit_card' as const : apr > 0.08 ? 'personal' as const : breakdown === 'car' ? 'car' as const : 'student' as const;
                    const minimumPayment = Math.round((balance * (apr / 12)) * 1.02);
                    return { type, balance, apr, minimumPayment };
                });
                return { debtAccounts: accounts };
            }

            // Single APR: "5.5%" or "~20-24%" or "24% APR"
            const aprMatch = input.match(/([\d.]+)\s*%/);
            if (aprMatch) {
                const apr = Number(aprMatch[1]) / 100;
                const type = apr > 0.15 ? 'credit_card' as const : breakdown === 'car' ? 'car' as const : 'student' as const;
                const minimumPayment = Math.round((debt * (apr / 12)) * 1.02);
                return { debtAccounts: [{ type, balance: debt, apr, minimumPayment }] };
            }

            // Fallback: estimate
            return { debtAccounts: buildDefaultDebtAccounts(debt, breakdown) };
        },
    },

    investments_savings: {
        id: 'investments_savings',
        message: (p) => {
            const debtNote = (p.debtAmount ?? 0) > 0
                ? `\n\n*I'll factor in your **${formatDollar(p.debtAmount!)}** debt when building your roadmap.*`
                : `\n\n*${debtPaymentEstimate(p)}*`;
            return `💰 Do you already have savings or investments kicking around? Roughly how much do you have saved up right now?${debtNote}`;
        },
        placeholder: "e.g. $5,000 or 'Nothing yet'",
        quickReplies: () => [`Nothing yet`, `Under $5K`, `$5K – $20K`, `$20K+`],
        next: () => 'existing_accounts',
        parse: (input) => {
            if (isNegation(input) || /nothing|nothing yet|zero|nada/i.test(input)) return { savings: 0 };
            if (/under.*5k|<.*5/i.test(input)) return { savings: 2500 };
            if (/5k.*20k|5.*20/i.test(input)) return { savings: 10000 };
            if (/20k\+|over.*20/i.test(input)) return { savings: 25000 };

            const result = extractDollar(input);
            return { savings: result?.value ?? 0 };
        },
    },

    // -- EXISTING ACCOUNTS (NEW) --
    existing_accounts: {
        id: 'existing_accounts',
        message: () =>
            `🏧 Do you already have any **retirement or investment accounts** set up? (401k, IRA, brokerage, crypto, etc.)`,
        quickReplies: () => [
            `Nothing yet`,
            `I have a 401k started 🏦`,
            `IRA / Roth IRA 📊`,
            `Brokerage / stocks 📈`,
            `Crypto only 🪙`,
        ],
        next: () => 'investments_risk',
        parse: (input) => {
            const account = normalizeToOption(input, [
                { value: 'none' as const, keywords: ['nothing', 'none', 'no', 'not yet', 'nope'] },
                { value: '401k' as const, keywords: ['401', 'employer', '🏦'] },
                { value: 'ira' as const, keywords: ['ira', 'roth', '📊'] },
                { value: 'brokerage' as const, keywords: ['brokerage', 'stock', 'fidelity', 'schwab', 'vanguard', 'robinhood', '📈'] },
                { value: 'crypto' as const, keywords: ['crypto', 'bitcoin', 'eth', 'coinbase', '🪙'] },
            ]);
            return { existingAccounts: account ?? 'none' };
        },
    },

    investments_risk: {
        id: 'investments_risk',
        message: (p) =>
            `🎢 ${commentOnHorizon(p)}\n\nIf the market had a bad year and your investments temporarily dropped **20%**, what would your gut reaction be?`,
        quickReplies: () => [
            `Sell to stop the bleeding 😨`,
            `Hold steady and wait 😐`,
            `Buy more — it's on sale! 🤑`,
        ],
        next: () => 'short_term_goals',
        parse: (input) => {
            const risk = normalizeToOption(input, [
                { value: 'conservative' as const, keywords: ['sell', 'stop', 'loss', 'safe', 'scared', '😨', 'worried', 'protect'] },
                { value: 'aggressive' as const, keywords: ['buy', 'sale', 'more', 'opportunity', '🤑', 'love it'] },
                { value: 'moderate' as const, keywords: ['hold', 'wait', 'steady', 'calm', '😐', 'ride'] },
            ]);
            return { riskProfile: risk ?? 'moderate' };
        },
    },

    // ════════════════════════════════════════════════════════════
    //  GOALS & WRAP-UP
    // ════════════════════════════════════════════════════════════

    // -- SHORT-TERM GOALS (NEW) --
    short_term_goals: {
        id: 'short_term_goals',
        message: (p) => {
            const riskNote = riskPersonality(p);
            return `🎯 ${riskNote}\n\nBeyond retirement, do you have any **big goals** in the next 1–5 years you're actively saving for?`;
        },
        quickReplies: () => [
            `Travel fund ✈️`,
            `Wedding 💍`,
            `Down payment on a house 🏠`,
            `New car 🚗`,
            `Nothing specific`,
        ],
        next: () => 'safety_net',
        parse: (input) => {
            const goal = normalizeToOption(input, [
                { value: 'travel' as const, keywords: ['travel', 'trip', 'vacation', '✈️'] },
                { value: 'wedding' as const, keywords: ['wedding', 'marriage', 'ring', '💍'] },
                { value: 'house_down' as const, keywords: ['down payment', 'house', 'home', '🏠'] },
                { value: 'car' as const, keywords: ['car', 'vehicle', 'auto', '🚗'] },
                { value: 'none' as const, keywords: ['nothing', 'none', 'no', 'not really', 'nope'] },
            ]);
            // Try to extract goal amount if user mentions one
            const goalAmount = extractDollar(input);
            const result: Partial<import('./types').UserProfile> = { shortTermGoal: goal ?? 'none' };
            if (goalAmount && goalAmount.value >= 100) result.shortTermGoalAmount = goalAmount.value;
            return result;
        },
    },

    safety_net: {
        id: 'safety_net',
        message: (p) => {
            const bufferMonths = p.unemploymentBufferMonths ?? 3;
            return `🛡️ Almost done! Imagine you just graduated and your laptop immediately dies. Do you have a cash cushion to handle a **$1,000 emergency**, or would that go straight on a credit card?\n\n*(We'll recommend building a **${bufferMonths}-month** emergency fund based on your career risk profile!)*`;
        },
        quickReplies: () => [
            `I have cash ready 💵`,
            `It's going on the card 💳`,
            `I'd ask family 👨‍👩‍👦`,
        ],
        next: () => 'done',
        parse: (input, profile) => {
            const emergencyReady = normalizeToOption(input, [
                { value: 'cash' as const, keywords: ['cash', 'savings', 'ready', 'have it', '💵'] },
                { value: 'family' as const, keywords: ['family', 'parents', 'mom', 'dad', 'ask', '👨'] },
                { value: 'card' as const, keywords: ['card', 'credit', 'charge', '💳'] },
            ]) ?? 'card';

            // Parse liquid cash + months if user provides them
            const cashAmount = extractDollar(input);
            const monthsMatch = input.match(/(\d+)\s*month/i);

            // Derive all monthly expenses now that lifestyle questions are complete
            const withEmergency = { ...profile, emergencyReady };
            const expenses = deriveMonthlyExpenses(withEmergency);

            const result: Partial<import('./types').UserProfile> = {
                emergencyReady,
                derivedRent: expenses.rent,
                derivedTransportCost: expenses.transport,
                derivedGroceryCost: expenses.groceries,
                derivedHobbyBudget: expenses.hobbies,
                derivedConvenienceCost: expenses.conveniences,
                derivedHealthInsuranceCost: expenses.healthInsurance,
                derivedMonthlyExpenses: expenses.total,
            };
            if (cashAmount && cashAmount.value > 0) result.liquidCash = cashAmount.value;
            if (monthsMatch) result.emergencyFundMonths = Number(monthsMatch[1]);
            return result;
        },
    },

    // -- DONE (terminal) --
    done: {
        id: 'done',
        message: () => '',
        next: () => 'done',
        parse: () => ({}),
    },
};

export const STEP_ORDER: StepId[] = [
    // Personal Info
    'intro', 'age_retirement', 'location_current', 'location_move_intent',
    'location_destination',
    'relationship_status', 'relationship_partner_income',
    'family_planning', 'family_dependents_count', 'family_support',
    // Career & Income
    'career_field', 'career_salary_confirm', 'career_salary_custom',
    'salary_growth', 'career_layoff_risk', 'career_unemployment_buffer',
    'side_income', 'employer_401k', 'health_insurance',
    // Lifestyle & Expenses
    'lifestyle_housing', 'housing_monthly_amount',
    'lifestyle_transport', 'transport_vehicle_payment', 'transport_running_costs',
    'lifestyle_food', 'hobbies', 'spending_subscription_amount', 'spending_irregular_costs',
    // Debt & Savings
    'lifestyle_debt', 'debt_breakdown', 'debt_account_details',
    'investments_savings', 'existing_accounts', 'investments_risk',
    // Goals & Wrap-up
    'short_term_goals', 'safety_net', 'done',
];
