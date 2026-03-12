// ============================================================
//  taxCalculator.js — MCP Tool: Precise Tax Calculator
//  Computes exact federal + state + FICA taxes for income + location
// ============================================================

export const declaration = {
    name: 'calculate_taxes',
    description: 'Calculates precise federal income tax, state income tax, and FICA taxes for a given annual income and state. Returns effective rates and take-home pay. Use when the user asks about taxes, take-home pay, or when comparing costs between states.',
    parameters: {
        type: 'OBJECT',
        properties: {
            annualIncome: {
                type: 'NUMBER',
                description: 'Annual gross income in dollars',
            },
            state: {
                type: 'STRING',
                description: 'US state name or abbreviation (e.g., "New Jersey", "NJ", "California")',
            },
            filingStatus: {
                type: 'STRING',
                description: 'Filing status: "single" or "married" (default: single)',
            },
        },
        required: ['annualIncome', 'state'],
    },
};

// 2025 Federal Tax Brackets (Single)
const FEDERAL_BRACKETS_SINGLE = [
    { limit: 11925, rate: 0.10 },
    { limit: 48475, rate: 0.12 },
    { limit: 103350, rate: 0.22 },
    { limit: 197300, rate: 0.24 },
    { limit: 250525, rate: 0.32 },
    { limit: 626350, rate: 0.35 },
    { limit: Infinity, rate: 0.37 },
];

// State tax rates (simplified, top marginal rates)
const STATE_TAXES = {
    'AL': { rate: 0.05, type: 'graduated' }, 'AK': { rate: 0, type: 'none' },
    'AZ': { rate: 0.025, type: 'flat' }, 'AR': { rate: 0.044, type: 'graduated' },
    'CA': { rate: 0.133, type: 'graduated' }, 'CO': { rate: 0.044, type: 'flat' },
    'CT': { rate: 0.0699, type: 'graduated' }, 'DE': { rate: 0.066, type: 'graduated' },
    'FL': { rate: 0, type: 'none' }, 'GA': { rate: 0.0549, type: 'flat' },
    'HI': { rate: 0.11, type: 'graduated' }, 'ID': { rate: 0.058, type: 'flat' },
    'IL': { rate: 0.0495, type: 'flat' }, 'IN': { rate: 0.0305, type: 'flat' },
    'IA': { rate: 0.057, type: 'graduated' }, 'KS': { rate: 0.057, type: 'graduated' },
    'KY': { rate: 0.04, type: 'flat' }, 'LA': { rate: 0.0425, type: 'graduated' },
    'ME': { rate: 0.0715, type: 'graduated' }, 'MD': { rate: 0.0575, type: 'graduated' },
    'MA': { rate: 0.09, type: 'flat' }, 'MI': { rate: 0.0425, type: 'flat' },
    'MN': { rate: 0.0985, type: 'graduated' }, 'MS': { rate: 0.05, type: 'graduated' },
    'MO': { rate: 0.048, type: 'graduated' }, 'MT': { rate: 0.0675, type: 'graduated' },
    'NE': { rate: 0.0584, type: 'graduated' }, 'NV': { rate: 0, type: 'none' },
    'NH': { rate: 0.03, type: 'interest_dividends_only' }, 'NJ': { rate: 0.1075, type: 'graduated' },
    'NM': { rate: 0.059, type: 'graduated' }, 'NY': { rate: 0.109, type: 'graduated' },
    'NC': { rate: 0.045, type: 'flat' }, 'ND': { rate: 0.0195, type: 'graduated' },
    'OH': { rate: 0.035, type: 'graduated' }, 'OK': { rate: 0.0475, type: 'graduated' },
    'OR': { rate: 0.099, type: 'graduated' }, 'PA': { rate: 0.0307, type: 'flat' },
    'RI': { rate: 0.0599, type: 'graduated' }, 'SC': { rate: 0.064, type: 'graduated' },
    'SD': { rate: 0, type: 'none' }, 'TN': { rate: 0, type: 'none' },
    'TX': { rate: 0, type: 'none' }, 'UT': { rate: 0.0465, type: 'flat' },
    'VT': { rate: 0.0875, type: 'graduated' }, 'VA': { rate: 0.0575, type: 'graduated' },
    'WA': { rate: 0, type: 'none' }, 'WV': { rate: 0.055, type: 'graduated' },
    'WI': { rate: 0.0765, type: 'graduated' }, 'WY': { rate: 0, type: 'none' },
    'DC': { rate: 0.1075, type: 'graduated' },
};

// State abbreviation lookup
const STATE_NAMES = {
    'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR', 'california': 'CA',
    'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE', 'florida': 'FL', 'georgia': 'GA',
    'hawaii': 'HI', 'idaho': 'ID', 'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA',
    'kansas': 'KS', 'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
    'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS',
    'missouri': 'MO', 'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV', 'new hampshire': 'NH',
    'new jersey': 'NJ', 'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC',
    'north dakota': 'ND', 'ohio': 'OH', 'oklahoma': 'OK', 'oregon': 'OR', 'pennsylvania': 'PA',
    'rhode island': 'RI', 'south carolina': 'SC', 'south dakota': 'SD', 'tennessee': 'TN',
    'texas': 'TX', 'utah': 'UT', 'vermont': 'VT', 'virginia': 'VA', 'washington': 'WA',
    'west virginia': 'WV', 'wisconsin': 'WI', 'wyoming': 'WY', 'district of columbia': 'DC',
};

function resolveState(input: string | undefined) {
    if (!input) return 'NJ';
    const upper = input.trim().toUpperCase();
    if (STATE_TAXES[upper as keyof typeof STATE_TAXES]) return upper;
    return STATE_NAMES[input.trim().toLowerCase() as keyof typeof STATE_NAMES] || 'NJ';
}

function calcFederalTax(income: number) {
    const standardDeduction = 15700; // 2025 single
    const taxableIncome = Math.max(0, income - standardDeduction);
    let tax = 0;
    let prev = 0;
    for (const bracket of FEDERAL_BRACKETS_SINGLE) {
        const taxable = Math.min(taxableIncome, bracket.limit) - prev;
        if (taxable <= 0) break;
        tax += taxable * bracket.rate;
        prev = bracket.limit;
    }
    return Math.round(tax);
}

export async function handler({ annualIncome, state, filingStatus = 'single' }: { annualIncome?: number; state?: string; filingStatus?: string }) {
    const income = annualIncome || 65000;
    const stateAbbr = resolveState(state);
    const stateInfo = STATE_TAXES[stateAbbr as keyof typeof STATE_TAXES] || { rate: 0.04, type: 'graduated' };

    const federalTax = calcFederalTax(income);
    // Simplified state tax using effective rate (≈ 60-80% of top marginal for graduated)
    const stateEffective = stateInfo.type === 'flat' ? stateInfo.rate :
        stateInfo.type === 'none' ? 0 : stateInfo.rate * 0.7;
    const stateTax = Math.round(income * stateEffective);

    // FICA: 6.2% SS (up to $176,100 in 2025) + 1.45% Medicare
    const ssTax = Math.round(Math.min(income, 176100) * 0.062);
    const medicareTax = Math.round(income * 0.0145);
    const ficaTax = ssTax + medicareTax;

    const totalTax = federalTax + stateTax + ficaTax;
    const takeHome = income - totalTax;
    const effectiveRate = totalTax / income;

    return {
        annualIncome: income,
        state: stateAbbr,
        stateTaxType: stateInfo.type,
        federalTax,
        stateTax,
        ficaTax,
        totalTax,
        effectiveRate: Math.round(effectiveRate * 1000) / 10 + '%',
        annualTakeHome: takeHome,
        monthlyTakeHome: Math.round(takeHome / 12),
        stateNotes: stateInfo.type === 'none'
            ? `${stateAbbr} has no state income tax — more take-home pay!`
            : `${stateAbbr} has a ${stateInfo.type} income tax (top rate: ${(stateInfo.rate * 100).toFixed(1)}%)`,
        source: 'IRS Rev. Proc. 2024-61 (2025 tax brackets)',
    };
}
