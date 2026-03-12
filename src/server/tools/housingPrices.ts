// ============================================================
//  housingPrices.js — MCP Tool: Get Housing Prices
//  Returns median home price and rental data for a city
// ============================================================

export const declaration = {
    name: 'get_housing_prices',
    description: 'Gets median home prices and rental costs for a specific city. Use when the user asks about housing costs, affordability, home buying, or when they mention wanting to move to a specific area.',
    parameters: {
        type: 'OBJECT',
        properties: {
            city: {
                type: 'STRING',
                description: 'City name to look up (e.g., "Austin TX", "New York NY")',
            },
        },
        required: ['city'],
    },
};

// Regional housing data based on Zillow/Redfin 2024-2025 medians
const HOUSING_DB = {
    'new york': { medianHome: 750000, rent1BR: 3200, rent2BR: 4100, priceToIncome: 12.5, market: 'Very Hot', yoyChange: '+3.2%' },
    'manhattan': { medianHome: 1100000, rent1BR: 3800, rent2BR: 5200, priceToIncome: 15.0, market: 'Very Hot', yoyChange: '+2.8%' },
    'brooklyn': { medianHome: 850000, rent1BR: 2800, rent2BR: 3600, priceToIncome: 13.0, market: 'Hot', yoyChange: '+3.5%' },
    'jersey city': { medianHome: 620000, rent1BR: 2400, rent2BR: 3200, priceToIncome: 10.0, market: 'Hot', yoyChange: '+4.1%' },
    'hoboken': { medianHome: 680000, rent1BR: 2600, rent2BR: 3400, priceToIncome: 10.5, market: 'Hot', yoyChange: '+3.8%' },
    'los angeles': { medianHome: 950000, rent1BR: 2300, rent2BR: 3100, priceToIncome: 14.0, market: 'Hot', yoyChange: '+5.1%' },
    'san francisco': { medianHome: 1350000, rent1BR: 3100, rent2BR: 4200, priceToIncome: 16.0, market: 'Cooling', yoyChange: '-1.2%' },
    'austin': { medianHome: 450000, rent1BR: 1500, rent2BR: 1950, priceToIncome: 6.5, market: 'Cooling', yoyChange: '-2.5%' },
    'dallas': { medianHome: 380000, rent1BR: 1300, rent2BR: 1700, priceToIncome: 5.8, market: 'Balanced', yoyChange: '+1.8%' },
    'houston': { medianHome: 320000, rent1BR: 1200, rent2BR: 1550, priceToIncome: 5.2, market: 'Balanced', yoyChange: '+2.1%' },
    'chicago': { medianHome: 340000, rent1BR: 1800, rent2BR: 2400, priceToIncome: 5.5, market: 'Balanced', yoyChange: '+3.0%' },
    'miami': { medianHome: 580000, rent1BR: 2200, rent2BR: 3000, priceToIncome: 10.5, market: 'Hot', yoyChange: '+6.2%' },
    'denver': { medianHome: 560000, rent1BR: 1700, rent2BR: 2200, priceToIncome: 8.0, market: 'Cooling', yoyChange: '-0.5%' },
    'seattle': { medianHome: 820000, rent1BR: 2100, rent2BR: 2800, priceToIncome: 11.0, market: 'Balanced', yoyChange: '+1.5%' },
    'phoenix': { medianHome: 420000, rent1BR: 1400, rent2BR: 1800, priceToIncome: 7.0, market: 'Balanced', yoyChange: '+2.0%' },
    'atlanta': { medianHome: 380000, rent1BR: 1600, rent2BR: 2100, priceToIncome: 6.0, market: 'Balanced', yoyChange: '+3.5%' },
    'boston': { medianHome: 780000, rent1BR: 2800, rent2BR: 3500, priceToIncome: 11.5, market: 'Hot', yoyChange: '+4.0%' },
    'washington': { medianHome: 620000, rent1BR: 2200, rent2BR: 2900, priceToIncome: 8.5, market: 'Balanced', yoyChange: '+2.2%' },
    'nashville': { medianHome: 430000, rent1BR: 1600, rent2BR: 2000, priceToIncome: 7.0, market: 'Balanced', yoyChange: '+1.0%' },
    'charlotte': { medianHome: 370000, rent1BR: 1400, rent2BR: 1800, priceToIncome: 6.0, market: 'Balanced', yoyChange: '+3.0%' },
    'raleigh': { medianHome: 415000, rent1BR: 1450, rent2BR: 1850, priceToIncome: 6.5, market: 'Balanced', yoyChange: '+2.8%' },
    'portland': { medianHome: 500000, rent1BR: 1600, rent2BR: 2100, priceToIncome: 8.5, market: 'Cooling', yoyChange: '-1.0%' },
    'minneapolis': { medianHome: 350000, rent1BR: 1300, rent2BR: 1700, priceToIncome: 5.5, market: 'Balanced', yoyChange: '+2.5%' },
};

// National fallback
const NATIONAL_AVG = { medianHome: 420000, rent1BR: 1500, rent2BR: 1950, priceToIncome: 6.5, market: 'Balanced', yoyChange: '+2.5%' };

export async function handler({ city }: { city: string }) {
    const key = city.toLowerCase().replace(/\s*(nj|ny|ca|tx|fl|ga|wa|il|co|az|ma|dc|tn|nc|or|mn|pa)\s*$/i, '').trim();
    const data = (HOUSING_DB as Record<string, typeof NATIONAL_AVG>)[key] || NATIONAL_AVG;
    const isEstimate = !(HOUSING_DB as Record<string, typeof NATIONAL_AVG>)[key];

    return {
        city: city,
        medianHomePrice: data.medianHome,
        downPayment20Pct: Math.round(data.medianHome * 0.2),
        rent1BR: data.rent1BR,
        rent2BR: data.rent2BR,
        priceToIncomeRatio: data.priceToIncome,
        marketCondition: data.market,
        yearOverYearChange: data.yoyChange,
        isEstimate,
        source: isEstimate ? 'National median (city not in database)' : 'Based on Zillow/Redfin 2024-2025 data',
    };
}
