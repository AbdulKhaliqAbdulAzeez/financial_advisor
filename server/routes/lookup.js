// server/routes/lookup.js
// GET /api/lookup?career=software engineer&city=jersey city nj
// Returns salary (BLS OES), housing (cityData), and tax (state brackets)

import { mapCareerToSOC } from '../data/occupationMap.js';
import { extractStateAbbr, calcEffectiveTax } from '../data/taxBrackets.js';

// ============================================================
//  Phase 3.1 — In-Memory LRU Cache (24-hour TTL)
//  Prevents hammering the public BLS API when many users
//  query the same SOC code (rate limit: 25 requests/day unauthenticated).
// ============================================================

const BLS_CACHE = new Map(); // key: SOC code → { value, expiresAt }
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CACHE_SIZE = 200; // Evict oldest entry when full

function cacheGet(key) {
    const entry = BLS_CACHE.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        BLS_CACHE.delete(key);
        return null;
    }
    return entry.value;
}

function cacheSet(key, value) {
    // Evict oldest entry if at capacity
    if (BLS_CACHE.size >= MAX_CACHE_SIZE) {
        const firstKey = BLS_CACHE.keys().next().value;
        BLS_CACHE.delete(firstKey);
    }
    BLS_CACHE.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

// Exposed for testing
export function getCacheSize() { return BLS_CACHE.size; }
export function clearCache() { BLS_CACHE.clear(); }

// ============================================================
//  Phase 3.2 — Fuzzy City Resolution via Census Geocoding API
//  When a city isn't in our hardcoded tables, we query the free
//  US Census Bureau geocoder to identify the state, then map to
//  the nearest major metro area we have data for.
// ============================================================

const GEO_CACHE = new Map(); // key: normalised city string → resolved city key
const GEO_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** Maps US state abbreviations → the closest major metro we have data for */
const STATE_TO_METRO = {
    NY: 'new york', NJ: 'jersey city', CT: 'new york',
    CA: 'los angeles', WA: 'seattle', OR: 'portland',
    MA: 'boston', PA: 'philadelphia', IL: 'chicago',
    TX: 'dallas', FL: 'miami', GA: 'atlanta',
    CO: 'denver', AZ: 'phoenix', NC: 'charlotte',
    TN: 'nashville', OH: 'columbus', MI: 'detroit',
    MN: 'minneapolis', NV: 'las vegas', UT: 'salt lake',
    VA: 'washington', MD: 'washington', DC: 'washington',
    IN: 'chicago', WI: 'chicago', MO: 'chicago',
    SC: 'charlotte', AL: 'atlanta', LA: 'houston',
    KY: 'nashville', IA: 'minneapolis', KS: 'dallas',
    NE: 'minneapolis', OK: 'dallas', AR: 'dallas',
    MS: 'atlanta', NM: 'phoenix', ID: 'salt lake',
    HI: 'los angeles', AK: 'seattle', ME: 'boston',
    NH: 'boston', VT: 'boston', RI: 'boston',
    DE: 'philadelphia', WV: 'pittsburgh', MT: 'salt lake',
    WY: 'denver', ND: 'minneapolis', SD: 'minneapolis',
};

/**
 * Checks if a city string matches any known key in our data.
 * Returns the matching key or null.
 */
function findKnownCityKey(cityStr) {
    const lower = cityStr.toLowerCase();
    for (const key of Object.keys(HOUSING_DATA)) {
        if (lower.includes(key)) return key;
    }
    for (const key of Object.keys(CITY_COL_FACTORS)) {
        if (lower.includes(key)) return key;
    }
    return null;
}

/**
 * Resolves an unknown city to the nearest known metro area using
 * the US Census Bureau Geocoding API (free, no key required).
 * Returns the resolved city key (e.g. 'minneapolis') or the
 * original string if resolution fails.
 */
async function resolveCity(cityStr) {
    if (!cityStr) return cityStr;

    // 1. Already a known city?
    if (findKnownCityKey(cityStr)) return cityStr;

    // 2. Check geocoding cache
    const cacheKey = cityStr.toLowerCase().trim();
    const cached = GEO_CACHE.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) return cached.value;

    // 3. Query Census geocoder
    try {
        const url = `https://geocoding.geo.census.gov/geocoder/addresses/onelineaddress?address=${encodeURIComponent(cityStr)}&benchmark=Public_AR_Current&format=json`;
        const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
        if (!res.ok) return cityStr;

        const json = await res.json();
        const match = json?.result?.addressMatches?.[0];
        if (!match) return cityStr;

        // Extract state abbreviation from matched address
        const stateAbbr = match.addressComponents?.state;
        if (stateAbbr && STATE_TO_METRO[stateAbbr]) {
            const resolved = STATE_TO_METRO[stateAbbr];
            GEO_CACHE.set(cacheKey, { value: resolved, expiresAt: Date.now() + GEO_CACHE_TTL_MS });
            return resolved;
        }

        // Try to parse state from the matched address string
        const parts = (match.matchedAddress || '').split(',').map(s => s.trim());
        for (const part of parts) {
            const abbr = part.toUpperCase();
            if (STATE_TO_METRO[abbr]) {
                const resolved = STATE_TO_METRO[abbr];
                GEO_CACHE.set(cacheKey, { value: resolved, expiresAt: Date.now() + GEO_CACHE_TTL_MS });
                return resolved;
            }
        }
    } catch {
        // Geocoding failed — fall through to original string
    }

    return cityStr;
}

export { resolveCity }; // exported for testing


// ---- BLS OES National Median Salary fallback table (May 2024 OES) ----
// Used when BLS API call fails or SOC not found in a specific metro
const BLS_NATIONAL_MEDIAN = {
    '15-1252': { median: 130160, label: 'Software Developer' },
    '15-2051': { median: 108020, label: 'Data Scientist' },
    '15-2031': { median: 87910, label: 'Operations Research Analyst' },
    '15-1244': { median: 95360, label: 'Network/Systems Administrator' },
    '15-1212': { median: 120360, label: 'Information Security Analyst' },
    '15-1299': { median: 105000, label: 'Computer Occupations (Other)' },
    '15-1242': { median: 101000, label: 'Database Administrator' },
    '11-3021': { median: 164070, label: 'Computer/IS Manager' },
    '27-1024': { median: 58910, label: 'Graphic Designer' },
    '29-1141': { median: 86070, label: 'Registered Nurse' },
    '29-1215': { median: 239200, label: 'Family Medicine Physician' },
    '29-1051': { median: 132750, label: 'Pharmacist' },
    '29-1123': { median: 97720, label: 'Physical Therapist' },
    '29-1021': { median: 163220, label: 'Dentist' },
    '31-9092': { median: 42000, label: 'Medical Assistant' },
    '29-1224': { median: 239200, label: 'Radiologist' },
    '25-2031': { median: 64000, label: 'Secondary School Teacher' },
    '25-1099': { median: 94530, label: 'Postsecondary Teacher' },
    '13-2011': { median: 79880, label: 'Accountant/Auditor' },
    '13-2051': { median: 99890, label: 'Financial Analyst' },
    '13-2099': { median: 115000, label: 'Securities Financial Specialist' },
    '13-2052': { median: 99580, label: 'Personal Financial Advisor' },
    '11-2021': { median: 157620, label: 'Marketing Manager' },
    '13-1071': { median: 67650, label: 'HR Specialist' },
    '11-3071': { median: 104140, label: 'Transportation Manager' },
    '41-4011': { median: 73180, label: 'Sales Representative' },
    '41-9021': { median: 63540, label: 'Real Estate Broker' },
    '23-1011': { median: 145760, label: 'Lawyer' },
    '23-2011': { median: 59200, label: 'Paralegal' },
    '17-2141': { median: 97040, label: 'Mechanical Engineer' },
    '17-2051': { median: 99490, label: 'Civil Engineer' },
    '17-2071': { median: 107890, label: 'Electrical Engineer' },
    '17-2041': { median: 115060, label: 'Chemical Engineer' },
    '17-1011': { median: 95090, label: 'Architect' },
    '21-1021': { median: 50820, label: 'Social Worker' },
    '19-3031': { median: 96100, label: 'Psychologist' },
    '21-1014': { median: 56000, label: 'Mental Health Counselor' },
    '27-3022': { median: 57500, label: 'Reporter/Journalist' },
    '11-9021': { median: 101290, label: 'Construction Manager' },
    '11-1021': { median: 98100, label: 'General Operations Manager' },
};

// ---- COL salary adjustment by city keyword ----
// Dampened 60% pass-through from COL index
const CITY_COL_FACTORS = {
    'new york': 1.28, 'nyc': 1.28, 'manhattan': 1.28, 'brooklyn': 1.18,
    'jersey city': 1.18, 'hoboken': 1.20,
    'san francisco': 1.35, 'sf': 1.35, 'bay area': 1.30, 'san jose': 1.28,
    'los angeles': 1.22, 'la': 1.22, 'san diego': 1.17,
    'seattle': 1.22, 'bellevue': 1.20,
    'boston': 1.20, 'cambridge': 1.21,
    'washington': 1.17, 'dc': 1.17, 'arlington': 1.15,
    'austin': 1.10, 'denver': 1.10, 'miami': 1.10,
    'chicago': 1.05, 'philadelphia': 1.04, 'atlanta': 1.03,
    'dallas': 1.02, 'houston': 1.00, 'phoenix': 1.01,
    'portland': 1.09, 'sacramento': 1.06,
    'nashville': 1.04, 'charlotte': 1.00, 'raleigh': 1.00,
    'las vegas': 1.01, 'salt lake': 1.03, 'minneapolis': 1.02,
};

// ---- Housing data (HUD FMR 2025 + Zillow Research Q4 2024) ----
const HOUSING_DATA = {
    'new york': { rent1BR: 3800, rent2BR: 5200, source: 'HUD FMR 2025 / Zillow NYC Metro' },
    'nyc': { rent1BR: 3800, rent2BR: 5200, source: 'HUD FMR 2025 / Zillow NYC Metro' },
    'manhattan': { rent1BR: 4200, rent2BR: 5800, source: 'Zillow Manhattan Q4 2024' },
    'brooklyn': { rent1BR: 2900, rent2BR: 3900, source: 'Zillow Brooklyn Q4 2024' },
    'jersey city': { rent1BR: 2600, rent2BR: 3500, source: 'HUD FMR 2025 Newark-Jersey City Metro' },
    'hoboken': { rent1BR: 2850, rent2BR: 3900, source: 'Zillow Hoboken Q4 2024' },
    'san francisco': { rent1BR: 3500, rent2BR: 4800, source: 'HUD FMR 2025 San Francisco Metro' },
    'sf': { rent1BR: 3500, rent2BR: 4800, source: 'HUD FMR 2025 San Francisco Metro' },
    'san jose': { rent1BR: 3200, rent2BR: 4400, source: 'HUD FMR 2025 San Jose Metro' },
    'oakland': { rent1BR: 2700, rent2BR: 3700, source: 'Zillow Oakland Q4 2024' },
    'los angeles': { rent1BR: 2800, rent2BR: 3900, source: 'HUD FMR 2025 Los Angeles Metro' },
    'la': { rent1BR: 2800, rent2BR: 3900, source: 'HUD FMR 2025 Los Angeles Metro' },
    'san diego': { rent1BR: 2600, rent2BR: 3500, source: 'HUD FMR 2025 San Diego Metro' },
    'sacramento': { rent1BR: 1800, rent2BR: 2400, source: 'HUD FMR 2025 Sacramento Metro' },
    'seattle': { rent1BR: 2300, rent2BR: 3200, source: 'HUD FMR 2025 Seattle Metro' },
    'bellevue': { rent1BR: 2200, rent2BR: 3000, source: 'Zillow Bellevue Q4 2024' },
    'boston': { rent1BR: 2900, rent2BR: 3800, source: 'HUD FMR 2025 Boston Metro' },
    'washington': { rent1BR: 2400, rent2BR: 3200, source: 'HUD FMR 2025 Washington DC Metro' },
    'dc': { rent1BR: 2400, rent2BR: 3200, source: 'HUD FMR 2025 Washington DC Metro' },
    'arlington': { rent1BR: 2200, rent2BR: 3000, source: 'HUD FMR 2025 Washington DC Metro' },
    'miami': { rent1BR: 2400, rent2BR: 3200, source: 'HUD FMR 2025 Miami Metro' },
    'austin': { rent1BR: 1900, rent2BR: 2500, source: 'HUD FMR 2025 Austin Metro' },
    'dallas': { rent1BR: 1600, rent2BR: 2100, source: 'HUD FMR 2025 Dallas Metro' },
    'houston': { rent1BR: 1400, rent2BR: 1900, source: 'HUD FMR 2025 Houston Metro' },
    'chicago': { rent1BR: 1900, rent2BR: 2500, source: 'HUD FMR 2025 Chicago Metro' },
    'philadelphia': { rent1BR: 1700, rent2BR: 2200, source: 'HUD FMR 2025 Philadelphia Metro' },
    'atlanta': { rent1BR: 1900, rent2BR: 2500, source: 'HUD FMR 2025 Atlanta Metro' },
    'denver': { rent1BR: 1900, rent2BR: 2500, source: 'HUD FMR 2025 Denver Metro' },
    'phoenix': { rent1BR: 1600, rent2BR: 2100, source: 'HUD FMR 2025 Phoenix Metro' },
    'portland': { rent1BR: 1700, rent2BR: 2300, source: 'HUD FMR 2025 Portland Metro' },
    'nashville': { rent1BR: 1800, rent2BR: 2400, source: 'HUD FMR 2025 Nashville Metro' },
    'charlotte': { rent1BR: 1700, rent2BR: 2200, source: 'HUD FMR 2025 Charlotte Metro' },
    'raleigh': { rent1BR: 1600, rent2BR: 2100, source: 'HUD FMR 2025 Raleigh Metro' },
    'las vegas': { rent1BR: 1600, rent2BR: 2100, source: 'HUD FMR 2025 Las Vegas Metro' },
    'minneapolis': { rent1BR: 1550, rent2BR: 2000, source: 'HUD FMR 2025 Minneapolis Metro' },
    'pittsburgh': { rent1BR: 1300, rent2BR: 1700, source: 'HUD FMR 2025 Pittsburgh Metro' },
    'salt lake': { rent1BR: 1600, rent2BR: 2100, source: 'HUD FMR 2025 Salt Lake City Metro' },
    'detroit': { rent1BR: 1100, rent2BR: 1400, source: 'HUD FMR 2025 Detroit Metro' },
    'columbus': { rent1BR: 1200, rent2BR: 1600, source: 'HUD FMR 2025 Columbus Metro' },
};
const HOUSING_NATIONAL_AVG = { rent1BR: 1740, rent2BR: 2200, source: 'HUD FMR 2025 National Average' };

function lookupHousing(cityStr) {
    const lower = cityStr.toLowerCase();
    for (const [key, data] of Object.entries(HOUSING_DATA)) {
        if (lower.includes(key)) return data;
    }
    return HOUSING_NATIONAL_AVG;
}

function getCOLFactor(cityStr) {
    const lower = cityStr.toLowerCase();
    for (const [key, factor] of Object.entries(CITY_COL_FACTORS)) {
        if (lower.includes(key)) return factor;
    }
    return 1.0;
}

// ---- BLS OES v1 API call (no key required for basic usage) ----
async function fetchBLSSalary(soc) {
    try {
        // National OES series ID: OEUS000000{soc_nodash}03 (annual mean wage)
        const seriesId = `OEUS000000${soc.replace('-', '')}03`;

        // Check cache first (Phase 3.1)
        const cached = cacheGet(soc);
        if (cached !== null) return cached;

        const res = await fetch(`https://api.bls.gov/publicAPI/v1/timeseries/data/${seriesId}`, {
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const latest = json?.Results?.series?.[0]?.data?.[0];
        if (latest?.value) {
            const annual = parseFloat(latest.value) * 2080; // hourly BLS × 2080hrs
            if (!isNaN(annual) && annual > 20000) {
                const result = Math.round(annual / 1000) * 1000;
                cacheSet(soc, result); // Store in cache
                return result;
            }
        }
        return null;
    } catch {
        return null;
    }
}

export async function handleLookup(req, res) {
    const career = (req.query.career || '').trim();
    const city = (req.query.city || '').trim();

    if (!career) {
        return res.status(400).json({ error: 'career parameter required' });
    }

    // ---- 1. Salary ----
    const socMatch = mapCareerToSOC(career);
    let salaryMedian = null;
    let salaryLabel = career;
    let salarySource = 'BLS OES 2024 National';

    if (socMatch) {
        salaryLabel = socMatch.label;
        // Try BLS API first
        salaryMedian = await fetchBLSSalary(socMatch.soc);
        // Fall back to our national median table
        if (!salaryMedian && BLS_NATIONAL_MEDIAN[socMatch.soc]) {
            salaryMedian = BLS_NATIONAL_MEDIAN[socMatch.soc].median;
            salarySource = 'BLS OES May 2024 (national median)';
        }
    }

    // Phase 3.2 — resolve unknown cities via geocoding
    const resolvedCity = city ? await resolveCity(city) : '';

    // Apply COL adjustment for city
    const colFactor = resolvedCity ? getCOLFactor(resolvedCity) : 1.0;
    const adjustedMedian = salaryMedian
        ? Math.round((salaryMedian * colFactor) / 1000) * 1000
        : null;

    const salary = adjustedMedian ?? 65000;
    const lo = Math.round(salary * 0.88 / 1000) * 1000;
    const hi = Math.round(salary * 1.12 / 1000) * 1000;

    // ---- 2. Housing ----
    const housing = lookupHousing(resolvedCity);

    // ---- 3. Taxes ----
    const stateAbbr = city ? extractStateAbbr(city) : null;
    const taxData = stateAbbr ? calcEffectiveTax(salary, stateAbbr) : null;

    return res.json({
        salary: {
            median: salary,
            lo,
            hi,
            label: salaryLabel,
            colFactor,
            source: city && colFactor !== 1.0
                ? `${salarySource} — COL-adjusted for ${city}`
                : salarySource,
            isEstimated: !salaryMedian,
        },
        housing: {
            rent1BR: housing.rent1BR,
            rent2BR: housing.rent2BR,
            roommateShare: Math.round(housing.rent2BR / 2),
            source: housing.source,
        },
        taxes: taxData ? {
            stateAbbr,
            stateName: taxData.stateName,
            stateType: taxData.stateType,
            topMarginalRate: taxData.topMarginalRate,
            stateEffectiveRate: taxData.stateEffectiveRate,
            federalEffectiveRate: taxData.federalEffectiveRate,
            totalEffectiveRate: taxData.totalEffectiveRate,
            takeHomePct: taxData.takeHomePct,
            notes: taxData.notes,
            source: taxData.source,
        } : null,
    });
}
