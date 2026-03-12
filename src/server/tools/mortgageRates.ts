// ============================================================
//  mortgageRates.js — MCP Tool: Mortgage Rate Calculator
//  Current rates + monthly payment calculation
// ============================================================

export const declaration = {
    name: 'get_mortgage_rates',
    description: 'Gets current mortgage interest rates and calculates monthly payments for a home purchase. Use when the user asks about mortgage rates, home affordability, monthly housing payments, or is planning to buy a home.',
    parameters: {
        type: 'OBJECT',
        properties: {
            homePrice: {
                type: 'NUMBER',
                description: 'Home purchase price in dollars',
            },
            downPaymentPct: {
                type: 'NUMBER',
                description: 'Down payment as a percentage (e.g., 20 for 20%). Default: 20',
            },
            loanTermYears: {
                type: 'NUMBER',
                description: 'Loan term in years (15 or 30). Default: 30',
            },
        },
        required: [],
    },
};

// Simulated current mortgage rates (Freddie Mac PMMS-based)
const CURRENT_RATES = {
    rate30yr: 6.72,
    rate15yr: 5.99,
    rateARM5: 6.15,
    lastUpdated: '2025-02-26',
    source: 'Based on Freddie Mac PMMS averages',
};

function calcMonthlyPayment(principal: number, annualRate: number, years: number) {
    const r = annualRate / 100 / 12;
    const n = years * 12;
    if (r === 0) return Math.round(principal / n);
    return Math.round((principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1));
}

export async function handler({ homePrice = 400000, downPaymentPct = 20, loanTermYears = 30 }) {
    const downPayment = Math.round(homePrice * (downPaymentPct / 100));
    const loanAmount = homePrice - downPayment;
    const rate = loanTermYears === 15 ? CURRENT_RATES.rate15yr : CURRENT_RATES.rate30yr;

    const monthlyPI = calcMonthlyPayment(loanAmount, rate, loanTermYears);
    // Estimate taxes + insurance
    const monthlyTax = Math.round(homePrice * 0.012 / 12); // ~1.2% annual property tax
    const monthlyInsurance = Math.round(homePrice * 0.005 / 12); // ~0.5% annual insurance
    const pmi = downPaymentPct < 20 ? Math.round(loanAmount * 0.005 / 12) : 0; // PMI if < 20% down
    const totalMonthly = monthlyPI + monthlyTax + monthlyInsurance + pmi;
    const totalInterest = (monthlyPI * loanTermYears * 12) - loanAmount;

    // Affordability check
    const requiredIncome = Math.round(totalMonthly / 0.28 * 12); // 28% DTI rule

    return {
        currentRates: CURRENT_RATES,
        loanDetails: {
            homePrice,
            downPayment,
            downPaymentPct,
            loanAmount,
            interestRate: rate,
            loanTermYears,
        },
        monthlyBreakdown: {
            principalAndInterest: monthlyPI,
            propertyTax: monthlyTax,
            homeInsurance: monthlyInsurance,
            pmi,
            totalMonthly,
        },
        totalInterestPaid: Math.round(totalInterest),
        affordability: {
            minimumIncomeNeeded: requiredIncome,
            dtiRule: '28% of gross income for housing costs',
        },
        comparison: {
            '30yr': {
                rate: CURRENT_RATES.rate30yr,
                payment: calcMonthlyPayment(loanAmount, CURRENT_RATES.rate30yr, 30),
            },
            '15yr': {
                rate: CURRENT_RATES.rate15yr,
                payment: calcMonthlyPayment(loanAmount, CURRENT_RATES.rate15yr, 15),
            },
        },
        source: CURRENT_RATES.source,
    };
}
