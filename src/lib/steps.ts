// ============================================================
//  steps.ts — Branching intake step definitions (V4 — 34 steps)
//  Uses brain.ts for contextual messages and parser.ts for NLP
// ============================================================

import type { UserProfile, StepId } from './types';
import {
    housingContext, transportContext, salaryWithCOL, commentOnHorizon,
    hobbyCostNote, riskPersonality, debtPaymentEstimate,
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

function isCollegeYes(input: string) {
    const lower = input.toLowerCase();
    const negativeCollege =
        isNegation(input)
        || /didn'?t\s+go|did\s+not\s+go|never\s+went|no\s+college|no\s+university|not\s+in\s+college/i.test(lower);
    if (negativeCollege) return false;
    return /yes|college|grad|university|school/i.test(lower);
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
            return { age: age.value, retirementAge: retirementAge.value };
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

    // -- RELATIONSHIP STATUS (NEW) --
    relationship_status: {
        id: 'relationship_status',
        message: () =>
            `👫 Are you planning to tackle finances **solo**, or will you have a **partner** combining income and expenses with you?`,
        quickReplies: () => [`Solo 🧍`, `With a partner 👫`, `It's complicated 🤷`],
        next: () => 'family_planning',
        parse: (input) => {
            const hasPartner = /partner|together|married|couple|👫|with/i.test(input) && !/solo|alone|single|🧍|complicated|🤷/i.test(input);
            return { hasPartner };
        },
    },

    // -- FAMILY PLANNING (NEW) --
    family_planning: {
        id: 'family_planning',
        message: (p) => {
            const partnerNote = p.hasPartner ? ` (with your partner)` : '';
            return `👶 Are kids on the horizon${partnerNote} in the next 5–10 years? No judgment either way — but kids cost an average of **$17,000/year**, and that changes your savings trajectory significantly.`;
        },
        quickReplies: () => [`No kids planned 🚫`, `Maybe in 5+ years`, `Within 2–3 years`, `Already have kids`],
        next: () => 'career_college',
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

    // ════════════════════════════════════════════════════════════
    //  CAREER & INCOME
    // ════════════════════════════════════════════════════════════

    career_college: {
        id: 'career_college',
        message: () =>
            `🎓 Let's talk career. Are you currently in college or a recent grad?`,
        quickReplies: () => [`Yes, in college / recent grad 🎓`, `No, I didn't go to college`],
        next: (input) =>
            isCollegeYes(input)
                ? 'career_grad_school'
                : 'career_field',
        parse: (input) => ({
            wentToCollege: isCollegeYes(input),
        }),
    },

    career_grad_school: {
        id: 'career_grad_school',
        message: () =>
            `Are you heading straight into the workforce, or are you planning a **Master's or Doctorate** first?`,
        quickReplies: () => [
            `Straight to work 💼`,
            `Master's degree 🎓`,
            `Doctorate / PhD 🔬`,
        ],
        next: () => 'career_field',
        parse: (input) => {
            const lower = input.toLowerCase();
            if (/doctor|phd|ph\.d/i.test(lower)) return { pursuingGradSchool: true, gradLevel: 'doctorate' };
            if (/master|mba|m\.s/i.test(lower)) return { pursuingGradSchool: true, gradLevel: 'masters' };
            return { pursuingGradSchool: false, gradLevel: 'none' };
        },
    },

    career_field: {
        id: 'career_field',
        message: (p) =>
            p.wentToCollege
                ? `💼 What is your major or the specific field you're entering into?`
                : `💼 What is your current or planned career field?`,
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

    // -- CAREER TRAJECTORY (NEW) --
    career_trajectory: {
        id: 'career_trajectory',
        message: (p) =>
            `🗺️ Great! Looking further ahead in **${p.career || 'your field'}** — are you aiming for **management/leadership**, or would you rather stay an **individual contributor** and go deep on your craft?`,
        quickReplies: () => [
            `Management & leadership 👔`,
            `Individual contributor / specialist 🔬`,
            `Not sure yet 🤷`,
        ],
        next: () => 'career_company_type',
        parse: (input) => {
            const lower = input.toLowerCase();
            if (/manag|lead|director|vp|exec|boss|👔/i.test(lower)) return { careerTrajectory: 'management' as const };
            if (/individual|ic|specialist|engineer|contribut|expert|deep|🔬/i.test(lower)) return { careerTrajectory: 'ic' as const };
            return { careerTrajectory: 'undecided' as const };
        },
    },

    // -- CAREER COMPANY TYPE (NEW) --
    career_company_type: {
        id: 'career_company_type',
        message: () =>
            `🏢 What type of **employer** are you targeting? This shapes everything from salary ceiling to job security to culture.`,
        quickReplies: () => [
            `Big Tech / Fortune 500 🏙️`,
            `Startup / Scale-up 🚀`,
            `Government / Public sector 🏛️`,
            `Non-profit / Education 🎓`,
        ],
        next: () => 'career_remote',
        parse: (input) => {
            const lower = input.toLowerCase();
            if (/big tech|faang|fortune|corporation|enterprise|🏙️/i.test(lower)) return { careerCompanyType: 'bigtech' as const };
            if (/startup|scale|venture|seed|🚀/i.test(lower)) return { careerCompanyType: 'startup' as const };
            if (/government|federal|state|public sector|civil|🏛️/i.test(lower)) return { careerCompanyType: 'government' as const };
            if (/non.?profit|ngo|education|university|school|🎓/i.test(lower)) return { careerCompanyType: 'nonprofit' as const };
            return { careerCompanyType: 'other' as const };
        },
    },

    // -- CAREER REMOTE PREFERENCE (NEW) --
    career_remote: {
        id: 'career_remote',
        message: () =>
            `🌐 Last career question — do you prefer **remote work**, an **in-office** environment, or somewhere in between? This affects salary negotiations and city cost-of-living planning.`,
        quickReplies: () => [
            `Fully remote 🏠`,
            `Hybrid (2–3 days/wk) 🔀`,
            `In-office / on-site 🏢`,
        ],
        next: () => 'side_income',
        parse: (input) => {
            const lower = input.toLowerCase();
            if (/remote|home|wfh|🏠/i.test(lower)) return { remotePreference: 'remote' as const };
            if (/hybrid|2|3|part|🔀/i.test(lower)) return { remotePreference: 'hybrid' as const };
            if (/office|on.?site|in.person|🏢/i.test(lower)) return { remotePreference: 'office' as const };
            return { remotePreference: 'hybrid' as const };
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
            if (isNegation(input) || /no side|nothing|none/i.test(input)) return { sideIncome: 0 };
            if (/under.*500|<.*500/i.test(input)) return { sideIncome: 250 };
            if (/500.*2k|500.*2,?000/i.test(input)) return { sideIncome: 1000 };
            if (/2k\+|2,?000\+|over.*2/i.test(input)) return { sideIncome: 3000 };
            const result = extractDollar(input);
            return { sideIncome: result?.value ?? 0 };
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
            if (/no match|no 401|none|not offered/i.test(input)) return { employer401kMatch: 0 };
            if (/not sure|don'?t know|unsure/i.test(input)) return { employer401kMatch: 0.03 }; // assume modest 3%
            // Try to extract a percentage
            const pctMatch = input.match(/(\d+)\s*%/);
            if (pctMatch) return { employer401kMatch: parseInt(pctMatch[1]) / 100 };
            if (/yes|match|they do/i.test(input)) return { employer401kMatch: 0.06 }; // default 6%
            return { employer401kMatch: 0 };
        },
    },

    // -- EMPLOYER BENEFITS (NEW) --
    employer_benefits: {
        id: 'employer_benefits',
        message: () =>
            `🎁 Any of these perks at your job? They affect your real compensation significantly.`,
        quickReplies: () => [
            `Signing bonus 💰`,
            `Stock options / RSUs 📈`,
            `Tuition reimbursement 📚`,
            `None of these`,
        ],
        next: () => 'health_insurance',
        parse: (input) => {
            const lower = input.toLowerCase();
            return {
                hasSigningBonus: /sign|bonus|💰/i.test(lower),
                hasRSUs: /stock|rsu|option|equity|📈/i.test(lower),
                hasTuitionReimbursement: /tuition|reimburs|education|📚/i.test(lower),
            };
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
            return { healthInsurance: insurance ?? 'employer' };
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
            ]);
            return { housing: housing ?? 'solo_rent' };
        },
    },

    // -- HOMEOWNERSHIP GOALS (NEW) --
    homeownership_goals: {
        id: 'homeownership_goals',
        message: (p) => {
            const city = getEffectiveCityData(p);
            const medianHome = Math.round(city.medianRent1BR * 12 * 20); // rough home price estimate
            const downPayment = formatDollar(Math.round(medianHome * 0.2));
            return `🏠 Are you dreaming of owning a home someday? In your area, a 20% down payment could be around **${downPayment}**. When are you aiming for?`;
        },
        quickReplies: () => [
            `Yes, within 5 years 🏠`,
            `Someday, no rush 🤷`,
            `Renting forever is fine 🔑`,
            `Already own ✅`,
        ],
        next: () => 'lifestyle_transport',
        parse: (input) => {
            const timeline = normalizeToOption(input, [
                { value: 'within5' as const, keywords: ['5', 'within', 'soon', 'asap', '🏠', 'yes'] },
                { value: 'never' as const, keywords: ['never', 'rent', 'forever', '🔑', 'no'] },
                { value: 'already' as const, keywords: ['already', 'own', '✅'] },
                { value: 'someday' as const, keywords: ['someday', 'eventually', 'maybe', 'rush', '🤷', 'no rush'] },
            ]);
            return { homeTimeline: timeline ?? 'someday' };
        },
    },

    lifestyle_transport: {
        id: 'lifestyle_transport',
        message: (p) => transportContext(p),
        quickReplies: () => [
            `Finance a car 🚘`,
            `Public transit 🚇`,
            `I already own a car ✅`,
        ],
        next: () => 'lifestyle_food',
        parse: (input) => {
            const transport = normalizeToOption(input, [
                { value: 'transit' as const, keywords: ['transit', 'public', 'bus', 'metro', 'subway', 'train', '🚇'] },
                { value: 'own_car' as const, keywords: ['own', 'already', 'paid off', '✅'] },
                { value: 'car_finance' as const, keywords: ['finance', 'car', 'buy', 'lease', '🚘'] },
            ]);
            return { transport: transport ?? 'car_finance' };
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
        message: (p) => {
            const hobbyNote = hobbyCostNote(p);
            return `📱 *${hobbyNote}*\n\nHow heavy is your rotation on subscriptions and food delivery apps? Be honest!`;
        },
        quickReplies: () => [
            `Heavy on delivery apps 🍔`,
            `Just the basics (Music/TV) 📺`,
            `Strictly lean 🧘`,
        ],
        next: () => 'spending_awareness',
        parse: (input) => {
            const conveniences = normalizeToOption(input, [
                { value: 'heavy_delivery' as const, keywords: ['heavy', 'delivery', 'doordash', 'uber', 'grubhub', 'frequent', 'lot', '🍔'] },
                { value: 'lean' as const, keywords: ['lean', 'minimal', 'strict', 'nothing', 'bare', '🧘'] },
                { value: 'basic_subs' as const, keywords: ['basic', 'spotify', 'netflix', 'music', 'tv', 'streaming', '📺'] },
            ]);
            return { conveniences: conveniences ?? 'basic_subs' };
        },
    },

    // -- SPENDING AWARENESS (NEW) --
    spending_awareness: {
        id: 'spending_awareness',
        message: () =>
            `📊 Do you currently **track your spending** (budgeting app, spreadsheet, etc.), or are you more of a "check the bank balance" type?`,
        quickReplies: () => [
            `I track everything 📊`,
            `I check occasionally 👀`,
            `I have no idea where my money goes 😅`,
        ],
        next: () => 'lifestyle_debt',
        parse: (input) => {
            const awareness = normalizeToOption(input, [
                { value: 'tracks' as const, keywords: ['track', 'budget', 'spreadsheet', 'app', 'ynab', 'mint', '📊'] },
                { value: 'unaware' as const, keywords: ['no idea', 'don\'t know', 'clueless', '😅', 'no clue'] },
                { value: 'occasional' as const, keywords: ['occasional', 'sometimes', 'check', 'balance', '👀'] },
            ]);
            return { spendingAwareness: awareness ?? 'occasional' };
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

    // -- DEBT PAYMENTS (NEW — conditional: only if debt > 0) --
    debt_payments: {
        id: 'debt_payments',
        message: (p) => {
            const debt = p.debtAmount ?? 0;
            const rate = p.debtBreakdown === 'credit_card' ? 0.24 : 0.055;
            const minPayment = Math.round((debt * (rate / 12)) * 1.02);
            return `💸 Are you currently making payments on that debt? The **minimum** on your ${formatDollar(debt)} is roughly **${formatDollar(minPayment)}/mo** — but paying more speeds things up dramatically.`;
        },
        quickReplies: () => [
            `Just minimums`,
            `More than minimums 💪`,
            `Not paying yet (still in school) 📚`,
        ],
        next: () => 'investments_savings',
        parse: (input) => {
            const phase = normalizeToOption(input, [
                { value: 'accelerated' as const, keywords: ['more', 'extra', 'aggressive', '💪', 'above'] },
                { value: 'deferment' as const, keywords: ['not paying', 'school', 'deferred', 'grace', '📚', 'haven\'t started'] },
                { value: 'minimum' as const, keywords: ['minimum', 'min', 'just', 'basic'] },
            ]);
            return { debtPaymentPhase: phase ?? 'minimum' };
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
        next: () => 'financial_literacy',
        parse: (input) => {
            const goal = normalizeToOption(input, [
                { value: 'travel' as const, keywords: ['travel', 'trip', 'vacation', '✈️'] },
                { value: 'wedding' as const, keywords: ['wedding', 'marriage', 'ring', '💍'] },
                { value: 'house_down' as const, keywords: ['down payment', 'house', 'home', '🏠'] },
                { value: 'car' as const, keywords: ['car', 'vehicle', 'auto', '🚗'] },
                { value: 'none' as const, keywords: ['nothing', 'none', 'no', 'not really', 'nope'] },
            ]);
            return { shortTermGoal: goal ?? 'none' };
        },
    },

    // -- FINANCIAL LITERACY (NEW) --
    financial_literacy: {
        id: 'financial_literacy',
        message: () =>
            `📖 How would you rate your **financial knowledge** right now? Be honest — this helps me calibrate how much detail to put in your action plan.`,
        quickReplies: () => [
            `Total beginner 🐣`,
            `I know the basics 📖`,
            `Pretty savvy 🧠`,
            `Finance major 🎓`,
        ],
        next: () => 'safety_net',
        parse: (input) => {
            const literacy = normalizeToOption(input, [
                { value: 'beginner' as const, keywords: ['beginner', 'new', 'start', 'nothing', '🐣', 'total'] },
                { value: 'basic' as const, keywords: ['basic', 'some', 'know', '📖'] },
                { value: 'savvy' as const, keywords: ['savvy', 'pretty', 'good', 'well', '🧠'] },
                { value: 'expert' as const, keywords: ['expert', 'finance major', 'professional', '🎓', 'advanced'] },
            ]);
            return { financialLiteracy: literacy ?? 'basic' };
        },
    },

    safety_net: {
        id: 'safety_net',
        message: () =>
            `🛡️ Almost done! Imagine you just graduated and your laptop immediately dies. Do you have a cash cushion to handle a **$1,000 emergency**, or would that go straight on a credit card?\n\n*(No judgment — we're figuring out your first savings priority!)*`,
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

            // Derive all monthly expenses now that lifestyle questions are complete
            const withEmergency = { ...profile, emergencyReady };
            const expenses = deriveMonthlyExpenses(withEmergency);

            return {
                emergencyReady,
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
    'location_destination', 'relationship_status', 'family_planning',
    // Career & Income
    'career_college', 'career_grad_school', 'career_field',
    'career_salary_confirm', 'career_salary_custom',
    'salary_growth', 'career_trajectory', 'career_company_type', 'career_remote',
    'side_income', 'employer_401k', 'employer_benefits', 'health_insurance',
    // Lifestyle & Expenses
    'lifestyle_housing', 'homeownership_goals', 'lifestyle_transport', 'lifestyle_food',
    'hobbies', 'conveniences', 'spending_awareness',
    // Debt & Savings
    'lifestyle_debt', 'debt_breakdown', 'debt_payments',
    'investments_savings', 'existing_accounts', 'investments_risk',
    // Goals & Wrap-up
    'short_term_goals', 'financial_literacy', 'safety_net', 'done',
];
