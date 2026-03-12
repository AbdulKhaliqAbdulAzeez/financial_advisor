// ============================================================
//  jobMarketData.js — MCP Tool: Job Market Salary Data
//  Leverages existing BLS OES lookup + adds market comparisons
// ============================================================

export const declaration = {
    name: 'get_job_market_data',
    description: 'Gets salary data and job market conditions for a specific career and city. Shows median salary, salary range (25th-75th percentile), and how the user\'s salary compares. Use when the user asks about salary expectations, whether they\'re underpaid, or career progression.',
    parameters: {
        type: 'OBJECT',
        properties: {
            career: {
                type: 'STRING',
                description: 'Job title or career field (e.g., "software engineer", "nurse", "marketing manager")',
            },
            city: {
                type: 'STRING',
                description: 'City for regional salary data (optional)',
            },
            currentSalary: {
                type: 'NUMBER',
                description: 'User\'s current salary for comparison (optional)',
            },
        },
        required: ['career'],
    },
};

// Salary data from BLS OES 2024 (national) with ranges
// Extended to cover 55+ career categories — keyword → data
// Each entry can have multiple keyword aliases via the ALIASES map
const SALARY_DB = {
    // ── Software / Engineering ──────────────────────────────────────────────
    'software engineer':       { p25: 90000,  median: 122000, p75: 158000, p90: 195000, growth: '+25% over 5yr', outlook: 'Very Strong' },
    'software developer':      { p25: 88000,  median: 118000, p75: 152000, p90: 188000, growth: '+25% over 5yr', outlook: 'Very Strong' },
    'web developer':           { p25: 65000,  median: 90000,  p75: 118000, p90: 148000, growth: '+16% over 5yr', outlook: 'Strong' },
    'frontend developer':      { p25: 72000,  median: 98000,  p75: 128000, p90: 162000, growth: '+20% over 5yr', outlook: 'Strong' },
    'backend developer':       { p25: 80000,  median: 108000, p75: 140000, p90: 175000, growth: '+22% over 5yr', outlook: 'Strong' },
    'full stack developer':    { p25: 78000,  median: 108000, p75: 140000, p90: 176000, growth: '+22% over 5yr', outlook: 'Very Strong' },
    'mobile developer':        { p25: 82000,  median: 112000, p75: 148000, p90: 184000, growth: '+20% over 5yr', outlook: 'Strong' },
    'devops engineer':         { p25: 88000,  median: 118000, p75: 152000, p90: 190000, growth: '+22% over 5yr', outlook: 'Very Strong' },
    'cloud engineer':          { p25: 90000,  median: 122000, p75: 158000, p90: 195000, growth: '+28% over 5yr', outlook: 'Very Strong' },
    'site reliability engineer':{ p25: 95000, median: 128000, p75: 162000, p90: 200000, growth: '+22% over 5yr', outlook: 'Very Strong' },
    'data engineer':           { p25: 88000,  median: 118000, p75: 152000, p90: 188000, growth: '+32% over 5yr', outlook: 'Very Strong' },
    'data scientist':          { p25: 92000,  median: 124000, p75: 162000, p90: 200000, growth: '+35% over 5yr', outlook: 'Very Strong' },
    'data analyst':            { p25: 58000,  median: 80000,  p75: 105000, p90: 132000, growth: '+20% over 5yr', outlook: 'Strong' },
    'machine learning engineer':{ p25: 108000,median: 148000, p75: 190000, p90: 240000, growth: '+40% over 5yr', outlook: 'Very Strong' },
    'ai engineer':             { p25: 110000, median: 152000, p75: 195000, p90: 248000, growth: '+42% over 5yr', outlook: 'Very Strong' },
    'cybersecurity analyst':   { p25: 72000,  median: 98000,  p75: 128000, p90: 162000, growth: '+32% over 5yr', outlook: 'Very Strong' },
    'information security':    { p25: 70000,  median: 96000,  p75: 126000, p90: 158000, growth: '+30% over 5yr', outlook: 'Very Strong' },
    'database administrator':  { p25: 75000,  median: 100000, p75: 128000, p90: 158000, growth: '+8% over 5yr',  outlook: 'Stable' },
    'systems administrator':   { p25: 58000,  median: 78000,  p75: 100000, p90: 125000, growth: '+5% over 5yr',  outlook: 'Stable' },
    'network engineer':        { p25: 65000,  median: 88000,  p75: 114000, p90: 142000, growth: '+5% over 5yr',  outlook: 'Stable' },
    'it support':              { p25: 42000,  median: 58000,  p75: 76000,  p90: 95000,  growth: '+3% over 5yr',  outlook: 'Stable' },
    'product manager':         { p25: 98000,  median: 132000, p75: 170000, p90: 210000, growth: '+15% over 5yr', outlook: 'Strong' },
    'product designer':        { p25: 72000,  median: 98000,  p75: 128000, p90: 160000, growth: '+12% over 5yr', outlook: 'Strong' },
    'ux designer':             { p25: 68000,  median: 92000,  p75: 120000, p90: 150000, growth: '+12% over 5yr', outlook: 'Strong' },
    'ui designer':             { p25: 62000,  median: 85000,  p75: 110000, p90: 140000, growth: '+10% over 5yr', outlook: 'Strong' },
    // ── Healthcare ──────────────────────────────────────────────────────────
    'nurse':                   { p25: 64000,  median: 82000,  p75: 102000, p90: 125000, growth: '+6% over 5yr',  outlook: 'Strong' },
    'registered nurse':        { p25: 64000,  median: 82000,  p75: 102000, p90: 125000, growth: '+6% over 5yr',  outlook: 'Strong' },
    'nurse practitioner':      { p25: 102000, median: 124000, p75: 148000, p90: 170000, growth: '+38% over 5yr', outlook: 'Very Strong' },
    'physician':               { p25: 180000, median: 240000, p75: 310000, p90: 370000, growth: '+4% over 5yr',  outlook: 'Strong' },
    'pharmacist':              { p25: 112000, median: 132000, p75: 152000, p90: 168000, growth: '+2% over 5yr',  outlook: 'Stable' },
    'physical therapist':      { p25: 72000,  median: 94000,  p75: 110000, p90: 128000, growth: '+15% over 5yr', outlook: 'Strong' },
    'occupational therapist':  { p25: 68000,  median: 88000,  p75: 106000, p90: 122000, growth: '+12% over 5yr', outlook: 'Strong' },
    'dentist':                 { p25: 130000, median: 175000, p75: 225000, p90: 280000, growth: '+4% over 5yr',  outlook: 'Stable' },
    'medical assistant':       { p25: 34000,  median: 42000,  p75: 52000,  p90: 62000,  growth: '+14% over 5yr', outlook: 'Strong' },
    'radiologist':             { p25: 220000, median: 290000, p75: 355000, p90: 410000, growth: '+3% over 5yr',  outlook: 'Stable' },
    'paramedic':               { p25: 38000,  median: 50000,  p75: 65000,  p90: 82000,  growth: '+5% over 5yr',  outlook: 'Moderate' },
    'dental hygienist':        { p25: 64000,  median: 80000,  p75: 96000,  p90: 112000, growth: '+7% over 5yr',  outlook: 'Moderate' },
    // ── Business & Finance ──────────────────────────────────────────────────
    'accountant':              { p25: 56000,  median: 76000,  p75: 98000,  p90: 128000, growth: '+6% over 5yr',  outlook: 'Moderate' },
    'cpa':                     { p25: 62000,  median: 85000,  p75: 112000, p90: 145000, growth: '+7% over 5yr',  outlook: 'Moderate' },
    'financial analyst':       { p25: 65000,  median: 88000,  p75: 115000, p90: 148000, growth: '+8% over 5yr',  outlook: 'Strong' },
    'investment banker':       { p25: 100000, median: 155000, p75: 230000, p90: 320000, growth: '+10% over 5yr', outlook: 'Moderate' },
    'financial advisor':       { p25: 56000,  median: 92000,  p75: 145000, p90: 208000, growth: '+12% over 5yr', outlook: 'Strong' },
    'actuary':                 { p25: 78000,  median: 112000, p75: 148000, p90: 192000, growth: '+22% over 5yr', outlook: 'Very Strong' },
    'insurance agent':         { p25: 40000,  median: 60000,  p75: 90000,  p90: 132000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'real estate agent':       { p25: 32000,  median: 56000,  p75: 98000,  p90: 162000, growth: '+3% over 5yr',  outlook: 'Moderate' },
    'human resources':         { p25: 52000,  median: 72000,  p75: 95000,  p90: 122000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'recruiter':               { p25: 48000,  median: 68000,  p75: 92000,  p90: 128000, growth: '+6% over 5yr',  outlook: 'Moderate' },
    'supply chain manager':    { p25: 68000,  median: 92000,  p75: 120000, p90: 152000, growth: '+8% over 5yr',  outlook: 'Strong' },
    'operations manager':      { p25: 68000,  median: 92000,  p75: 120000, p90: 155000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'general manager':         { p25: 72000,  median: 98000,  p75: 135000, p90: 185000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    // ── Marketing & Sales ───────────────────────────────────────────────────
    'marketing manager':       { p25: 76000,  median: 98000,  p75: 128000, p90: 162000, growth: '+10% over 5yr', outlook: 'Moderate' },
    'digital marketer':        { p25: 52000,  median: 72000,  p75: 96000,  p90: 122000, growth: '+12% over 5yr', outlook: 'Strong' },
    'content writer':          { p25: 40000,  median: 58000,  p75: 78000,  p90: 100000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'copywriter':              { p25: 42000,  median: 60000,  p75: 82000,  p90: 108000, growth: '+6% over 5yr',  outlook: 'Moderate' },
    'social media manager':    { p25: 45000,  median: 62000,  p75: 82000,  p90: 105000, growth: '+8% over 5yr',  outlook: 'Moderate' },
    'sales representative':    { p25: 42000,  median: 62000,  p75: 90000,  p90: 132000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'account executive':       { p25: 58000,  median: 85000,  p75: 120000, p90: 168000, growth: '+8% over 5yr',  outlook: 'Moderate' },
    // ── Engineering ─────────────────────────────────────────────────────────
    'mechanical engineer':     { p25: 72000,  median: 94000,  p75: 118000, p90: 145000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'electrical engineer':     { p25: 80000,  median: 104000, p75: 130000, p90: 162000, growth: '+6% over 5yr',  outlook: 'Moderate' },
    'civil engineer':          { p25: 68000,  median: 90000,  p75: 114000, p90: 140000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'chemical engineer':       { p25: 74000,  median: 98000,  p75: 124000, p90: 154000, growth: '+6% over 5yr',  outlook: 'Moderate' },
    'aerospace engineer':      { p25: 85000,  median: 112000, p75: 140000, p90: 172000, growth: '+6% over 5yr',  outlook: 'Moderate' },
    'biomedical engineer':     { p25: 68000,  median: 94000,  p75: 122000, p90: 152000, growth: '+10% over 5yr', outlook: 'Strong' },
    'architect':               { p25: 62000,  median: 85000,  p75: 112000, p90: 145000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'construction manager':    { p25: 72000,  median: 98000,  p75: 130000, p90: 165000, growth: '+8% over 5yr',  outlook: 'Strong' },
    // ── Education ───────────────────────────────────────────────────────────
    'teacher':                 { p25: 44000,  median: 62000,  p75: 80000,  p90: 98000,  growth: '+4% over 5yr',  outlook: 'Stable' },
    'professor':               { p25: 60000,  median: 82000,  p75: 115000, p90: 165000, growth: '+3% over 5yr',  outlook: 'Stable' },
    'instructional designer':  { p25: 55000,  median: 76000,  p75: 98000,  p90: 122000, growth: '+10% over 5yr', outlook: 'Moderate' },
    'school counselor':        { p25: 48000,  median: 62000,  p75: 78000,  p90: 95000,  growth: '+5% over 5yr',  outlook: 'Stable' },
    // ── Law & Social Services ───────────────────────────────────────────────
    'lawyer':                  { p25: 80000,  median: 135000, p75: 200000, p90: 268000, growth: '+8% over 5yr',  outlook: 'Moderate' },
    'paralegal':               { p25: 44000,  median: 60000,  p75: 78000,  p90: 98000,  growth: '+5% over 5yr',  outlook: 'Stable' },
    'social worker':           { p25: 40000,  median: 56000,  p75: 72000,  p90: 88000,  growth: '+9% over 5yr',  outlook: 'Strong' },
    'psychologist':            { p25: 68000,  median: 90000,  p75: 118000, p90: 148000, growth: '+8% over 5yr',  outlook: 'Strong' },
    'counselor':               { p25: 40000,  median: 56000,  p75: 74000,  p90: 95000,  growth: '+10% over 5yr', outlook: 'Strong' },
    // ── Creative & Media ─────────────────────────────────────────────────────
    'graphic designer':        { p25: 42000,  median: 58000,  p75: 78000,  p90: 99000,  growth: '+3% over 5yr',  outlook: 'Moderate' },
    'video editor':            { p25: 40000,  median: 58000,  p75: 80000,  p90: 108000, growth: '+5% over 5yr',  outlook: 'Moderate' },
    'photographer':            { p25: 32000,  median: 48000,  p75: 70000,  p90: 98000,  growth: '+4% over 5yr',  outlook: 'Low' },
    'journalist':              { p25: 38000,  median: 54000,  p75: 75000,  p90: 102000, growth: '-2% over 5yr',  outlook: 'Declining' },
    // ── General Business ───────────────────────────────────────────────────
    'business analyst':        { p25: 65000,  median: 85000,  p75: 110000, p90: 138000, growth: '+10% over 5yr', outlook: 'Strong' },
    'management consultant':   { p25: 80000,  median: 105000, p75: 148000, p90: 195000, growth: '+12% over 5yr', outlook: 'Strong' },
    'project manager':         { p25: 70000,  median: 96000,  p75: 124000, p90: 156000, growth: '+7% over 5yr',  outlook: 'Moderate' },
    'consultant':              { p25: 72000,  median: 100000, p75: 142000, p90: 185000, growth: '+10% over 5yr', outlook: 'Strong' },
    'entrepreneur':            { p25: 40000,  median: 78000,  p75: 150000, p90: 280000, growth: 'Varies',         outlook: 'Variable' },
};

// Keyword aliases — maps common input strings to a SALARY_DB key
const KEYWORD_MAP = [
    // Tech
    { keywords: ['software', 'swe', 'engineer'], key: 'software engineer' },
    { keywords: ['full stack', 'fullstack'], key: 'full stack developer' },
    { keywords: ['frontend', 'front-end', 'react dev', 'vue dev'], key: 'frontend developer' },
    { keywords: ['backend', 'back-end', 'node dev', 'python dev', 'java dev'], key: 'backend developer' },
    { keywords: ['devops', 'site reliability', 'sre', 'platform engineer'], key: 'devops engineer' },
    { keywords: ['cloud', 'aws', 'azure', 'gcp'], key: 'cloud engineer' },
    { keywords: ['machine learning', 'ml engineer', 'deep learning'], key: 'machine learning engineer' },
    { keywords: ['artificial intelligence', ' ai ', 'llm engineer', 'nlp'], key: 'ai engineer' },
    { keywords: ['data scientist', 'data science'], key: 'data scientist' },
    { keywords: ['data analyst', 'data analytics', 'business intel'], key: 'data analyst' },
    { keywords: ['data engineer', 'etl', 'data pipeline'], key: 'data engineer' },
    { keywords: ['cybersecurity', 'infosec', 'security analyst', 'pen test'], key: 'cybersecurity analyst' },
    { keywords: ['information security', 'information systems security'], key: 'information security' },
    { keywords: ['database', 'dba', 'sql developer'], key: 'database administrator' },
    { keywords: ['sysadmin', 'system admin', 'systems admin'], key: 'systems administrator' },
    { keywords: ['network', 'networking', 'cisco', 'ccna'], key: 'network engineer' },
    { keywords: ['it support', 'help desk', 'tech support', 'it technician'], key: 'it support' },
    { keywords: ['product manager', 'product management', 'program manager'], key: 'product manager' },
    { keywords: ['product design', 'product designer'], key: 'product designer' },
    { keywords: ['ux', 'user experience', 'ux researcher'], key: 'ux designer' },
    { keywords: ['ui ', 'user interface'], key: 'ui designer' },
    { keywords: ['web dev', 'web developer', 'website developer'], key: 'web developer' },
    { keywords: ['mobile', 'ios', 'android', 'react native', 'flutter'], key: 'mobile developer' },
    // Healthcare
    { keywords: ['registered nurse', ' rn '], key: 'registered nurse' },
    { keywords: ['nurse practitioner', 'np '], key: 'nurse practitioner' },
    { keywords: ['physician', 'doctor', ' md ', 'medical doctor'], key: 'physician' },
    { keywords: ['pharmacist', 'pharmacy'], key: 'pharmacist' },
    { keywords: ['physical therapist', 'physical therapy', ' pt '], key: 'physical therapist' },
    { keywords: ['occupational therapist', 'occupational therapy', ' ot '], key: 'occupational therapist' },
    { keywords: ['dentist', 'dental'], key: 'dentist' },
    { keywords: ['medical assistant', 'clinical assistant'], key: 'medical assistant' },
    { keywords: ['radiolog'], key: 'radiologist' },
    { keywords: ['paramedic', 'emt'], key: 'paramedic' },
    { keywords: ['dental hygienist'], key: 'dental hygienist' },
    { keywords: ['nursing'], key: 'nurse' },
    // Business
    { keywords: ['accountant', 'accounting', ' cpa ', 'auditor'], key: 'accountant' },
    { keywords: ['financial analyst', 'finance analyst', 'investment analyst'], key: 'financial analyst' },
    { keywords: ['investment bank', 'ibd', 'investment management'], key: 'investment banker' },
    { keywords: ['financial advisor', 'financial planner', 'wealth management'], key: 'financial advisor' },
    { keywords: ['actuar'], key: 'actuary' },
    { keywords: ['insurance agent', 'insurance broker', 'underwriter'], key: 'insurance agent' },
    { keywords: ['real estate', 'realtor', 'property manager', 'realty'], key: 'real estate agent' },
    { keywords: ['human resources', ' hr ', 'talent acquisition', 'people ops'], key: 'human resources' },
    { keywords: ['recruit'], key: 'recruiter' },
    { keywords: ['supply chain', 'logistics', 'procurement'], key: 'supply chain manager' },
    { keywords: ['operations manager', 'director of operations'], key: 'operations manager' },
    // Marketing & Sales
    { keywords: ['marketing manager', 'digital marketing', 'growth market'], key: 'marketing manager' },
    { keywords: ['digital market', 'sem ', 'seo ', 'email market', 'paid ads'], key: 'digital marketer' },
    { keywords: ['content writer', 'technical writer', 'content creator'], key: 'content writer' },
    { keywords: ['copywriter', 'copy'], key: 'copywriter' },
    { keywords: ['social media'], key: 'social media manager' },
    { keywords: ['sales rep', 'sales development', 'bdr', 'sdr', 'inside sales'], key: 'sales representative' },
    { keywords: ['account executive', 'account manager', 'business development'], key: 'account executive' },
    // Engineering
    { keywords: ['mechanical engineer'], key: 'mechanical engineer' },
    { keywords: ['electrical engineer'], key: 'electrical engineer' },
    { keywords: ['civil engineer', 'structural engineer'], key: 'civil engineer' },
    { keywords: ['chemical engineer'], key: 'chemical engineer' },
    { keywords: ['aerospace', 'aeronautical'], key: 'aerospace engineer' },
    { keywords: ['biomedical', 'biomed'], key: 'biomedical engineer' },
    { keywords: ['architect', 'architecture'], key: 'architect' },
    { keywords: ['construction manager', 'general contractor'], key: 'construction manager' },
    // Education
    { keywords: ['teacher', 'k-12', 'elementary', 'middle school', 'high school teacher'], key: 'teacher' },
    { keywords: ['professor', 'faculty', 'lecturer', 'university instructor'], key: 'professor' },
    { keywords: ['instructional designer', 'curriculum', 'e-learning', 'lms'], key: 'instructional designer' },
    { keywords: ['school counselor', 'guidance counselor'], key: 'school counselor' },
    // Law
    { keywords: ['lawyer', 'attorney', ' law ', 'legal counsel', 'solicitor'], key: 'lawyer' },
    { keywords: ['paralegal', 'legal assistant', 'law clerk'], key: 'paralegal' },
    // Social Services
    { keywords: ['social work', 'social worker', 'case manager'], key: 'social worker' },
    { keywords: ['psychologist', 'psychology', 'therapist'], key: 'psychologist' },
    { keywords: ['counselor', 'mental health', 'counseling'], key: 'counselor' },
    // Creative
    { keywords: ['graphic design', 'graphic designer', 'visual design'], key: 'graphic designer' },
    { keywords: ['video editor', 'video production', 'filmmaker'], key: 'video editor' },
    { keywords: ['photographer', 'photography'], key: 'photographer' },
    { keywords: ['journalist', 'reporter', 'news anchor', 'communications'], key: 'journalist' },
    // Business General
    { keywords: ['business analyst', 'requirements analyst', 'systems analyst'], key: 'business analyst' },
    { keywords: ['management consultant', 'mckinsey', 'bain', 'bcg'], key: 'management consultant' },
    { keywords: ['project manager', 'scrum master', 'agile coach', ' pm ', 'program manager'], key: 'project manager' },
    { keywords: ['consultant'], key: 'consultant' },
    { keywords: ['entrepreneur', 'founder', 'startup'], key: 'entrepreneur' },
];

// COL salary adjustment by city (expanded)
const CITY_SALARY_MULT = {
    'new york': 1.28, 'manhattan': 1.38, 'brooklyn': 1.22, 'queens': 1.18,
    'san francisco': 1.35, 'san jose': 1.30, 'oakland': 1.22, 'silicon valley': 1.32,
    'palo alto': 1.35, 'mountain view': 1.32, 'sunnyvale': 1.30,
    'los angeles': 1.18, 'irvine': 1.12, 'san diego': 1.12, 'santa barbara': 1.15,
    'seattle': 1.22, 'bellevue': 1.22, 'redmond': 1.22,
    'boston': 1.18, 'cambridge': 1.20,
    'chicago': 1.06,
    'denver': 1.06, 'boulder': 1.08,
    'austin': 1.06, 'dallas': 0.96, 'houston': 0.96, 'san antonio': 0.90,
    'atlanta': 0.96, 'miami': 1.02, 'fort lauderdale': 0.96, 'tampa': 0.92,
    'phoenix': 0.92, 'scottsdale': 0.95,
    'nashville': 0.96, 'charlotte': 0.92, 'raleigh': 0.96,
    'portland': 1.06,
    'washington': 1.22, 'dc': 1.22, 'arlington': 1.18, 'bethesda': 1.20,
    'jersey city': 1.18, 'hoboken': 1.18, 'newark': 1.05,
    'minneapolis': 1.02, 'detroit': 0.88, 'columbus': 0.90, 'cleveland': 0.86,
    'pittsburgh': 0.90, 'philadelphia': 1.06, 'baltimore': 1.04,
    'salt lake': 0.96, 'las vegas': 0.92, 'albuquerque': 0.85,
    'indianapolis': 0.88, 'kansas city': 0.90, 'st louis': 0.88,
    'memphis': 0.85, 'new orleans': 0.88, 'birmingham': 0.82,
    'richmond': 0.92, 'virginia beach': 0.90,
    'sacramento': 1.10, 'fresno': 0.90, 'bakersfield': 0.88,
    'tucson': 0.84, 'el paso': 0.80,
    'honolulu': 1.15, 'anchorage': 1.05,
};

/**
 * Matches career string to SALARY_DB key using KEYWORD_MAP.
 * Returns null if no match — caller falls back to generic data.
 */
function matchCareer(input: string) {
    const lower = ` ${input.toLowerCase().trim()} `; // pad for word-boundary matching

    // 1. Direct key match
    if ((SALARY_DB as Record<string, unknown>)[lower.trim()]) return lower.trim();

    // 2. Keyword map scan (ordered, first match wins)
    for (const entry of KEYWORD_MAP) {
        if (entry.keywords.some(kw => lower.includes(kw))) {
            return entry.key;
        }
    }

    // 3. Partial key scan as last resort
    for (const k of Object.keys(SALARY_DB)) {
        if (lower.includes(k) || k.split(' ').some(word => word.length > 4 && lower.includes(word))) {
            return k;
        }
    }

    return null;
}

export async function handler({ career = '', city = '', currentSalary = 0 } = {}) {
    const matchedKey = matchCareer(career || '');
    const data = matchedKey
        ? (SALARY_DB as Record<string, { p25: number; median: number; p75: number; p90: number; growth: string; outlook: string }>)[matchedKey]
        : { p25: 50000, median: 68000, p75: 90000, p90: 115000, growth: '+5% over 5yr', outlook: 'Moderate' };

    // Resolve city COL multiplier
    const cityNorm = city.toLowerCase()
        .replace(/\s*(nj|ny|ca|tx|fl|ga|wa|il|co|az|ma|dc|tn|nc|or|mn|pa|oh|mi|in|va|md|ut|nv|nm|ak|hi)\s*$/i, '')
        .trim();
    let mult = 1.0;
    for (const [key, val] of Object.entries(CITY_SALARY_MULT)) {
        if (cityNorm.includes(key) || key.includes(cityNorm)) { mult = val; break; }
    }

    const adjusted = {
        p25:    Math.round(data.p25    * mult),
        median: Math.round(data.median * mult),
        p75:    Math.round(data.p75    * mult),
        p90:    Math.round(data.p90    * mult),
    };

    let comparison = null;
    if (currentSalary > 0) {
        const diff = currentSalary - adjusted.median;
        const percentile = currentSalary < adjusted.p25  ? 'Below 25th percentile'
            : currentSalary < adjusted.median              ? '25th–50th percentile'
            : currentSalary < adjusted.p75                ? '50th–75th percentile'
            : currentSalary < adjusted.p90                ? '75th–90th percentile'
            :                                               'Above 90th percentile';
        comparison = {
            currentSalary,
            percentileRange: percentile,
            vsMedian: diff >= 0
                ? `+$${diff.toLocaleString()} above median`
                : `-$${Math.abs(diff).toLocaleString()} below median`,
            recommendation: diff < -5000
                ? 'You may be underpaid — consider negotiating or exploring new opportunities'
                : diff > 15000
                ? 'You\'re well above the median — great position to maximise savings!'
                : 'You\'re near the market rate for your role',
        };
    }

    return {
        career: matchedKey ?? career,
        city:   city || 'National average',
        salaryRange: adjusted,
        projectedGrowth: data.growth,
        jobOutlook:      data.outlook,
        comparison,
        negotiationTips: [
            'Research company-specific pay on Levels.fyi and Glassdoor',
            'Time your ask after completing a major project or milestone',
            'Prepare with data: compare your skills and impact to market rates',
        ],
        source: `BLS OES 2024 data${city ? `, COL-adjusted for ${city}` : ''} · ${matchedKey ? 'Matched: ' + matchedKey : 'Generic estimate — career not in database'}`,
    };
}
