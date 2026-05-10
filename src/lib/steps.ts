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
            `Welcome to **Wealthwise AI** — your personal financial roadmap.\n\nI'm going to ask you about 15 things: your age, where you live, what you do, and what matters to you financially. After each section I'll show you what your numbers look like in real time.\n\nIt takes about 10–15 minutes. Ready to get started?`,
        quickReplies: () => [`Let's go`, `I'm ready`],
        next: () => 'age_retirement',
        parse: () => ({}),
    },

    // ════════════════════════════════════════════════════════════
    //  PERSONAL INFO
    // ════════════════════════════════════════════════════════════

    age_retirement: {
        id: 'age_retirement',
        message: () =>
            `First — how old are you right now, and at what age would you love to officially **retire** (or at least have the option to stop working)?\n\nPick a common combo below or type your own like: **22, retire at 65**`,
        quickReplies: () => [
            `22, retire at 65`,
            `24, retire at 65`,
            `22, retire at 60`,
            `22, retire at 55 (FIRE)`,
            `25, retire at 62`,
            `28, retire at 67`,
        ],
        placeholder: 'e.g. 22, retire at 65',
        next: () => 'location_current',
        parse: (input) => {
            const { age, retirementAge } = extractAgeRange(input);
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
            return status === 'single' ? 'family_planning' : 'relationship_finance_merge';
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

    relationship_finance_merge: {
        id: 'relationship_finance_merge',
        message: () => `How combined are your finances with your partner?`,
        quickReplies: () => [`Fully separate`, `Split major bills`, `Mostly combined`, `Fully combined`],
        next: () => 'relationship_marriage_timeline',
        parse: (input) => {
            const financeMergeLevel = normalizeToOption(input, [
                { value: 'mostly_combined' as const, keywords: ['mostly'] },
                { value: 'fully_combined' as const, keywords: ['fully combined'] },
                { value: 'split_bills' as const, keywords: ['split', 'major bills'] },
                { value: 'separate' as const, keywords: ['separate'] },
            ]) ?? 'separate';
            return { hasPartner: true, financeMergeLevel };
        },
    },

    relationship_marriage_timeline: {
        id: 'relationship_marriage_timeline',
        message: () => `Any marriage or partnership timeline I should model?`,
        quickReplies: () => [`No`, `Maybe`, `Yes in 3–5 years`, `Yes in 1–2 years`, `Already married`],
        next: () => 'relationship_partner_income',
        parse: (input) => {
            const marriageTimeline = normalizeToOption(input, [
                { value: 'already' as const, keywords: ['already'] },
                { value: '1to2' as const, keywords: ['1', '2'] },
                { value: '3to5' as const, keywords: ['3', '5'] },
                { value: 'maybe' as const, keywords: ['maybe'] },
                { value: 'none' as const, keywords: ['no', 'none'] },
            ]) ?? 'none';
            return { hasPartner: true, marriageTimeline };
        },
    },

    relationship_partner_income: {
        id: 'relationship_partner_income',
        message: () =>
            `💰 What is your partner's gross annual income? A range is okay if you don't know the exact number yet.`,
        quickReplies: () => [`Under $40K`, `$40K–$80K`, `$80K+`, `Not sure (estimate)`],
        placeholder: "e.g. $72,000 or 'around 90k'",
        next: () => 'relationship_partner_debt',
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

    relationship_partner_debt: {
        id: 'relationship_partner_debt',
        message: () => `Any shared partner debt payments to account for?`,
        quickReplies: () => [`No shared debt`, `Under $300/mo`, `$300–$800/mo`, `$800+/mo`],
        next: () => 'family_planning',
        parse: (input, profile) => {
            if (profile.financeMergeLevel === 'separate' && extractDollar(input)) {
                return { hasPartner: true, partnerDebtMonthly: 0 };
            }
            if (/no|none/i.test(input)) return { hasPartner: true, partnerDebtMonthly: 0 };
            if (/under.*300/i.test(input)) return { hasPartner: true, partnerDebtMonthly: 200 };
            if (/300.*800/i.test(input)) return { hasPartner: true, partnerDebtMonthly: 550 };
            if (/800\+|over.*800/i.test(input)) return { hasPartner: true, partnerDebtMonthly: 1000 };
            return { hasPartner: true, partnerDebtMonthly: extractDollar(input)?.value ?? 0 };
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
        next: () => 'family_childcare',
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

    family_childcare: {
        id: 'family_childcare',
        message: () => `What monthly childcare cost should I model?`,
        quickReplies: () => [`No childcare needed`, `Part-time (~$600/mo)`, `Full-time (~$1,300/mo)`, `$2,000+/mo`],
        next: () => 'family_support',
        parse: (input) => {
            if (/no|none/i.test(input)) return { childcareMonthly: 0 };
            if (/part/i.test(input)) return { childcareMonthly: 600 };
            if (/full/i.test(input)) return { childcareMonthly: 1300 };
            if (/2,?000\+|over.*2/i.test(input)) return { childcareMonthly: 2200 };
            return { childcareMonthly: extractDollar(input)?.value ?? 0 };
        },
    },


    // -- FAMILY SUPPORT (everyone gets this — elder care, etc.) --
    family_support: {
        id: 'family_support',
        message: () =>
            `👴 Do you financially support any family members? (Parents, siblings, elder care, etc.) Even small monthly contributions add up over time.`,
        quickReplies: () => [`No support obligations`, `Under $300/mo`, `$300–$800/mo`, `$800+/mo`],
        placeholder: 'e.g. $200/mo to parents',
        next: () => 'career_college',
        parse: (input) => {
            if (/no|none|not|nope/i.test(input)) return { familySupportMonthly: 0 };
            if (/under.*300/i.test(input)) return { familySupportMonthly: 200 };
            if (/300.*800/i.test(input)) return { familySupportMonthly: 550 };
            if (/800\+|over.*800/i.test(input)) return { familySupportMonthly: 1000 };

            const parsed = extractDollar(input);
            return { familySupportMonthly: parsed?.value ?? 0 };
        },
    },

    career_college: {
        id: 'career_college',
        message: () => `Are you in college, a recent grad, or did you take another path?`,
        quickReplies: () => [`Yes, in college / recent grad 🎓`, `No, I didn't go to college`],
        next: (input) => /didn'?t|no/i.test(input) ? 'career_field' : /yes|college|grad|student|🎓/i.test(input) ? 'career_grad_school' : 'career_field',
        parse: (input) => ({ wentToCollege: /yes|college|grad|student|🎓/i.test(input) && !/didn'?t|no/i.test(input) }),
    },

    career_grad_school: {
        id: 'career_grad_school',
        message: () => `Any grad school plans?`,
        quickReplies: () => [`Straight to work 💼`, `Master's degree`, `Doctorate / PhD`],
        next: () => 'career_field',
        parse: (input) => {
            if (/master/i.test(input)) return { pursuingGradSchool: true, gradLevel: 'masters' as const };
            if (/doctor|phd/i.test(input)) return { pursuingGradSchool: true, gradLevel: 'doctorate' as const };
            return { pursuingGradSchool: false, gradLevel: 'none' as const };
        },
    },


    // ════════════════════════════════════════════════════════════
    //  CAREER & INCOME
    // ════════════════════════════════════════════════════════════

    career_field: {
        id: 'career_field',
        message: () =>
            `What is your current or planned career field? Pick one below or type your own.`,
        quickReplies: () => [
            `Software Engineer`,
            `Nurse / Healthcare`,
            `Financial Analyst`,
            `Marketing / Sales`,
            `Teacher / Education`,
            `Civil / Mechanical Engineer`,
            `Accountant / CPA`,
            `Graphic / UX Designer`,
            `Data Scientist / Analyst`,
            `Project Manager`,
            `Lawyer / Attorney`,
            `Social Work / Nonprofit`,
        ],
        placeholder: 'e.g. Information Technology, Nursing, Marketing',
        next: () => 'career_salary_confirm',
        parse: (input) => ({ career: input.trim() }),
    },

    career_salary_confirm: {
        id: 'career_salary_confirm',
        message: (p) => salaryWithCOL(p),
        quickReplies: () => [`Looks right, use it`, `A bit low for my field`, `A bit high for my field`, `Enter my own number`],
        next: (input) =>
            /custom|enter|own|different|my own|no|specific|my number/i.test(input)
                ? 'career_salary_custom'
                : 'salary_growth',
        parse: (input, p) => {
            if (/custom|enter|own|different|my own|no|specific|my number/i.test(input)) return {};
            const city = getEffectiveCityData(p);
            const { base } = estimateSalary(p.career ?? '');
            const adjusted = adjustSalaryForCity(base, city.colIndex / 100);
            // "a bit low" → bump 10%, "a bit high" → trim 10%
            const multiplier = /low|under/i.test(input) ? 1.1 : /high|over/i.test(input) ? 0.9 : 1;
            return { salary: Math.round(adjusted * multiplier), salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
        },
    },

    career_salary_custom: {
        id: 'career_salary_custom',
        message: () => `No problem! What starting salary are you expecting? *(annual, before tax)*`,
        quickReplies: () => [
            `Under $45K`,
            `$45K – $60K`,
            `$60K – $80K`,
            `$80K – $100K`,
            `$100K – $130K`,
            `$130K+`,
        ],
        placeholder: 'e.g. $72,000 or 72k',
        next: () => 'salary_growth',
        parse: (input, p) => {
            const city = getEffectiveCityData(p);
            if (/under.*45k?|<.*45/i.test(input))        return { salary: 38000, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
            if (/45k?.*60k?/i.test(input))                return { salary: 52000, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
            if (/60k?.*80k?/i.test(input))                return { salary: 70000, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
            if (/80k?.*100k?/i.test(input))               return { salary: 90000, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
            if (/100k?.*130k?/i.test(input))              return { salary: 115000, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
            if (/130k?\+|over.*130/i.test(input))         return { salary: 145000, salaryConfirmed: true, colMultiplier: city.colIndex / 100 };
            const result = extractDollar(input);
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
        next: () => 'career_trajectory',
        parse: (input) => {
            const rate = normalizeToOption(input, [
                { value: 'fast' as const, keywords: ['fast', 'rapid', 'steep', 'promotion', 'aggressive', '🚀'] },
                { value: 'flat' as const, keywords: ['flat', 'public', 'government', 'stable', 'tenure', '📊'] },
                { value: 'steady' as const, keywords: ['steady', 'normal', 'average', 'raise', '📈'] },
            ]);
            return { salaryGrowthRate: rate ?? 'steady' };
        },
    },

    career_trajectory: {
        id: 'career_trajectory',
        message: () => `Which career track sounds most likely?`,
        quickReplies: () => [`Management & leadership 👔`, `Individual contributor / specialist 🔬`, `Still deciding`],
        next: () => 'career_company_type',
        parse: (input) => {
            const careerTrajectory = normalizeToOption(input, [
                { value: 'management' as const, keywords: ['management', 'leadership', 'manager', '👔'] },
                { value: 'ic' as const, keywords: ['individual', 'specialist', 'ic', '🔬'] },
                { value: 'undecided' as const, keywords: ['deciding', 'unsure', 'not sure'] },
            ]) ?? 'undecided';
            return { careerTrajectory };
        },
    },

    career_company_type: {
        id: 'career_company_type',
        message: () => `What kind of employer are you aiming for?`,
        quickReplies: () => [`Startup / Scale-up 🚀`, `Big Tech / Fortune 500 🏙️`, `Government / public sector`, `Nonprofit`, `Other`],
        next: () => 'career_remote',
        parse: (input) => {
            const careerCompanyType = normalizeToOption(input, [
                { value: 'startup' as const, keywords: ['startup', 'scale', '🚀'] },
                { value: 'bigtech' as const, keywords: ['big tech', 'fortune', 'large', '🏙'] },
                { value: 'government' as const, keywords: ['government', 'public'] },
                { value: 'nonprofit' as const, keywords: ['nonprofit', 'non-profit'] },
                { value: 'other' as const, keywords: ['other'] },
            ]) ?? 'other';
            return { careerCompanyType };
        },
    },

    career_remote: {
        id: 'career_remote',
        message: () => `What commute setup should I model?`,
        quickReplies: () => [`Fully remote 🏠`, `Hybrid (2–3 days/wk) 🔀`, `In-office / on-site 🏢`],
        next: () => 'career_layoff_risk',
        parse: (input) => {
            if (/remote|🏠/i.test(input)) return { remotePreference: 'remote' as const, commuteMonthly: 0 };
            if (/office|site|🏢/i.test(input)) return { remotePreference: 'office' as const, commuteMonthly: 280 };
            return { remotePreference: 'hybrid' as const, commuteMonthly: 150 };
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
        next: () => 'career_industry_volatility',
        parse: (input) => {
            const risk = normalizeToOption(input, [
                { value: 'moderate' as const, keywords: ['fairly', 'moderate', 'okay', 'decent', '⚖️'] },
                { value: 'low' as const, keywords: ['very', 'low', 'safe', 'stable', '🛡️'] },
                { value: 'high' as const, keywords: ['uncertain', 'higher', 'risk', 'worried', 'unstable', '⚠️', 'layoff'] },
            ]) ?? 'moderate';
            return { layoffRiskPerception: risk };
        },
    },

    career_industry_volatility: {
        id: 'career_industry_volatility',
        message: () => `How volatile is your industry?`,
        quickReplies: () => [`Very stable (healthcare, gov) 🏛️`, `Somewhat cyclical 📊`, `Volatile (startup, crypto, oil) 🎢`],
        next: () => 'career_unemployment_buffer',
        parse: (input) => {
            const industryVolatility = normalizeToOption(input, [
                { value: 'stable' as const, keywords: ['stable', 'healthcare', 'gov', '🏛'] },
                { value: 'volatile' as const, keywords: ['volatile', 'startup', 'crypto', 'oil', '🎢'] },
                { value: 'moderate' as const, keywords: ['somewhat', 'cyclical', 'moderate', '📊'] },
            ]) ?? 'moderate';
            return { industryVolatility };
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
        next: () => 'employer_benefits',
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

    employer_benefits: {
        id: 'employer_benefits',
        message: () => `Any extra employer benefits?`,
        quickReplies: () => [`Signing bonus`, `RSUs / equity`, `Tuition reimbursement`, `None of these`],
        next: () => 'health_insurance',
        parse: (input) => ({
            hasSigningBonus: /signing|bonus/i.test(input),
            hasRSUs: /rsu|equity|stock/i.test(input),
            hasTuitionReimbursement: /tuition|reimbursement/i.test(input),
        }),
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
        next: () => 'homeownership_goals',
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

    homeownership_goals: {
        id: 'homeownership_goals',
        message: () => `Any homeownership goal I should model?`,
        quickReplies: () => [`Yes, within 5 years 🏠`, `Someday, no rush 🤷`, `Never / prefer renting`, `Already own`],
        next: () => 'housing_monthly_amount',
        parse: (input) => {
            const homeTimeline = normalizeToOption(input, [
                { value: 'within5' as const, keywords: ['yes', 'within', '5', 'house', 'home', '🏠'] },
                { value: 'already' as const, keywords: ['already own'] },
                { value: 'never' as const, keywords: ['never', 'renting'] },
                { value: 'someday' as const, keywords: ['someday', 'rush', 'maybe', '🤷'] },
            ]) ?? 'someday';
            const dollarMatches = [...input.matchAll(/\$([\d,]+)/g)]
                .map((match) => Number(match[1].replace(/,/g, '')))
                .filter((value) => Number.isFinite(value));
            const amount = dollarMatches.length ? Math.max(...dollarMatches) : extractDollar(input)?.value;
            return {
                homeTimeline,
                ...(amount ? { downPaymentTarget: amount } : {}),
            };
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
        next: () => 'housing_utilities',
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

    housing_utilities: {
        id: 'housing_utilities',
        message: () => `What should I budget for utilities, internet, and parking?`,
        quickReplies: () => [`Included in rent`, `Under $150/mo`, `$150–$300/mo`, `$300+/mo`],
        next: () => 'housing_move_risk',
        parse: (input) => {
            if (/included/i.test(input)) return { utilitiesMonthly: 0, internetMonthly: 0, parkingMonthly: 0 };
            const nums = (input.match(/\d[\d,]*/g) ?? []).map((n) => Number(n.replace(/,/g, '')));
            if (nums.length >= 2 && !/150.*300/i.test(input)) {
                return { utilitiesMonthly: nums[0], internetMonthly: nums[1], parkingMonthly: nums[2] ?? 0 };
            }
            if (/under.*150/i.test(input)) return { utilitiesMonthly: 80, internetMonthly: 55, parkingMonthly: 0 };
            if (/150.*300/i.test(input)) return { utilitiesMonthly: 130, internetMonthly: 65, parkingMonthly: 0 };
            if (/300\+|over.*300/i.test(input)) return { utilitiesMonthly: 200, internetMonthly: 80, parkingMonthly: 0 };
            return { utilitiesMonthly: extractDollar(input)?.value ?? 130, internetMonthly: 65, parkingMonthly: 0 };
        },
    },

    housing_move_risk: {
        id: 'housing_move_risk',
        message: () => `How likely are you to move soon?`,
        quickReplies: () => [`Low — staying put`, `Medium — might move`, `High — actively planning to move`],
        next: () => 'lifestyle_transport',
        parse: (input) => {
            const housingMoveRisk = normalizeToOption(input, [
                { value: 'high' as const, keywords: ['high', 'actively'] },
                { value: 'medium' as const, keywords: ['medium', 'might'] },
                { value: 'low' as const, keywords: ['low', 'staying'] },
            ]) ?? 'low';
            return { housingMoveRisk };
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
        next: (input, profile) => profile.transportMode === 'lease' ? 'transport_lease_details' : 'transport_replacement_cycle',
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

    transport_lease_details: {
        id: 'transport_lease_details',
        message: () => `What are the lease term and mileage cap?`,
        quickReplies: () => [`36 months / 12k mi`, `24 months / 10k mi`, `Not sure`],
        next: () => 'transport_replacement_cycle',
        parse: (input) => {
            if (/not sure/i.test(input)) return { leaseTermMonths: 36, leaseMileageCap: 12000 };
            const nums = (input.match(/\d+/g) ?? []).map(Number);
            const term = nums[0] ?? 36;
            const miles = nums[1] ? (nums[1] < 1000 ? nums[1] * 1000 : nums[1]) : 12000;
            return { leaseTermMonths: term, leaseMileageCap: miles };
        },
    },

    transport_replacement_cycle: {
        id: 'transport_replacement_cycle',
        message: () => `How often do you expect to replace your vehicle?`,
        quickReplies: () => [`Every 3 years`, `Every 4–6 years`, `Every 7+ years`, `Only when needed`],
        next: () => 'lifestyle_food',
        parse: (input) => {
            if (/3/.test(input)) return { vehicleReplacementCycleYears: 3 };
            if (/4|5|6/.test(input)) return { vehicleReplacementCycleYears: 5 };
            return { vehicleReplacementCycleYears: 8 };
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
        next: () => 'conveniences',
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

    conveniences: {
        id: 'conveniences',
        message: () => `How convenience-heavy is your spending?`,
        quickReplies: () => [`Strictly lean 🧘`, `Just the basics (Music/TV) 📺`, `Heavy delivery / convenience`],
        next: () => 'spending_budgeting_style',
        parse: (input) => {
            const conveniences = normalizeToOption(input, [
                { value: 'lean' as const, keywords: ['lean', 'strict'] },
                { value: 'heavy_delivery' as const, keywords: ['heavy', 'delivery', 'convenience'] },
                { value: 'basic_subs' as const, keywords: ['basic', 'music', 'tv'] },
            ]) ?? 'basic_subs';
            return { conveniences };
        },
    },

    spending_awareness: {
        id: 'spending_awareness',
        message: () => `How closely do you track spending?`,
        quickReplies: () => [`I track everything 📊`, `I check sometimes`, `I have no idea where my money goes 😅`],
        next: () => 'spending_budgeting_style',
        parse: (input) => {
            const spendingAwareness = normalizeToOption(input, [
                { value: 'tracks' as const, keywords: ['track', 'everything', '📊'] },
                { value: 'unaware' as const, keywords: ['no idea', '😅'] },
                { value: 'occasional' as const, keywords: ['sometimes', 'check'] },
            ]) ?? 'occasional';
            return { spendingAwareness };
        },
    },

    spending_budgeting_style: {
        id: 'spending_budgeting_style',
        message: () => `What budgeting style sounds closest?`,
        quickReplies: () => [`Detailed category budget`, `Loose monthly target`, `Check balance only`, `No tracking`],
        next: () => 'spending_dining_frequency',
        parse: (input) => {
            if (/detailed|category/i.test(input)) return { budgetingStyle: 'detailed' as const, spendingAwareness: 'tracks' as const };
            if (/no tracking/i.test(input)) return { budgetingStyle: 'none' as const, spendingAwareness: 'unaware' as const };
            if (/balance/i.test(input)) return { budgetingStyle: 'balance_check' as const, spendingAwareness: 'occasional' as const };
            return { budgetingStyle: 'loose' as const, spendingAwareness: 'occasional' as const };
        },
    },

    spending_dining_frequency: {
        id: 'spending_dining_frequency',
        message: () => `How often do you eat out or order in?`,
        quickReplies: () => [`0–1 meals`, `2–4 meals`, `5–7 meals`, `8+ meals`],
        next: () => 'spending_subscription_amount',
        parse: (input) => {
            if (/0.*1/i.test(input)) return { eatOutMealsPerWeek: 1, food: 'strict_groceries' as const };
            if (/5.*7/i.test(input)) return { eatOutMealsPerWeek: 6, food: 'delivery_heavy' as const };
            if (/8\+|8/i.test(input)) return { eatOutMealsPerWeek: 9, food: 'delivery_heavy' as const };
            return { eatOutMealsPerWeek: 3, food: 'mix' as const };
        },
    },


    spending_subscription_amount: {
        id: 'spending_subscription_amount',
        message: () =>
            `📱 About how much do you spend per month on subscriptions and recurring apps/services?`,
        quickReplies: () => [`Under $50/mo`, `$50–$150/mo`, `$150+/mo`],
        placeholder: 'e.g. $85/mo',
        next: () => 'spending_impulse_frequency',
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

    spending_impulse_frequency: {
        id: 'spending_impulse_frequency',
        message: () => `How often do impulse purchases happen?`,
        quickReplies: () => [`Rarely`, `Monthly`, `Weekly`],
        next: () => 'spending_irregular_costs',
        parse: (input) => {
            if (/weekly/i.test(input)) return { impulseSpendFrequency: 'weekly' as const, spendingAwareness: 'unaware' as const };
            if (/monthly/i.test(input)) return { impulseSpendFrequency: 'monthly' as const, spendingAwareness: 'occasional' as const };
            return { impulseSpendFrequency: 'rare' as const, spendingAwareness: 'tracks' as const };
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
        next: () => 'debt_payments',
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

    debt_payments: {
        id: 'debt_payments',
        message: () => `How are you paying debt today?`,
        quickReplies: () => [`Just minimums`, `Paying extra`, `In deferment`],
        next: () => 'debt_account_details',
        parse: (input) => {
            const debtPaymentPhase = normalizeToOption(input, [
                { value: 'deferment' as const, keywords: ['defer'] },
                { value: 'accelerated' as const, keywords: ['extra', 'accelerated'] },
                { value: 'minimum' as const, keywords: ['minimum'] },
            ]) ?? 'minimum';
            return { debtPaymentPhase };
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
        next: () => 'wealth_tax_strategy',
        parse: (input) => {
            const risk = normalizeToOption(input, [
                { value: 'conservative' as const, keywords: ['sell', 'stop', 'loss', 'safe', 'scared', '😨', 'worried', 'protect'] },
                { value: 'aggressive' as const, keywords: ['buy', 'sale', 'more', 'opportunity', '🤑', 'love it'] },
                { value: 'moderate' as const, keywords: ['hold', 'wait', 'steady', 'calm', '😐', 'ride'] },
            ]);
            return { riskProfile: risk ?? 'moderate' };
        },
    },

    wealth_tax_strategy: {
        id: 'wealth_tax_strategy',
        message: () => `Which tax strategy do you prefer for retirement savings?`,
        quickReplies: () => [`Traditional — tax break now 📉`, `Roth — tax-free later 🌱`, `Mix of both ⚖️`, `Not sure yet 🤷`],
        next: () => 'wealth_liquidity_pref',
        parse: (input) => {
            const taxStrategyPreference = normalizeToOption(input, [
                { value: 'traditional' as const, keywords: ['traditional', 'tax break'] },
                { value: 'roth' as const, keywords: ['roth', 'tax-free'] },
                { value: 'balanced' as const, keywords: ['mix', 'both', 'balanced'] },
                { value: 'unsure' as const, keywords: ['not sure', 'unsure'] },
            ]) ?? 'unsure';
            return { taxStrategyPreference };
        },
    },

    wealth_liquidity_pref: {
        id: 'wealth_liquidity_pref',
        message: () => `How do you balance investing versus cash flexibility?`,
        quickReplies: () => [`Max investing — growth first 📈`, `Balanced approach ⚖️`, `Keep more cash on hand 💵`],
        next: () => 'wealth_auto_invest',
        parse: (input) => {
            const liquidityPreference = normalizeToOption(input, [
                { value: 'max_invest' as const, keywords: ['max', 'growth', 'investing'] },
                { value: 'cash_heavy' as const, keywords: ['cash', 'hand'] },
                { value: 'balanced' as const, keywords: ['balanced'] },
            ]) ?? 'balanced';
            return { liquidityPreference };
        },
    },

    wealth_auto_invest: {
        id: 'wealth_auto_invest',
        message: () => `How automated is your investing?`,
        quickReplies: () => [`Auto-invest (set and forget) 🤖`, `Manual (I choose timing) 🎯`, `Haven't started investing yet 🌱`],
        next: () => 'short_term_goals',
        parse: (input) => {
            const autoInvestBehavior = normalizeToOption(input, [
                { value: 'auto' as const, keywords: ['auto', 'set and forget'] },
                { value: 'manual' as const, keywords: ['manual', 'timing'] },
                { value: 'not_yet' as const, keywords: ["haven't", 'not yet', 'started'] },
            ]) ?? 'not_yet';
            return { autoInvestBehavior };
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
        next: () => 'financial_literacy',
        parse: (input, profile) => {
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

            // Derive all monthly expenses now that all lifestyle questions are complete
            const expenses = deriveMonthlyExpenses({ ...profile, shortTermGoal: goal ?? 'none' });
            result.derivedRent = expenses.rent;
            result.derivedTransportCost = expenses.transport;
            result.derivedGroceryCost = expenses.groceries;
            result.derivedHobbyBudget = expenses.hobbies;
            result.derivedConvenienceCost = expenses.conveniences;
            result.derivedHealthInsuranceCost = expenses.healthInsurance;
            result.derivedMonthlyExpenses = expenses.total;

            return result;
        },
    },

    financial_literacy: {
        id: 'financial_literacy',
        message: () => `How comfortable are you with personal finance concepts?`,
        quickReplies: () => [`Total beginner 🐣`, `I know the basics 📖`, `Pretty savvy 🧠`, `Expert`],
        next: () => 'safety_net',
        parse: (input) => {
            const financialLiteracy = normalizeToOption(input, [
                { value: 'beginner' as const, keywords: ['beginner', '🐣'] },
                { value: 'savvy' as const, keywords: ['savvy', '🧠'] },
                { value: 'expert' as const, keywords: ['expert'] },
                { value: 'basic' as const, keywords: ['basic', 'basics', '📖'] },
            ]) ?? 'basic';
            return { financialLiteracy };
        },
    },

    safety_net: {
        id: 'safety_net',
        message: () => `Last one: if an emergency hit, where would the first dollar come from?`,
        quickReplies: () => [`I have cash ready 💵`, `It's going on the card 💳`, `Family could help`],
        next: () => 'done',
        parse: (input, profile) => {
            const emergencyReady = /card|💳/i.test(input)
                ? 'card' as const
                : /family/i.test(input)
                    ? 'family' as const
                    : 'cash' as const;
            const cash = extractDollar(input);
            const months = input.match(/(\d+)\s*months?/i);
            const expenses = deriveMonthlyExpenses(profile);
            return {
                emergencyReady,
                ...(cash ? { liquidCash: cash.value } : {}),
                ...(months ? { emergencyFundMonths: Number(months[1]) } : {}),
                derivedRent: expenses.rent,
                derivedTransportCost: expenses.transport,
                derivedGroceryCost: expenses.groceries,
                derivedHobbyBudget: expenses.hobbies,
                derivedConvenienceCost: expenses.conveniences,
                derivedHealthInsuranceCost: expenses.healthInsurance,
                derivedMonthlyExpenses: expenses.total,
            };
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
    'relationship_status', 'relationship_finance_merge', 'relationship_marriage_timeline',
    'relationship_partner_income', 'relationship_partner_debt',
    'family_planning', 'family_dependents_count', 'family_childcare', 'family_support',
    // Career & Income
    'career_college', 'career_grad_school', 'career_field', 'career_salary_confirm', 'career_salary_custom',
    'salary_growth', 'career_trajectory', 'career_company_type', 'career_remote',
    'career_layoff_risk', 'career_industry_volatility', 'career_unemployment_buffer',
    'side_income', 'employer_401k', 'employer_benefits', 'health_insurance',
    // Lifestyle & Expenses
    'lifestyle_housing', 'homeownership_goals', 'housing_monthly_amount',
    'housing_utilities', 'housing_move_risk',
    'lifestyle_transport', 'transport_vehicle_payment', 'transport_running_costs',
    'transport_lease_details', 'transport_replacement_cycle',
    'lifestyle_food', 'hobbies', 'conveniences', 'spending_awareness',
    'spending_budgeting_style', 'spending_dining_frequency',
    'spending_subscription_amount', 'spending_impulse_frequency', 'spending_irregular_costs',
    // Debt & Savings
    'lifestyle_debt', 'debt_breakdown', 'debt_payments', 'debt_account_details',
    'investments_savings', 'existing_accounts', 'investments_risk',
    'wealth_tax_strategy', 'wealth_liquidity_pref', 'wealth_auto_invest',
    // Goals & Wrap-up
    'short_term_goals', 'financial_literacy', 'safety_net', 'done',
];
