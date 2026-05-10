// ============================================================
//  brain.ts — Contextual AI message generators + financial estimators
//  Pure functions — all inputs explicit, no side effects
// ============================================================

import type { UserProfile } from './types';
import type { LookupResult } from './dataService';
import { getEffectiveCityData, getEffectiveCity, NATIONAL_AVERAGE } from './cityData';
import { formatDollar } from './parser';

// ---- Salary estimates by career keyword (BLS 2024 averages) ----
const SALARY_BASE: Array<{ keywords: string[]; base: number; label: string }> = [
    { keywords: ['software', 'swe', 'full stack', 'fullstack', 'frontend', 'backend', 'web dev'], base: 105000, label: 'Software Engineer' },
    { keywords: ['data scientist', 'data science', 'machine learning', 'ml engineer', 'ai engineer'], base: 115000, label: 'Data Scientist' },
    { keywords: ['data analyst', 'data analytics'], base: 72000, label: 'Data Analyst' },
    { keywords: ['information technology', 'information systems', 'it support', 'help desk', 'sysadmin'], base: 75000, label: 'IT Specialist' },
    { keywords: ['cybersecurity', 'security analyst', 'infosec'], base: 95000, label: 'Cybersecurity Analyst' },
    { keywords: ['cloud', 'devops', 'site reliability', 'sre', 'infrastructure'], base: 112000, label: 'Cloud/DevOps Engineer' },
    { keywords: ['product manager', 'product management', 'pm '], base: 105000, label: 'Product Manager' },
    { keywords: ['ux', 'ui designer', 'product design', 'user experience'], base: 80000, label: 'UX/Product Designer' },
    { keywords: ['graphic design', 'graphic designer'], base: 52000, label: 'Graphic Designer' },
    { keywords: ['nursing', 'nurse', 'rn ', 'registered nurse'], base: 77000, label: 'Registered Nurse' },
    { keywords: ['physical therapy', 'physical therapist', 'pt '], base: 80000, label: 'Physical Therapist' },
    { keywords: ['physician', 'doctor', 'md '], base: 220000, label: 'Physician' },
    { keywords: ['pharmacist', 'pharmacy'], base: 128000, label: 'Pharmacist' },
    { keywords: ['dentist', 'dental'], base: 160000, label: 'Dentist' },
    { keywords: ['teacher', 'educator', 'k-12', 'elementary', 'middle school', 'high school teacher'], base: 50000, label: 'K-12 Teacher' },
    { keywords: ['professor', 'university faculty'], base: 85000, label: 'Professor' },
    { keywords: ['social work', 'social worker', 'counselor', 'therapist'], base: 50000, label: 'Social Worker' },
    { keywords: ['psychology', 'psychologist'], base: 55000, label: 'Psychologist' },
    { keywords: ['marketing manager', 'marketing director'], base: 75000, label: 'Marketing Manager' },
    { keywords: ['marketing', 'digital marketing', 'content marketing'], base: 58000, label: 'Marketing Specialist' },
    { keywords: ['accountant', 'accounting', 'cpa'], base: 68000, label: 'Accountant' },
    { keywords: ['financial analyst', 'finance analyst', 'investment analyst'], base: 82000, label: 'Financial Analyst' },
    { keywords: ['investment banking', 'investment banker', 'ibd'], base: 140000, label: 'Investment Banker' },
    { keywords: ['finance', 'financial planning', 'financial advisor'], base: 68000, label: 'Finance Professional' },
    { keywords: ['lawyer', 'attorney', 'law '], base: 90000, label: 'Lawyer (entry-level)' },
    { keywords: ['paralegal'], base: 55000, label: 'Paralegal' },
    { keywords: ['engineer', 'mechanical engineer', 'civil engineer', 'electrical engineer'], base: 80000, label: 'Engineer' },
    { keywords: ['architect'], base: 80000, label: 'Architect' },
    { keywords: ['business', 'business administration', 'business management'], base: 58000, label: 'Business Graduate' },
    { keywords: ['human resources', 'hr ', 'recruiter', 'talent acquisition'], base: 58000, label: 'HR Professional' },
    { keywords: ['supply chain', 'logistics', 'operations manager'], base: 65000, label: 'Supply Chain/Operations' },
    { keywords: ['journalist', 'reporter', 'media', 'communications'], base: 48000, label: 'Communications/Media' },
    { keywords: ['sales', 'account executive', 'business development', 'bdr', 'sdr'], base: 62000, label: 'Sales Professional' },
    { keywords: ['real estate', 'realtor', 'property manager'], base: 55000, label: 'Real Estate Professional' },
    { keywords: ['construction', 'project manager', 'contractor'], base: 72000, label: 'Construction/PM' },
];

/**
 * Estimates national base salary for a given career string.
 * Returns { base, label } — base is the national median starting salary.
 */
export function estimateSalary(career: string): { base: number; label: string } {
    const lower = career.toLowerCase();
    for (const entry of SALARY_BASE) {
        if (entry.keywords.some(kw => lower.includes(kw.trim()))) {
            return { base: entry.base, label: entry.label };
        }
    }
    return { base: 58000, label: career };
}

/**
 * Applies COL multiplier to a base salary.
 * Salaries don't scale linearly with COL — we use a dampened 60% pass-through.
 */
export function adjustSalaryForCity(baseSalary: number, colMultiplier: number): number {
    const dampened = 1 + (colMultiplier - 1) * 0.6;
    return Math.round((baseSalary * dampened) / 1000) * 1000;
}

// ============================================================
//  CONTEXTUAL MESSAGE GENERATORS
//  Each function returns a string fragment injected into steps.
// ============================================================

/**
 * Acknowledges the user's future city with data context.
 * Used in housing/transport steps.
 */
export function greetWithCity(p: Partial<UserProfile>): string {
    const city = getEffectiveCityData(p);
    const cityName = city.name !== NATIONAL_AVERAGE.name
        ? `**${city.name}**`
        : 'your area';
    return `Since you're heading to ${cityName}`;
}

/**
 * Comments on time horizon relative to age and retirement goal.
 */
export function commentOnHorizon(p: Partial<UserProfile>): string {
    const years = (p.retirementAge ?? 65) - (p.age ?? 22);
    if (years >= 35) return `With **${years} years** until retirement, you have a serious compounding runway — time is your biggest asset.`;
    if (years >= 20) return `With **${years} years** until retirement, you're in a great spot to build real wealth.`;
    return `With **${years} years** until retirement, your plan needs to be more deliberate — but it's very achievable.`;
}

/**
 * Generates the salary confirmation message.
 * If realData (from BLS API) is provided, uses cited live figures.
 * Otherwise falls back to COL-adjusted brain estimate.
 */
export function salaryWithCOL(p: Partial<UserProfile>, realData?: LookupResult | null): string {
    const cityName = getEffectiveCity(p) || 'your area';

    if (realData?.salary) {
        // ── Real BLS data path ──
        const { lo, hi, label, source, isEstimated } = realData.salary;
        const loFmt = formatDollar(lo);
        const hiFmt = formatDollar(hi);
        const sourceTag = isEstimated ? '*(estimated)*' : `*(Source: ${source})*`;

        let msg = `📊 Based on real data for a **${label}** role in **${cityName}**, starting salaries run **${loFmt} – ${hiFmt}**. ${sourceTag}\n\n`;

        // Tax note from real data
        if (realData.taxes) {
            const { stateType, stateName, topMarginalRate, stateEffectiveRate, federalEffectiveRate, notes } = realData.taxes;
            const totalEffective = Math.round((stateEffectiveRate + federalEffectiveRate) * 100);
            if (stateType === 'none') {
                msg += `✅ *${stateName} has **no state income tax** — more take-home pay for you.*\n\n`;
            } else {
                const topPct = (topMarginalRate * 100).toFixed(1);
                const typeLabel = stateType === 'flat' ? `flat ${topPct}% rate` : `rates up to ${topPct}%`;
                msg += `⚠️ *${stateName} has ${typeLabel} — combined with federal, expect ~${totalEffective}% effective rate on this income.${notes ? ' ' + notes + '.' : ''}*\n\n`;
            }
        }
        msg += `Should we use that range as your baseline, or do you have a specific number in mind?`;
        return msg;
    }

    // ── Fallback: brain.ts COL-adjusted estimate ──
    const { base, label } = estimateSalary(p.career ?? '');
    const cityData = getEffectiveCityData(p);
    const adjusted = adjustSalaryForCity(base, cityData.colIndex / 100);
    const lo = formatDollar(Math.round(adjusted * 0.94 / 1000) * 1000);
    const hi = formatDollar(Math.round(adjusted * 1.06 / 1000) * 1000);
    const isAdjusted = Math.abs(adjusted - base) > 2000;

    let msg = `📊 Based on BLS estimates for an entry-level **${label}**`;
    msg += isAdjusted
        ? ` in **${cityName}** (COL-adjusted from the $${Math.round(base / 1000)}K national avg)`
        : ` in your area`;
    msg += `, starting salaries typically run **${lo} – ${hi}** *(estimated)*.\n\n`;

    if (cityData.incomeTaxRate > 0.07) {
        msg += `⚠️ *${cityData.name.split(',')[1]?.trim() ?? 'Your state'} has a ${(cityData.incomeTaxRate * 100).toFixed(1)}% state income tax.*\n\n`;
    } else if (cityData.incomeTaxRate === 0) {
        msg += `✅ *${cityData.name.split(',')[1]?.trim() ?? 'Your state'} has **no state income tax**.*\n\n`;
    }
    msg += `Should we use that range as your baseline, or do you have a specific number in mind?`;
    return msg;
}

/**
 * Adds housing context to the housing question.
 */
export function housingContext(p: Partial<UserProfile>): string {
    const city = getEffectiveCityData(p);
    const cityName = city.name !== NATIONAL_AVERAGE.name ? city.name : null;
    const soloRent = formatDollar(city.medianRent1BR);
    const roommateShare = formatDollar(Math.round(city.medianRent2BR / 2));

    const intro = cityName
        ? `🏠 ${greetWithCity(p)}, a solo 1-BR apartment typically runs **${soloRent}/mo**. With roommates, you're looking at around **${roommateShare}/mo** each.`
        : `🏠 A solo 1-BR averages **${soloRent}/mo** nationally. Splitting with a roommate drops that to ~**${roommateShare}/mo**.`;

    return `${intro}\n\nHow do you picture your housing situation in those first few years post-grad?`;
}

/**
 * Adds transit cost context to the transport question.
 */
export function transportContext(p: Partial<UserProfile>): string {
    const city = getEffectiveCityData(p);
    const hasTransit = city.transitMonthly > 0;
    const transitCost = formatDollar(city.transitMonthly);
    const cityBase = city.name !== NATIONAL_AVERAGE.name ? `In ${city.name.split(',')[0]}, ` : '';

    const transitNote = hasTransit
        ? `${cityBase}a monthly transit pass runs **${transitCost}/mo**.`
        : `${cityBase}public transit is limited, so most people rely on a car.`;

    return `🚗 How will you get around? ${transitNote}\n\nAre you planning to finance a car, rely on public transit, or do you already own one?`;
}

/**
 * Acknowledges hobby choice and explains the budget impact.
 */
export function hobbyCostNote(p: Partial<UserProfile>): string {
    switch (p.hobbies) {
        case 'tech_gaming':
            return `🖥️ Tech & gaming budgets tend to spike — PC upgrades, peripherals, home lab electricity. We'll add a **$125/mo sinking fund** for that.`;
        case 'sports_fitness':
            return `🏋️ Gym memberships, gear, and sports leagues add up. We'll budget **$80/mo** for fitness & sports.`;
        case 'travel_events':
            return `🎟️ Concerts, travel, and events are the fun part of life — and budget spikes. We'll set aside **$200/mo** for experiences.`;
        default:
            return `🤹 Spreading across hobbies keeps things balanced. We'll allocate **$100/mo** for lifestyle spending.`;
    }
}

/**
 * Contextual risk tolerance comment based on time horizon + risk choice.
 */
export function riskPersonality(p: Partial<UserProfile>): string {
    const years = (p.retirementAge ?? 65) - (p.age ?? 22);
    const risk = p.riskProfile ?? 'moderate';

    if (risk === 'aggressive' && years >= 30) {
        return `🤑 With your **aggressive** profile and **${years}+ year runway**, you can weather market dips and harness compound growth — historically averaging ~9% annually in a diversified stock portfolio.`;
    }
    if (risk === 'conservative' && years >= 30) {
        return `🛡️ A **conservative** approach with **${years} years** ahead means slower growth but better sleep. We'll model a balanced 60/40 portfolio (~5.5% avg return).`;
    }
    if (risk === 'moderate') {
        return `⚖️ A **moderate** profile works well here — diversified across stocks and bonds, targeting ~7% average annual returns.`;
    }
    return `Your risk profile combined with your time horizon shapes the growth rate we'll use in your projection.`;
}

/**
 * Generates a debt repayment note with estimated monthly payment.
 */
export function debtPaymentEstimate(p: Partial<UserProfile>): string {
    const debt = p.debtAmount ?? 0;
    if (debt === 0) return `🎉 Starting debt-free is a significant advantage — more of your income goes directly to wealth-building from day one.`;
    const rate = 0.055; // avg student loan rate
    const months = 120; // 10-year standard plan
    const monthlyPayment = Math.round((debt * (rate / 12)) / (1 - Math.pow(1 + rate / 12, -months)));
    return `📉 On a standard 10-year repayment plan at ~5.5%, your **${formatDollar(debt)}** in debt would cost roughly **${formatDollar(monthlyPayment)}/mo**. We'll build that into your budget automatically.`;
}

/**
 * Generates the emergency fund goal message.
 */
export function emergencyGoal(p: Partial<UserProfile>): string {
    const city = getEffectiveCityData(p);
    const bufferMonths = p.unemploymentBufferMonths ?? 3;
    // Rough monthly expenses estimate
    const monthlyEst = Math.round((city.medianRent1BR * 0.8 + 600) / 100) * 100;
    const fundGoal = monthlyEst * bufferMonths;

    const riskNote = p.layoffRiskPerception === 'high' || p.industryVolatility === 'volatile'
        ? ` Given your career risk assessment, we're targeting a **${bufferMonths}-month** buffer instead of the standard 3.`
        : '';

    if (p.emergencyReady === 'cash') {
        return `💵 You're already prepared for emergencies — that's a great foundation. Your first milestone will be growing that cushion to a full **${bufferMonths}-month fund (${formatDollar(fundGoal)})** in a High-Yield Savings Account.${riskNote}`;
    }
    return `💳 No worries — we'll make building a **${formatDollar(fundGoal)} emergency fund** (${bufferMonths} months of estimated expenses) your **Year 1 priority** before any aggressive investing begins.${riskNote}`;
}

// ============================================================
//  DERIVED EXPENSE CALCULATOR
//  Computes all estimated monthly costs from lifestyle choices.
// ============================================================

export interface DerivedExpenses {
    rent: number;
    transport: number;
    groceries: number;
    hobbies: number;
    conveniences: number;
    healthInsurance: number;
    partnerDebt: number;
    childcare: number;
    familySupport: number;
    utilities: number;
    commute: number;
    total: number;
}

/**
 * Derives all monthly expense line items from profile choices + city data.
 * This is called once after lifestyle questions are complete and stored on the profile.
 */
export function deriveMonthlyExpenses(p: Partial<UserProfile>): DerivedExpenses {
    const city = getEffectiveCityData(p);
    const col = city.colIndex / 100;

    // Rent — use explicit housingMonthly if provided, else estimate from city data
    let rent: number;
    if ((p.housingMonthly ?? 0) > 0) {
        rent = p.housingMonthly!;
    } else {
        switch (p.housing) {
            case 'roommates': rent = Math.round(city.medianRent2BR / 2); break;
            case 'buy': rent = Math.round(city.medianRent1BR * 1.1); break;
            default: rent = city.medianRent1BR;
        }
    }

    // Transport
    let transport: number;
    const transportMode = p.transportMode;
    if (transportMode) {
        if (transportMode === 'transit') {
            transport = city.transitMonthly || Math.round(80 * col);
        } else {
            const payment = p.carPaymentMonthly ?? (
                transportMode === 'finance' ? Math.round(420 * col)
                    : transportMode === 'lease' ? Math.round(380 * col)
                        : transportMode === 'mixed' ? Math.round(250 * col)
                            : 0
            );
            const insurance = p.carInsuranceMonthly ?? Math.round((transportMode === 'own_paid' ? 120 : 170) * col);
            const fuel = p.fuelMonthly ?? Math.round((transportMode === 'company' ? 90 : 150) * col);
            const maintenance = p.maintenanceMonthly ?? Math.round((transportMode === 'lease' ? 70 : 95) * col);
            transport = payment + insurance + fuel + maintenance;
        }
    } else {
        switch (p.transport) {
            case 'transit': transport = city.transitMonthly || Math.round(80 * col); break;
            case 'own_car': transport = Math.round(200 * col); break;
            default: transport = Math.round(550 * col); break;
        }
    }

    // Groceries / food
    const baseGrocery = Math.round(350 * col);
    let groceries: number;
    if ((p.eatOutMealsPerWeek ?? 0) > 0) {
        const meals = Math.max(0, p.eatOutMealsPerWeek ?? 0);
        const monthlyTakeout = Math.round(meals * 4.33 * 18);
        groceries = Math.round(baseGrocery * 0.9 + monthlyTakeout);
    } else {
        switch (p.food) {
            case 'strict_groceries': groceries = baseGrocery; break;
            case 'delivery_heavy': groceries = Math.round(baseGrocery * 1.9); break;
            default: groceries = Math.round(baseGrocery * 1.35); break;
        }
    }

    // Hobbies sinking fund
    let hobbies: number;
    switch (p.hobbies) {
        case 'tech_gaming': hobbies = 125; break;
        case 'sports_fitness': hobbies = 80; break;
        case 'travel_events': hobbies = 200; break;
        default: hobbies = 100; break;
    }

    // Conveniences / subscriptions + annual irregular costs (amortized monthly)
    let conveniences: number;
    if ((p.subscriptionMonthly ?? 0) > 0) {
        conveniences = Math.max(0, p.subscriptionMonthly ?? 0);
    } else {
        switch (p.conveniences) {
            case 'heavy_delivery': conveniences = 180; break;
            case 'lean': conveniences = 25; break;
            default: conveniences = 65; break;
        }
    }

    if ((p.annualIrregularCosts ?? 0) > 0) {
        conveniences += Math.round((p.annualIrregularCosts ?? 0) / 12);
    }

    if (p.impulseSpendFrequency === 'monthly') conveniences += 40;
    if (p.impulseSpendFrequency === 'weekly') conveniences += 120;

    // Health insurance
    let healthInsurance: number;
    if ((p.healthInsurancePremium ?? 0) > 0) {
        healthInsurance = p.healthInsurancePremium!;
    } else {
        switch (p.healthInsurance) {
            case 'parents': healthInsurance = 0; break;
            case 'marketplace': healthInsurance = 350; break;
            case 'none': healthInsurance = 0; break;
            default: healthInsurance = 150; break; // employer plan
        }
    }

    // Partner debt only affects shared household budgets
    const partnerDebt = p.hasPartner && p.financeMergeLevel && p.financeMergeLevel !== 'separate'
        ? Math.max(0, p.partnerDebtMonthly ?? 0)
        : 0;

    // Childcare (Phase 2)
    const childcare = Math.max(0, p.childcareMonthly ?? 0);

    // Family support — elder care, parent support, etc. (Phase 2)
    const familySupport = Math.max(0, p.familySupportMonthly ?? 0);

    // Utilities + internet + parking (Phase 2)
    const utilTotal = (p.utilitiesMonthly ?? 0) + (p.internetMonthly ?? 0) + (p.parkingMonthly ?? 0);
    const utilities = utilTotal > 0 ? utilTotal : Math.round(180 * col);

    // Commute cost (Phase 3 — only for non-transit, non-remote workers)
    const commute = Math.max(0, p.commuteMonthly ?? 0);

    const total = rent + transport + groceries + hobbies + conveniences + healthInsurance + partnerDebt + childcare + familySupport + utilities + commute;
    return { rent, transport, groceries, hobbies, conveniences, healthInsurance, partnerDebt, childcare, familySupport, utilities, commute, total };
}
