// server/data/occupationMap.js
// Maps career keyword strings → BLS SOC codes + readable labels
// SOC codes used for OES API queries
// Source: BLS Standard Occupational Classification 2018

export const OCCUPATION_MAP = [
    // ── Technology ──
    { keywords: ['software', 'swe', 'full stack', 'fullstack', 'frontend', 'backend', 'web dev', 'web developer'], soc: '15-1252', label: 'Software Developer' },
    { keywords: ['data scientist', 'data science', 'machine learning', 'ml engineer', 'ai engineer'], soc: '15-2051', label: 'Data Scientist' },
    { keywords: ['data analyst', 'data analytics', 'business analyst'], soc: '15-2031', label: 'Operations Research Analyst' },
    { keywords: ['information technology', 'information systems', 'it support', 'help desk', 'sysadmin', 'systems administrator'], soc: '15-1244', label: 'Network and Computer Systems Administrator' },
    { keywords: ['cybersecurity', 'security analyst', 'infosec', 'information security'], soc: '15-1212', label: 'Information Security Analyst' },
    { keywords: ['cloud', 'devops', 'site reliability', 'sre', 'infrastructure engineer'], soc: '15-1299', label: 'Computer Occupations (Other)' },
    { keywords: ['database', 'dba', 'database administrator'], soc: '15-1242', label: 'Database Administrator' },
    { keywords: ['product manager', 'product management'], soc: '11-3021', label: 'Computer and Information Systems Manager' },
    { keywords: ['ux designer', 'ui designer', 'user experience', 'product designer'], soc: '27-1024', label: 'Graphic Designer' },
    // ── Healthcare ──
    { keywords: ['nursing', 'nurse', 'registered nurse', 'rn '], soc: '29-1141', label: 'Registered Nurse' },
    { keywords: ['physician', 'doctor', ' md ', 'medical doctor'], soc: '29-1215', label: 'Family Medicine Physician' },
    { keywords: ['pharmacist', 'pharmacy'], soc: '29-1051', label: 'Pharmacist' },
    { keywords: ['physical therapist', 'physical therapy', ' pt '], soc: '29-1123', label: 'Physical Therapist' },
    { keywords: ['dentist', 'dental'], soc: '29-1021', label: 'Dentist' },
    { keywords: ['medical assistant', 'clinical assistant'], soc: '31-9092', label: 'Medical Assistant' },
    { keywords: ['radiologist', 'radiology', 'medical imaging'], soc: '29-1224', label: 'Radiologist' },
    // ── Education ──
    { keywords: ['teacher', 'k-12', 'elementary', 'middle school', 'high school teacher'], soc: '25-2031', label: 'Secondary School Teacher' },
    { keywords: ['professor', 'university faculty', 'college instructor'], soc: '25-1099', label: 'Postsecondary Teacher' },
    // ── Business & Finance ──
    { keywords: ['accountant', 'accounting', 'cpa', 'auditor'], soc: '13-2011', label: 'Accountant and Auditor' },
    { keywords: ['financial analyst', 'finance analyst', 'investment analyst'], soc: '13-2051', label: 'Financial and Investment Analyst' },
    { keywords: ['investment banking', 'investment banker', 'ibd'], soc: '13-2099', label: 'Financial Specialist (Securities)' },
    { keywords: ['financial advisor', 'financial planner', 'wealth management'], soc: '13-2052', label: 'Personal Financial Advisor' },
    { keywords: ['marketing', 'digital marketing', 'content marketing', 'marketing manager'], soc: '11-2021', label: 'Marketing Manager' },
    { keywords: ['human resources', ' hr ', 'recruiter', 'talent acquisition'], soc: '13-1071', label: 'Human Resources Specialist' },
    { keywords: ['supply chain', 'logistics', 'operations manager'], soc: '11-3071', label: 'Transportation Manager' },
    { keywords: ['sales', 'account executive', 'business development', 'bdr', 'sdr'], soc: '41-4011', label: 'Sales Representative' },
    { keywords: ['real estate', 'realtor', 'property manager'], soc: '41-9021', label: 'Real Estate Broker' },
    // ── Law ──
    { keywords: ['lawyer', 'attorney', ' law ', 'legal counsel'], soc: '23-1011', label: 'Lawyer' },
    { keywords: ['paralegal'], soc: '23-2011', label: 'Paralegal and Legal Assistant' },
    // ── Engineering ──
    { keywords: ['mechanical engineer'], soc: '17-2141', label: 'Mechanical Engineer' },
    { keywords: ['civil engineer', 'structural engineer'], soc: '17-2051', label: 'Civil Engineer' },
    { keywords: ['electrical engineer'], soc: '17-2071', label: 'Electrical Engineer' },
    { keywords: ['chemical engineer'], soc: '17-2041', label: 'Chemical Engineer' },
    { keywords: ['architect'], soc: '17-1011', label: 'Architect' },
    // ── Social Services ──
    { keywords: ['social work', 'social worker', 'case manager'], soc: '21-1021', label: 'Child, Family, and School Social Worker' },
    { keywords: ['psychologist', 'psychology'], soc: '19-3031', label: 'Clinical and Counseling Psychologist' },
    { keywords: ['counselor', 'therapist', 'mental health'], soc: '21-1014', label: 'Mental Health Counselor' },
    // ── Communications & Arts ──
    { keywords: ['journalist', 'reporter', 'communications'], soc: '27-3022', label: 'News Analyst / Reporter' },
    { keywords: ['graphic design', 'graphic designer'], soc: '27-1024', label: 'Graphic Designer' },
    // ── Construction ──
    { keywords: ['construction', 'project manager', 'general contractor'], soc: '11-9021', label: 'Construction Manager' },
    // ── General Business fallback ──
    { keywords: ['business', 'business administration', 'management'], soc: '11-1021', label: 'General and Operations Manager' },
];

/**
 * Maps a career string to the best matching BLS SOC code.
 * Returns { soc, label } or null if no match.
 */
export function mapCareerToSOC(career: string) {
    const lower = career.toLowerCase();
    for (const entry of OCCUPATION_MAP) {
        if (entry.keywords.some(kw => lower.includes(kw.replace(/ /g, '').trim()) || lower.includes(kw.trim()))) {
            return { soc: entry.soc, label: entry.label };
        }
    }
    return null;
}
