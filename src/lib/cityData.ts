// ============================================================
//  cityData.ts — Cost-of-Living and city financial data
//  All values sourced from BLS, Numbeo, Zillow (2024 averages)
//  Pure data module — no side effects
// ============================================================

export interface CityData {
    /** Display name for AI messages */
    name: string;
    /** Region label */
    region: string;
    /** COL index: 100 = US national average */
    colIndex: number;
    /** Median monthly 1-BR rent */
    medianRent1BR: number;
    /** Median monthly 2-BR rent (halve for roommate share) */
    medianRent2BR: number;
    /** Monthly transit pass cost (0 if no major transit system) */
    transitMonthly: number;
    /** Effective state income tax rate (decimal) */
    incomeTaxRate: number;
}

// ---- City database ----
// Keys are lowercase normalized strings for fuzzy matching
const CITY_DB: Record<string, CityData> = {
    // ── New York ──
    'new york': { name: 'New York, NY', region: 'Northeast', colIndex: 187, medianRent1BR: 3800, medianRent2BR: 5200, transitMonthly: 132, incomeTaxRate: 0.085 },
    'nyc': { name: 'New York, NY', region: 'Northeast', colIndex: 187, medianRent1BR: 3800, medianRent2BR: 5200, transitMonthly: 132, incomeTaxRate: 0.085 },
    'manhattan': { name: 'New York, NY', region: 'Northeast', colIndex: 187, medianRent1BR: 3800, medianRent2BR: 5200, transitMonthly: 132, incomeTaxRate: 0.085 },
    'brooklyn': { name: 'Brooklyn, NY', region: 'Northeast', colIndex: 165, medianRent1BR: 2900, medianRent2BR: 3900, transitMonthly: 132, incomeTaxRate: 0.085 },
    'jersey city': { name: 'Jersey City, NJ', region: 'Northeast', colIndex: 145, medianRent1BR: 2500, medianRent2BR: 3400, transitMonthly: 96, incomeTaxRate: 0.075 },
    'hoboken': { name: 'Hoboken, NJ', region: 'Northeast', colIndex: 148, medianRent1BR: 2800, medianRent2BR: 3800, transitMonthly: 96, incomeTaxRate: 0.075 },
    // ── Boston ──
    'boston': { name: 'Boston, MA', region: 'Northeast', colIndex: 162, medianRent1BR: 2900, medianRent2BR: 3800, transitMonthly: 90, incomeTaxRate: 0.050 },
    'cambridge': { name: 'Cambridge, MA', region: 'Northeast', colIndex: 165, medianRent1BR: 3000, medianRent2BR: 4000, transitMonthly: 90, incomeTaxRate: 0.050 },
    // ── DC / Virginia ──
    'washington': { name: 'Washington, DC', region: 'Mid-Atlantic', colIndex: 153, medianRent1BR: 2400, medianRent2BR: 3200, transitMonthly: 100, incomeTaxRate: 0.085 },
    'dc': { name: 'Washington, DC', region: 'Mid-Atlantic', colIndex: 153, medianRent1BR: 2400, medianRent2BR: 3200, transitMonthly: 100, incomeTaxRate: 0.085 },
    'arlington': { name: 'Arlington, VA', region: 'Mid-Atlantic', colIndex: 148, medianRent1BR: 2200, medianRent2BR: 3000, transitMonthly: 100, incomeTaxRate: 0.057 },
    // ── Philadelphia ──
    'philadelphia': { name: 'Philadelphia, PA', region: 'Mid-Atlantic', colIndex: 112, medianRent1BR: 1700, medianRent2BR: 2200, transitMonthly: 96, incomeTaxRate: 0.046 },
    'philly': { name: 'Philadelphia, PA', region: 'Mid-Atlantic', colIndex: 112, medianRent1BR: 1700, medianRent2BR: 2200, transitMonthly: 96, incomeTaxRate: 0.046 },
    // ── Miami / Florida ──
    'miami': { name: 'Miami, FL', region: 'Southeast', colIndex: 123, medianRent1BR: 2400, medianRent2BR: 3200, transitMonthly: 112, incomeTaxRate: 0.000 },
    'fort lauderdale': { name: 'Fort Lauderdale, FL', region: 'Southeast', colIndex: 116, medianRent1BR: 2100, medianRent2BR: 2800, transitMonthly: 75, incomeTaxRate: 0.000 },
    'tampa': { name: 'Tampa, FL', region: 'Southeast', colIndex: 108, medianRent1BR: 1900, medianRent2BR: 2400, transitMonthly: 65, incomeTaxRate: 0.000 },
    'orlando': { name: 'Orlando, FL', region: 'Southeast', colIndex: 105, medianRent1BR: 1800, medianRent2BR: 2300, transitMonthly: 50, incomeTaxRate: 0.000 },
    // ── Atlanta ──
    'atlanta': { name: 'Atlanta, GA', region: 'Southeast', colIndex: 107, medianRent1BR: 1900, medianRent2BR: 2500, transitMonthly: 95, incomeTaxRate: 0.055 },
    // ── Charlotte / Raleigh ──
    'charlotte': { name: 'Charlotte, NC', region: 'Southeast', colIndex: 102, medianRent1BR: 1700, medianRent2BR: 2200, transitMonthly: 88, incomeTaxRate: 0.052 },
    'raleigh': { name: 'Raleigh, NC', region: 'Southeast', colIndex: 104, medianRent1BR: 1600, medianRent2BR: 2100, transitMonthly: 55, incomeTaxRate: 0.052 },
    // ── Chicago ──
    'chicago': { name: 'Chicago, IL', region: 'Midwest', colIndex: 107, medianRent1BR: 1900, medianRent2BR: 2500, transitMonthly: 105, incomeTaxRate: 0.058 },
    // ── Detroit / Columbus ──
    'detroit': { name: 'Detroit, MI', region: 'Midwest', colIndex: 87, medianRent1BR: 1100, medianRent2BR: 1400, transitMonthly: 70, incomeTaxRate: 0.042 },
    'columbus': { name: 'Columbus, OH', region: 'Midwest', colIndex: 88, medianRent1BR: 1200, medianRent2BR: 1600, transitMonthly: 60, incomeTaxRate: 0.040 },
    'minneapolis': { name: 'Minneapolis, MN', region: 'Midwest', colIndex: 103, medianRent1BR: 1550, medianRent2BR: 2000, transitMonthly: 97, incomeTaxRate: 0.068 },
    // ── Texas ──
    'austin': { name: 'Austin, TX', region: 'South', colIndex: 120, medianRent1BR: 1900, medianRent2BR: 2500, transitMonthly: 50, incomeTaxRate: 0.000 },
    'dallas': { name: 'Dallas, TX', region: 'South', colIndex: 105, medianRent1BR: 1600, medianRent2BR: 2100, transitMonthly: 96, incomeTaxRate: 0.000 },
    'houston': { name: 'Houston, TX', region: 'South', colIndex: 97, medianRent1BR: 1400, medianRent2BR: 1900, transitMonthly: 75, incomeTaxRate: 0.000 },
    'san antonio': { name: 'San Antonio, TX', region: 'South', colIndex: 92, medianRent1BR: 1200, medianRent2BR: 1600, transitMonthly: 48, incomeTaxRate: 0.000 },
    // ── Denver ──
    'denver': { name: 'Denver, CO', region: 'Mountain', colIndex: 119, medianRent1BR: 1900, medianRent2BR: 2500, transitMonthly: 114, incomeTaxRate: 0.044 },
    // ── Phoenix ──
    'phoenix': { name: 'Phoenix, AZ', region: 'Mountain', colIndex: 103, medianRent1BR: 1600, medianRent2BR: 2100, transitMonthly: 64, incomeTaxRate: 0.025 },
    'scottsdale': { name: 'Scottsdale, AZ', region: 'Mountain', colIndex: 110, medianRent1BR: 1800, medianRent2BR: 2400, transitMonthly: 64, incomeTaxRate: 0.025 },
    // ── Las Vegas ──
    'las vegas': { name: 'Las Vegas, NV', region: 'Mountain', colIndex: 104, medianRent1BR: 1600, medianRent2BR: 2100, transitMonthly: 65, incomeTaxRate: 0.000 },
    // ── Seattle ──
    'seattle': { name: 'Seattle, WA', region: 'Pacific NW', colIndex: 150, medianRent1BR: 2300, medianRent2BR: 3200, transitMonthly: 99, incomeTaxRate: 0.000 },
    'bellevue': { name: 'Bellevue, WA', region: 'Pacific NW', colIndex: 145, medianRent1BR: 2200, medianRent2BR: 3000, transitMonthly: 99, incomeTaxRate: 0.000 },
    // ── California ──
    'san francisco': { name: 'San Francisco, CA', region: 'Bay Area', colIndex: 198, medianRent1BR: 3500, medianRent2BR: 4800, transitMonthly: 98, incomeTaxRate: 0.093 },
    'sf': { name: 'San Francisco, CA', region: 'Bay Area', colIndex: 198, medianRent1BR: 3500, medianRent2BR: 4800, transitMonthly: 98, incomeTaxRate: 0.093 },
    'san jose': { name: 'San Jose, CA', region: 'Bay Area', colIndex: 185, medianRent1BR: 3200, medianRent2BR: 4400, transitMonthly: 90, incomeTaxRate: 0.093 },
    'oakland': { name: 'Oakland, CA', region: 'Bay Area', colIndex: 160, medianRent1BR: 2700, medianRent2BR: 3700, transitMonthly: 98, incomeTaxRate: 0.093 },
    'los angeles': { name: 'Los Angeles, CA', region: 'Southern CA', colIndex: 163, medianRent1BR: 2800, medianRent2BR: 3900, transitMonthly: 100, incomeTaxRate: 0.093 },
    'la': { name: 'Los Angeles, CA', region: 'Southern CA', colIndex: 163, medianRent1BR: 2800, medianRent2BR: 3900, transitMonthly: 100, incomeTaxRate: 0.093 },
    'san diego': { name: 'San Diego, CA', region: 'Southern CA', colIndex: 148, medianRent1BR: 2600, medianRent2BR: 3500, transitMonthly: 72, incomeTaxRate: 0.093 },
    'sacramento': { name: 'Sacramento, CA', region: 'Northern CA', colIndex: 128, medianRent1BR: 1800, medianRent2BR: 2400, transitMonthly: 80, incomeTaxRate: 0.093 },
    // ── Portland ──
    'portland': { name: 'Portland, OR', region: 'Pacific NW', colIndex: 128, medianRent1BR: 1700, medianRent2BR: 2300, transitMonthly: 100, incomeTaxRate: 0.075 },
    // ── Nashville ──
    'nashville': { name: 'Nashville, TN', region: 'South', colIndex: 110, medianRent1BR: 1800, medianRent2BR: 2400, transitMonthly: 45, incomeTaxRate: 0.000 },
    // ── Pittsburgh ──
    'pittsburgh': { name: 'Pittsburgh, PA', region: 'Mid-Atlantic', colIndex: 92, medianRent1BR: 1300, medianRent2BR: 1700, transitMonthly: 105, incomeTaxRate: 0.046 },
    // ── Salt Lake City ──
    'salt lake': { name: 'Salt Lake City, UT', region: 'Mountain', colIndex: 108, medianRent1BR: 1600, medianRent2BR: 2100, transitMonthly: 75, incomeTaxRate: 0.048 },
    'slc': { name: 'Salt Lake City, UT', region: 'Mountain', colIndex: 108, medianRent1BR: 1600, medianRent2BR: 2100, transitMonthly: 75, incomeTaxRate: 0.048 },
};

/** National average fallback */
export const NATIONAL_AVERAGE: CityData = {
    name: 'National Average',
    region: 'US Average',
    colIndex: 100,
    medianRent1BR: 1750,
    medianRent2BR: 2200,
    transitMonthly: 80,
    incomeTaxRate: 0.05,
};

/**
 * Fuzzy-match a user-typed city string to our database.
 * Returns null if no close match found.
 */
export function lookupCity(input: string): CityData | null {
    if (!input || input.trim().length < 2) return null;
    const normalized = input.toLowerCase().trim()
        .replace(/,.*$/, '')       // strip ", NY" state suffix
        .replace(/\s+/g, ' ')
        .trim();

    // Exact match first
    if (CITY_DB[normalized]) return CITY_DB[normalized];

    // Partial match — check if any key is a substring of input or vice versa
    for (const [key, data] of Object.entries(CITY_DB)) {
        if (normalized.includes(key) || key.includes(normalized)) return data;
    }
    return null;
}

/**
 * Returns COL multiplier (1.0 = national avg).
 * Safe — always returns a number.
 */
export function getCOLMultiplier(input: string): number {
    const city = lookupCity(input);
    return city ? city.colIndex / 100 : 1.0;
}

/**
 * Resolves the most relevant city from the profile.
 * Prefers futureCity if set, falls back to currentCity.
 */
export function getEffectiveCity(profile: { futureCity?: string; currentCity?: string }): string {
    return (profile.futureCity && profile.futureCity.trim().length > 0)
        ? profile.futureCity
        : (profile.currentCity ?? '');
}

/**
 * Returns city data for the effective city, or national average.
 */
export function getEffectiveCityData(profile: { futureCity?: string; currentCity?: string }): CityData {
    const cityStr = getEffectiveCity(profile);
    return lookupCity(cityStr) ?? NATIONAL_AVERAGE;
}
