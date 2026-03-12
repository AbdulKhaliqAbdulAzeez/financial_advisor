// ============================================================
//  insuranceQuotes.js — MCP Tool: Health Insurance Estimates
//  Based on KFF marketplace data by age and region
// ============================================================

export const declaration = {
    name: 'get_insurance_quotes',
    description: 'Gets estimated health insurance costs by age, city, and plan tier. Use when the user asks about health insurance costs, is approaching age 26 (parents plan ending), or needs to budget for insurance.',
    parameters: {
        type: 'OBJECT',
        properties: {
            age: {
                type: 'NUMBER',
                description: 'Age of the person needing coverage',
            },
            city: {
                type: 'STRING',
                description: 'City or state for regional pricing',
            },
            planTier: {
                type: 'STRING',
                description: 'Plan tier: "bronze", "silver", "gold". Default: silver',
            },
        },
        required: ['age'],
    },
};

// KFF-based benchmark premiums (2025 ACA marketplace, single adult)
// Base rates for age 21, adjusted by age factor
const PLAN_BASE_RATES = {
    bronze: 280,
    silver: 380,
    gold: 480,
    catastrophic: 200,
};

// ACA age curve factors (simplified)
function ageFactor(age: number) {
    if (age < 21) return 0.635;
    if (age <= 24) return 1.0;
    if (age <= 29) return 1.05;
    if (age <= 34) return 1.135;
    if (age <= 39) return 1.22;
    if (age <= 44) return 1.32;
    if (age <= 49) return 1.50;
    if (age <= 54) return 1.73;
    if (age <= 59) return 2.00;
    return 2.30;
}

// Regional cost multiplier
const REGION_MULTIPLIER = {
    'new york': 1.35, 'manhattan': 1.45, 'brooklyn': 1.35,
    'jersey city': 1.20, 'hoboken': 1.20,
    'san francisco': 1.30, 'los angeles': 1.20,
    'miami': 1.25, 'boston': 1.25,
    'chicago': 1.05, 'houston': 0.90,
    'dallas': 0.90, 'austin': 0.95,
    'seattle': 1.15, 'denver': 1.10,
    'atlanta': 0.95, 'phoenix': 0.95,
    'nashville': 0.90, 'charlotte': 0.90,
};

export async function handler({ age = 26, city = '', planTier = 'silver' }) {
    const tier = planTier.toLowerCase();
    const baseRate = PLAN_BASE_RATES[tier as keyof typeof PLAN_BASE_RATES] || PLAN_BASE_RATES.silver;
    const ageAdj = ageFactor(age);
    const cityKey = city.toLowerCase().replace(/\s*(nj|ny|ca|tx|fl|ga|wa|il|co|az|ma|dc|tn|nc|or|mn|pa)\s*$/i, '').trim();
    const regionMult = (REGION_MULTIPLIER as Record<string, number>)[cityKey] || 1.0;

    const monthlyPremium = Math.round(baseRate * ageAdj * regionMult);
    const annualPremium = monthlyPremium * 12;
    const deductibleEstimate = tier === 'bronze' ? 7500 : tier === 'silver' ? 4500 : tier === 'gold' ? 1500 : 9200;

    // Subsidy eligibility (simplified): below 400% FPL (~$60,240 for individual in 2025)
    const subsidyNote = 'Income below ~$60,000/yr may qualify for ACA premium subsidies';

    return {
        age,
        city: city || 'National average',
        planTier: tier,
        monthlyPremium,
        annualPremium,
        estimatedDeductible: deductibleEstimate,
        outOfPocketMax: tier === 'bronze' ? 9200 : tier === 'silver' ? 7500 : 6000,
        allTiers: {
            catastrophic: age < 30 ? Math.round(PLAN_BASE_RATES.catastrophic * ageAdj * regionMult) : 'Not available (age 30+)',
            bronze: Math.round(PLAN_BASE_RATES.bronze * ageAdj * regionMult),
            silver: Math.round(PLAN_BASE_RATES.silver * ageAdj * regionMult),
            gold: Math.round(PLAN_BASE_RATES.gold * ageAdj * regionMult),
        },
        subsidyNote,
        tips: age < 26
            ? 'You can stay on a parent\'s plan until age 26 — no cost to you!'
            : 'Compare plans at healthcare.gov during Open Enrollment (Nov 1 – Jan 15)',
        source: 'Estimates based on KFF benchmark premiums (2025)',
    };
}
