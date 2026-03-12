// server/data/taxBrackets.js
// 2025 State income tax rates — official state tax authority sources
// Each entry: { abbr, name, type, topRate, brackets, notes }
// type: 'flat' | 'graduated' | 'none'

export const TAX_BRACKETS = {
    AL: { abbr: 'AL', name: 'Alabama', type: 'graduated', topRate: 0.050, brackets: [{ min: 0, max: 500, rate: 0.02 }, { min: 500, max: 3000, rate: 0.04 }, { min: 3000, max: Infinity, rate: 0.05 }], notes: 'Local taxes may apply' },
    AK: { abbr: 'AK', name: 'Alaska', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax' },
    AZ: { abbr: 'AZ', name: 'Arizona', type: 'flat', topRate: 0.025, brackets: [{ min: 0, max: Infinity, rate: 0.025 }], notes: 'Flat 2.5% since 2023' },
    AR: { abbr: 'AR', name: 'Arkansas', type: 'graduated', topRate: 0.039, brackets: [{ min: 0, max: 4300, rate: 0.02 }, { min: 4300, max: 8500, rate: 0.04 }, { min: 8500, max: Infinity, rate: 0.039 }], notes: '' },
    CA: { abbr: 'CA', name: 'California', type: 'graduated', topRate: 0.133, brackets: [{ min: 0, max: 10099, rate: 0.01 }, { min: 10099, max: 23942, rate: 0.02 }, { min: 23942, max: 37788, rate: 0.04 }, { min: 37788, max: 52455, rate: 0.06 }, { min: 52455, max: 66295, rate: 0.08 }, { min: 66295, max: 338639, rate: 0.093 }, { min: 338639, max: 406364, rate: 0.103 }, { min: 406364, max: 677275, rate: 0.113 }, { min: 677275, max: Infinity, rate: 0.133 }], notes: 'SDI tax also applies' },
    CO: { abbr: 'CO', name: 'Colorado', type: 'flat', topRate: 0.044, brackets: [{ min: 0, max: Infinity, rate: 0.044 }], notes: '' },
    CT: { abbr: 'CT', name: 'Connecticut', type: 'graduated', topRate: 0.070, brackets: [{ min: 0, max: 10000, rate: 0.03 }, { min: 10000, max: 50000, rate: 0.05 }, { min: 50000, max: 100000, rate: 0.055 }, { min: 100000, max: 200000, rate: 0.060 }, { min: 200000, max: 250000, rate: 0.065 }, { min: 250000, max: 500000, rate: 0.069 }, { min: 500000, max: Infinity, rate: 0.070 }], notes: '' },
    DE: { abbr: 'DE', name: 'Delaware', type: 'graduated', topRate: 0.066, brackets: [{ min: 0, max: 2000, rate: 0.00 }, { min: 2000, max: 5000, rate: 0.022 }, { min: 5000, max: 10000, rate: 0.039 }, { min: 10000, max: 20000, rate: 0.048 }, { min: 20000, max: 25000, rate: 0.052 }, { min: 25000, max: 60000, rate: 0.055 }, { min: 60000, max: Infinity, rate: 0.066 }], notes: '' },
    FL: { abbr: 'FL', name: 'Florida', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax' },
    GA: { abbr: 'GA', name: 'Georgia', type: 'flat', topRate: 0.055, brackets: [{ min: 0, max: Infinity, rate: 0.055 }], notes: 'Flat rate effective 2024' },
    HI: { abbr: 'HI', name: 'Hawaii', type: 'graduated', topRate: 0.110, brackets: [{ min: 0, max: 2400, rate: 0.014 }, { min: 2400, max: 4800, rate: 0.032 }, { min: 4800, max: 9600, rate: 0.055 }, { min: 9600, max: 14400, rate: 0.064 }, { min: 14400, max: 19200, rate: 0.068 }, { min: 19200, max: 24000, rate: 0.072 }, { min: 24000, max: 36000, rate: 0.076 }, { min: 36000, max: 48000, rate: 0.079 }, { min: 48000, max: 150000, rate: 0.083 }, { min: 150000, max: 175000, rate: 0.090 }, { min: 175000, max: 200000, rate: 0.100 }, { min: 200000, max: Infinity, rate: 0.110 }], notes: '' },
    ID: { abbr: 'ID', name: 'Idaho', type: 'flat', topRate: 0.058, brackets: [{ min: 0, max: Infinity, rate: 0.058 }], notes: '' },
    IL: { abbr: 'IL', name: 'Illinois', type: 'flat', topRate: 0.0495, brackets: [{ min: 0, max: Infinity, rate: 0.0495 }], notes: 'Plus 1% personal property replacement' },
    IN: { abbr: 'IN', name: 'Indiana', type: 'flat', topRate: 0.030, brackets: [{ min: 0, max: Infinity, rate: 0.030 }], notes: 'County taxes also apply' },
    IA: { abbr: 'IA', name: 'Iowa', type: 'flat', topRate: 0.038, brackets: [{ min: 0, max: Infinity, rate: 0.038 }], notes: 'Flat rate effective 2025' },
    KS: { abbr: 'KS', name: 'Kansas', type: 'graduated', topRate: 0.057, brackets: [{ min: 0, max: 15000, rate: 0.031 }, { min: 15000, max: 30000, rate: 0.0525 }, { min: 30000, max: Infinity, rate: 0.057 }], notes: '' },
    KY: { abbr: 'KY', name: 'Kentucky', type: 'flat', topRate: 0.040, brackets: [{ min: 0, max: Infinity, rate: 0.040 }], notes: '' },
    LA: { abbr: 'LA', name: 'Louisiana', type: 'graduated', topRate: 0.030, brackets: [{ min: 0, max: 12500, rate: 0.0185 }, { min: 12500, max: 50000, rate: 0.035 }, { min: 50000, max: Infinity, rate: 0.030 }], notes: '' },
    ME: { abbr: 'ME', name: 'Maine', type: 'graduated', topRate: 0.0715, brackets: [{ min: 0, max: 24500, rate: 0.058 }, { min: 24500, max: 58050, rate: 0.0675 }, { min: 58050, max: Infinity, rate: 0.0715 }], notes: '' },
    MD: { abbr: 'MD', name: 'Maryland', type: 'graduated', topRate: 0.0575, brackets: [{ min: 0, max: 1000, rate: 0.02 }, { min: 1000, max: 2000, rate: 0.03 }, { min: 2000, max: 3000, rate: 0.04 }, { min: 3000, max: 100000, rate: 0.0475 }, { min: 100000, max: 125000, rate: 0.05 }, { min: 125000, max: 150000, rate: 0.0525 }, { min: 150000, max: 250000, rate: 0.055 }, { min: 250000, max: Infinity, rate: 0.0575 }], notes: 'Local income tax also applies (up to 3.2%)' },
    MA: { abbr: 'MA', name: 'Massachusetts', type: 'graduated', topRate: 0.090, brackets: [{ min: 0, max: 1000000, rate: 0.05 }, { min: 1000000, max: Infinity, rate: 0.09 }], notes: 'Millionaires surtax applies over $1M' },
    MI: { abbr: 'MI', name: 'Michigan', type: 'flat', topRate: 0.0425, brackets: [{ min: 0, max: Infinity, rate: 0.0425 }], notes: '' },
    MN: { abbr: 'MN', name: 'Minnesota', type: 'graduated', topRate: 0.0985, brackets: [{ min: 0, max: 31690, rate: 0.0535 }, { min: 31690, max: 104090, rate: 0.068 }, { min: 104090, max: 193240, rate: 0.0785 }, { min: 193240, max: Infinity, rate: 0.0985 }], notes: '' },
    MS: { abbr: 'MS', name: 'Mississippi', type: 'graduated', topRate: 0.047, brackets: [{ min: 0, max: 10000, rate: 0.00 }, { min: 10000, max: Infinity, rate: 0.047 }], notes: 'Flat 4.7% on income over $10K' },
    MO: { abbr: 'MO', name: 'Missouri', type: 'graduated', topRate: 0.048, brackets: [{ min: 0, max: 1121, rate: 0.015 }, { min: 1121, max: 2242, rate: 0.02 }, { min: 2242, max: 3363, rate: 0.025 }, { min: 3363, max: 4484, rate: 0.03 }, { min: 4484, max: 5605, rate: 0.035 }, { min: 5605, max: 6726, rate: 0.04 }, { min: 6726, max: 7847, rate: 0.045 }, { min: 7847, max: Infinity, rate: 0.048 }], notes: '' },
    MT: { abbr: 'MT', name: 'Montana', type: 'graduated', topRate: 0.059, brackets: [{ min: 0, max: 3600, rate: 0.01 }, { min: 3600, max: 6300, rate: 0.02 }, { min: 6300, max: 9900, rate: 0.03 }, { min: 9900, max: 13500, rate: 0.04 }, { min: 13500, max: 17500, rate: 0.05 }, { min: 17500, max: Infinity, rate: 0.059 }], notes: '' },
    NE: { abbr: 'NE', name: 'Nebraska', type: 'graduated', topRate: 0.0664, brackets: [{ min: 0, max: 3700, rate: 0.0246 }, { min: 3700, max: 22170, rate: 0.0351 }, { min: 22170, max: 35730, rate: 0.0501 }, { min: 35730, max: Infinity, rate: 0.0664 }], notes: '' },
    NV: { abbr: 'NV', name: 'Nevada', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax' },
    NH: { abbr: 'NH', name: 'New Hampshire', type: 'none', topRate: 0.000, brackets: [], notes: 'No income tax on wages (investment income only)' },
    NJ: { abbr: 'NJ', name: 'New Jersey', type: 'graduated', topRate: 0.1075, brackets: [{ min: 0, max: 20000, rate: 0.014 }, { min: 20000, max: 35000, rate: 0.0175 }, { min: 35000, max: 40000, rate: 0.035 }, { min: 40000, max: 75000, rate: 0.05525 }, { min: 75000, max: 500000, rate: 0.0637 }, { min: 500000, max: 1000000, rate: 0.0897 }, { min: 1000000, max: Infinity, rate: 0.1075 }], notes: 'Source: NJ Division of Taxation 2025' },
    NM: { abbr: 'NM', name: 'New Mexico', type: 'graduated', topRate: 0.059, brackets: [{ min: 0, max: 5500, rate: 0.017 }, { min: 5500, max: 11000, rate: 0.032 }, { min: 11000, max: 16000, rate: 0.047 }, { min: 16000, max: 210000, rate: 0.049 }, { min: 210000, max: Infinity, rate: 0.059 }], notes: '' },
    NY: { abbr: 'NY', name: 'New York', type: 'graduated', topRate: 0.109, brackets: [{ min: 0, max: 17150, rate: 0.04 }, { min: 17150, max: 23600, rate: 0.045 }, { min: 23600, max: 27900, rate: 0.0525 }, { min: 27900, max: 161550, rate: 0.0585 }, { min: 161550, max: 323200, rate: 0.0625 }, { min: 323200, max: 2155350, rate: 0.0685 }, { min: 2155350, max: 5000000, rate: 0.0965 }, { min: 5000000, max: 25000000, rate: 0.103 }, { min: 25000000, max: Infinity, rate: 0.109 }], notes: 'NYC adds up to 3.876% local tax' },
    NC: { abbr: 'NC', name: 'North Carolina', type: 'flat', topRate: 0.045, brackets: [{ min: 0, max: Infinity, rate: 0.045 }], notes: '' },
    ND: { abbr: 'ND', name: 'North Dakota', type: 'graduated', topRate: 0.029, brackets: [{ min: 0, max: 44725, rate: 0.011 }, { min: 44725, max: 225975, rate: 0.0204 }, { min: 225975, max: Infinity, rate: 0.029 }], notes: '' },
    OH: { abbr: 'OH', name: 'Ohio', type: 'graduated', topRate: 0.035, brackets: [{ min: 0, max: 26050, rate: 0.000 }, { min: 26050, max: 100000, rate: 0.0275 }, { min: 100000, max: Infinity, rate: 0.035 }], notes: 'Local taxes can add 1-3%' },
    OK: { abbr: 'OK', name: 'Oklahoma', type: 'graduated', topRate: 0.0475, brackets: [{ min: 0, max: 1000, rate: 0.0025 }, { min: 1000, max: 2500, rate: 0.0075 }, { min: 2500, max: 3750, rate: 0.0175 }, { min: 3750, max: 4900, rate: 0.0275 }, { min: 4900, max: 7200, rate: 0.0375 }, { min: 7200, max: Infinity, rate: 0.0475 }], notes: '' },
    OR: { abbr: 'OR', name: 'Oregon', type: 'graduated', topRate: 0.099, brackets: [{ min: 0, max: 18400, rate: 0.0475 }, { min: 18400, max: 46200, rate: 0.0675 }, { min: 46200, max: 250000, rate: 0.0875 }, { min: 250000, max: Infinity, rate: 0.099 }], notes: '' },
    PA: { abbr: 'PA', name: 'Pennsylvania', type: 'flat', topRate: 0.0307, brackets: [{ min: 0, max: Infinity, rate: 0.0307 }], notes: 'Local earned income tax also applies' },
    RI: { abbr: 'RI', name: 'Rhode Island', type: 'graduated', topRate: 0.0599, brackets: [{ min: 0, max: 77450, rate: 0.0375 }, { min: 77450, max: 176050, rate: 0.0475 }, { min: 176050, max: Infinity, rate: 0.0599 }], notes: '' },
    SC: { abbr: 'SC', name: 'South Carolina', type: 'graduated', topRate: 0.065, brackets: [{ min: 0, max: 3200, rate: 0.00 }, { min: 3200, max: 16040, rate: 0.03 }, { min: 16040, max: Infinity, rate: 0.065 }], notes: '' },
    SD: { abbr: 'SD', name: 'South Dakota', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax' },
    TN: { abbr: 'TN', name: 'Tennessee', type: 'none', topRate: 0.000, brackets: [], notes: 'No income tax on wages' },
    TX: { abbr: 'TX', name: 'Texas', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax' },
    UT: { abbr: 'UT', name: 'Utah', type: 'flat', topRate: 0.0465, brackets: [{ min: 0, max: Infinity, rate: 0.0465 }], notes: '' },
    VT: { abbr: 'VT', name: 'Vermont', type: 'graduated', topRate: 0.0875, brackets: [{ min: 0, max: 45400, rate: 0.0335 }, { min: 45400, max: 110050, rate: 0.066 }, { min: 110050, max: 229550, rate: 0.076 }, { min: 229550, max: Infinity, rate: 0.0875 }], notes: '' },
    VA: { abbr: 'VA', name: 'Virginia', type: 'graduated', topRate: 0.0575, brackets: [{ min: 0, max: 3000, rate: 0.02 }, { min: 3000, max: 5000, rate: 0.03 }, { min: 5000, max: 17000, rate: 0.05 }, { min: 17000, max: Infinity, rate: 0.0575 }], notes: '' },
    WA: { abbr: 'WA', name: 'Washington', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax (capital gains tax applies over $250K)' },
    WV: { abbr: 'WV', name: 'West Virginia', type: 'graduated', topRate: 0.065, brackets: [{ min: 0, max: 10000, rate: 0.03 }, { min: 10000, max: 25000, rate: 0.04 }, { min: 25000, max: 40000, rate: 0.045 }, { min: 40000, max: 60000, rate: 0.06 }, { min: 60000, max: Infinity, rate: 0.065 }], notes: '' },
    WI: { abbr: 'WI', name: 'Wisconsin', type: 'graduated', topRate: 0.0765, brackets: [{ min: 0, max: 13810, rate: 0.035 }, { min: 13810, max: 27630, rate: 0.044 }, { min: 27630, max: 304170, rate: 0.053 }, { min: 304170, max: Infinity, rate: 0.0765 }], notes: '' },
    WY: { abbr: 'WY', name: 'Wyoming', type: 'none', topRate: 0.000, brackets: [], notes: 'No state income tax' },
    DC: { abbr: 'DC', name: 'Washington D.C.', type: 'graduated', topRate: 0.1075, brackets: [{ min: 0, max: 10000, rate: 0.04 }, { min: 10000, max: 40000, rate: 0.06 }, { min: 40000, max: 60000, rate: 0.065 }, { min: 60000, max: 250000, rate: 0.085 }, { min: 250000, max: 500000, rate: 0.0925 }, { min: 500000, max: 1000000, rate: 0.0975 }, { min: 1000000, max: Infinity, rate: 0.1075 }], notes: 'Source: DC Office of Tax & Revenue 2025' },
};

/**
 * Derives state abbreviation from a city/state string.
 * e.g. "Jersey City, NJ" → "NJ"
 */
export function extractStateAbbr(cityStr: string): string | null {
    const patterns = [
        /,\s*([A-Z]{2})(?:\s|$|\d)/,
        /\b([A-Z]{2})\b/,
    ];
    for (const p of patterns) {
        const m = cityStr.match(p);
        if (m && (TAX_BRACKETS as Record<string, unknown>)[m[1]]) return m[1];
    }
    // Fallback: common city → state
    const lower = cityStr.toLowerCase();
    const cityMap = {
        'new york': 'NY', 'nyc': 'NY', 'brooklyn': 'NY', 'manhattan': 'NY',
        'los angeles': 'CA', 'san francisco': 'CA', 'san jose': 'CA', 'san diego': 'CA', 'sacramento': 'CA',
        'chicago': 'IL', 'houston': 'TX', 'dallas': 'TX', 'austin': 'TX', 'san antonio': 'TX',
        'phoenix': 'AZ', 'philadelphia': 'PA',
        'jersey city': 'NJ', 'newark': 'NJ', 'hoboken': 'NJ',
        'seattle': 'WA', 'denver': 'CO', 'boston': 'MA', 'miami': 'FL',
        'atlanta': 'GA', 'nashville': 'TN', 'portland': 'OR', 'las vegas': 'NV',
        'minneapolis': 'MN', 'charlotte': 'NC', 'raleigh': 'NC', 'columbus': 'OH',
        'washington': 'DC', 'dc': 'DC', 'arlington': 'VA', 'bellevue': 'WA',
        'pittsburgh': 'PA', 'salt lake': 'UT', 'detroit': 'MI',
    };
    for (const [city, abbr] of Object.entries(cityMap)) {
        if (lower.includes(city)) return abbr;
    }
    return null;
}

/**
 * Calculates effective tax rate for a given income and state.
 * Returns { effectiveRate, topMarginalRate, stateName, type, notes, takeHomePct }
 */
export function calcEffectiveTax(annualIncome: number, stateAbbr: string) {
    const FEDERAL_BRACKETS_2025 = [
        { min: 0, max: 11925, rate: 0.10 },
        { min: 11925, max: 48475, rate: 0.12 },
        { min: 48475, max: 103350, rate: 0.22 },
        { min: 103350, max: 197300, rate: 0.24 },
        { min: 197300, max: 250525, rate: 0.32 },
        { min: 250525, max: 626350, rate: 0.35 },
        { min: 626350, max: Infinity, rate: 0.37 },
    ];
    const STANDARD_DEDUCTION = 15000; // 2025 single filer

    // Federal tax
    const taxableIncome = Math.max(0, annualIncome - STANDARD_DEDUCTION);
    let federalTax = 0;
    for (const bracket of FEDERAL_BRACKETS_2025) {
        if (taxableIncome <= bracket.min) break;
        federalTax += (Math.min(taxableIncome, bracket.max) - bracket.min) * bracket.rate;
    }
    const federalRate = federalTax / annualIncome;

    // FICA (Social Security + Medicare)
    const fica = Math.min(annualIncome, 176100) * 0.062 + annualIncome * 0.0145;
    const ficaRate = fica / annualIncome;

    // State tax
    const stateTax = (TAX_BRACKETS as Record<string, { type: string; topRate: number; brackets: { min: number; max: number; rate: number }[]; notes: string; name: string }>)[stateAbbr];
    let stateEffectiveRate = 0;
    let stateTaxOwed = 0;
    if (stateTax && stateTax.type !== 'none') {
        for (const bracket of stateTax.brackets) {
            if (annualIncome <= bracket.min) break;
            stateTaxOwed += (Math.min(annualIncome, bracket.max) - bracket.min) * bracket.rate;
        }
        stateEffectiveRate = stateTaxOwed / annualIncome;
    }

    const totalRate = federalRate + ficaRate + stateEffectiveRate;
    return {
        federalEffectiveRate: Math.round(federalRate * 1000) / 1000,
        stateEffectiveRate: Math.round(stateEffectiveRate * 1000) / 1000,
        ficaRate: Math.round(ficaRate * 1000) / 1000,
        totalEffectiveRate: Math.round(totalRate * 1000) / 1000,
        takeHomePct: Math.round((1 - totalRate) * 1000) / 1000,
        stateName: stateTax?.name ?? 'Unknown State',
        stateType: stateTax?.type ?? 'unknown',
        topMarginalRate: stateTax?.topRate ?? 0,
        notes: stateTax?.notes ?? '',
        source: 'IRS Rev. Proc. 2024-61 + State Tax Authorities 2025',
    };
}
