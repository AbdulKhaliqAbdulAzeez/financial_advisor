// ============================================================
//  rentVsBuy.js — MCP Tool: Rent vs Buy Analysis
//  Breakeven analysis comparing renting vs buying for a city
// ============================================================

export const declaration = {
    name: 'analyze_rent_vs_buy',
    description: 'Performs a comprehensive rent-vs-buy analysis for a specific city, comparing total costs over time. Shows breakeven year, monthly costs, and a recommendation. Use when the user asks whether they should rent or buy, or when discussing homeownership timing.',
    parameters: {
        type: 'OBJECT',
        properties: {
            city: {
                type: 'STRING',
                description: 'City for the analysis (e.g., "Austin TX")',
            },
            monthlyRent: {
                type: 'NUMBER',
                description: 'Current or expected monthly rent (optional, will estimate from city)',
            },
            homePrice: {
                type: 'NUMBER',
                description: 'Expected home price (optional, will estimate from city)',
            },
            yearsToStay: {
                type: 'NUMBER',
                description: 'How many years you plan to stay (default: 7)',
            },
            savings: {
                type: 'NUMBER',
                description: 'Available savings for down payment',
            },
        },
        required: ['city'],
    },
};

// City median data
const CITY_DATA = {
    'new york': { rent: 3200, home: 750000 }, 'jersey city': { rent: 2400, home: 620000 },
    'los angeles': { rent: 2300, home: 950000 }, 'san francisco': { rent: 3100, home: 1350000 },
    'austin': { rent: 1500, home: 450000 }, 'dallas': { rent: 1300, home: 380000 },
    'houston': { rent: 1200, home: 320000 }, 'chicago': { rent: 1800, home: 340000 },
    'miami': { rent: 2200, home: 580000 }, 'denver': { rent: 1700, home: 560000 },
    'seattle': { rent: 2100, home: 820000 }, 'phoenix': { rent: 1400, home: 420000 },
    'atlanta': { rent: 1600, home: 380000 }, 'boston': { rent: 2800, home: 780000 },
    'nashville': { rent: 1600, home: 430000 }, 'charlotte': { rent: 1400, home: 370000 },
    'washington': { rent: 2200, home: 620000 }, 'portland': { rent: 1600, home: 500000 },
    'raleigh': { rent: 1450, home: 415000 }, 'minneapolis': { rent: 1300, home: 350000 },
};
const NATIONAL = { rent: 1500, home: 420000 };

export async function handler({ city, monthlyRent, homePrice, yearsToStay = 7, savings = 0 }: { city: string; monthlyRent?: number; homePrice?: number; yearsToStay?: number; savings?: number }) {
    const key = city.toLowerCase().replace(/\s*(nj|ny|ca|tx|fl|ga|wa|il|co|az|ma|dc|tn|nc|or|mn|pa)\s*$/i, '').trim();
    const cityData = (CITY_DATA as Record<string, typeof NATIONAL>)[key] || NATIONAL;
    const rent = monthlyRent || cityData.rent;
    const home = homePrice || cityData.home;

    // Buying costs
    const downPct = Math.min(0.20, savings > 0 ? savings / home : 0.10);
    const downPayment = Math.round(home * downPct);
    const loanAmount = home - downPayment;
    const mortgageRate = 0.0672 / 12;
    const n = 360; // 30 year
    const monthlyPI = Math.round((loanAmount * mortgageRate * Math.pow(1 + mortgageRate, n)) / (Math.pow(1 + mortgageRate, n) - 1));
    const propertyTax = Math.round(home * 0.012 / 12);
    const insurance = Math.round(home * 0.005 / 12);
    const maintenance = Math.round(home * 0.01 / 12);
    const pmi = downPct < 0.20 ? Math.round(loanAmount * 0.005 / 12) : 0;
    const totalBuyMonthly = monthlyPI + propertyTax + insurance + maintenance + pmi;
    const closingCosts = Math.round(home * 0.03); // 3% buying closing costs

    // Renting costs
    const rentInsurance = 25; // Renter's insurance
    const totalRentMonthly = rent + rentInsurance;
    const annualRentIncrease = 0.03; // 3% annual rent increases

    // Year-by-year comparison
    const yearlyAnalysis = [];
    let cumulativeRent = 0;
    let cumulativeBuy = closingCosts + downPayment;
    let currentRent = totalRentMonthly;
    let breakeven = null;
    const appreciation = 0.035; // 3.5% annual home appreciation
    let homeValue = home;
    let equity = downPayment;

    // Simple mortgage equity calc
    let principal = loanAmount;
    for (let yr = 1; yr <= Math.min(yearsToStay, 15); yr++) {
        // Rent side
        cumulativeRent += currentRent * 12;
        currentRent *= (1 + annualRentIncrease);

        // Buy side
        cumulativeBuy += totalBuyMonthly * 12;
        homeValue *= (1 + appreciation);

        // Estimate equity built this year
        for (let m = 0; m < 12; m++) {
            const interest = principal * (0.0672 / 12);
            const princPaid = monthlyPI - interest;
            principal -= princPaid;
        }
        equity = homeValue - principal;

        // Net cost of buying = costs paid - equity gained
        const netBuyCost = cumulativeBuy - (equity - downPayment);
        const rentAdvantage = cumulativeRent - netBuyCost;

        yearlyAnalysis.push({
            year: yr,
            cumulativeRent: Math.round(cumulativeRent),
            cumulativeBuyCost: Math.round(cumulativeBuy),
            homeEquity: Math.round(equity),
            netBuyCost: Math.round(netBuyCost),
            rentAdvantage: Math.round(rentAdvantage),
            winner: rentAdvantage > 0 ? 'Buying' : 'Renting',
        });

        if (!breakeven && rentAdvantage > 0) {
            breakeven = yr;
        }
    }

    const monthlySavingsRenting = totalBuyMonthly - totalRentMonthly;
    return {
        city,
        summary: {
            monthlyRent: totalRentMonthly,
            monthlyBuyCost: totalBuyMonthly,
            monthlySavingsRenting: Math.max(0, monthlySavingsRenting),
            breakEvenYear: breakeven || 'Beyond analysis period',
            recommendation: !breakeven ? `Renting saves you $${monthlySavingsRenting > 0 ? monthlySavingsRenting : 0}/mo — invest the difference!`
                : breakeven <= 3 ? 'Buying makes financial sense if you plan to stay long-term'
                    : breakeven <= 5 ? 'Both options are competitive — buying is better if staying 5+ years'
                        : 'Renting is more cost-effective for your timeframe',
        },
        buyingDetails: {
            homePrice: home,
            downPayment,
            downPaymentPct: `${Math.round(downPct * 100)}%`,
            loanAmount,
            monthlyPI,
            propertyTax,
            insurance,
            maintenance,
            pmi,
            closingCosts,
        },
        rentingDetails: {
            monthlyRent: rent,
            rentersInsurance: rentInsurance,
            annualRentIncrease: '3%',
        },
        yearlyAnalysis: yearlyAnalysis.slice(0, 10), // Cap at 10 years
        investmentNote: monthlySavingsRenting > 0
            ? `If renting, invest the $${monthlySavingsRenting}/mo savings at 7% returns → $${Math.round(monthlySavingsRenting * 12 * ((Math.pow(1.07, yearsToStay) - 1) / 0.07)).toLocaleString()} in ${yearsToStay} years`
            : 'Buying is cheaper monthly — you won\'t have extra to invest',
        source: 'Based on Zillow/Redfin medians + Freddie Mac PMMS rates',
    };
}
