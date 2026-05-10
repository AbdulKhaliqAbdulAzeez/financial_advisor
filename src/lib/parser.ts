// ============================================================
//  parser.ts — Smart NLP extraction utilities
//  Pure functions — no side effects, fully testable
// ============================================================

/** Confidence of a parsed result */
export type Confidence = 'high' | 'medium' | 'low';

/** Structured parse result with confidence metadata */
export interface ParseResult<T> {
    value: T;
    /** high = exact match, medium = inferred, low = guessed/fuzzy */
    confidence: Confidence;
    /** The raw input for display in confirmation echoes */
    raw: string;
    /** True if input contained fuzzy words like "about", "maybe", "~", "ish" */
    isFuzzy: boolean;
}

// ---- Fuzzy qualifier words ----
const FUZZY_WORDS = ['about', 'around', 'roughly', 'approximately', 'maybe', 'ish', 'or so', 'somewhere', 'near', 'close to', 'almost'];

/** Returns true if the input contains fuzzy/approximate language */
export function detectFuzzy(input: string): boolean {
    const lower = input.toLowerCase();
    if (lower.includes('~')) return true;
    return FUZZY_WORDS.some(w => lower.includes(w));
}

/** Returns true if the input is clearly a negation (no debt, nothing, etc.) */
export function isNegation(input: string): boolean {
    const lower = input.toLowerCase().trim();
    const negationPatterns = [
        /^no\b/, /^nope/, /^none\b/, /^not really/, /^nothing/, /^zero\b/, /^nada/,
        /no (debt|loans|savings|idea)/, /don'?t have/, /i have nothing/, /nothing yet/,
    ];
    return negationPatterns.some(p => p.test(lower));
}

// ---- Written-out number words ----
const WORD_TO_NUM: Record<string, number> = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
    eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13,
    fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
    nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90,
    hundred: 100, thousand: 1000, million: 1000000,
};

/**
 * Converts written numbers to digits where possible.
 * e.g. "twenty two" → "22", "thirty thousand" → "30000"
 */
export function wordToNumber(input: string): string {
    const text = input.toLowerCase();
    let result = 0;
    let current = 0;
    let found = false;

    const words = text.split(/[\s-]+/);
    for (const word of words) {
        const val = WORD_TO_NUM[word];
        if (val !== undefined) {
            found = true;
            if (val === 1000 || val === 1000000) {
                current = (current || 1) * val;
                result += current;
                current = 0;
            } else if (val === 100) {
                current = (current || 1) * val;
            } else {
                current += val;
            }
        }
    }
    result += current;

    if (!found) return input;

    // Replace the written number in the original string
    return found ? String(result) : input;
}

/**
 * Extracts all numeric values from a string.
 * Handles: "$85,000", "85k", "~70K", "around 90 thousand", written numbers
 */
export function extractNumbers(input: string): number[] {
    const text = wordToNumber(input.toLowerCase());

    // Find all number patterns with optional K/M suffix
    const matches = text.matchAll(/(\d[\d,]*\.?\d*)\s*(k|m|thousand|million)?/gi);
    const results: number[] = [];

    for (const match of matches) {
        let num = parseFloat(match[1].replace(/,/g, ''));
        const suffix = match[2]?.toLowerCase();
        if (suffix === 'k' || suffix === 'thousand') num *= 1000;
        if (suffix === 'm' || suffix === 'million') num *= 1000000;
        if (!isNaN(num)) results.push(num);
    }
    return results;
}

/**
 * Extracts a single dollar amount from input.
 * Returns ParseResult with confidence based on how clear the input was.
 */
export function extractDollar(input: string): ParseResult<number> | null {
    if (isNegation(input)) return { value: 0, confidence: 'high', raw: input, isFuzzy: false };

    const isFuzzy = detectFuzzy(input);
    const numbers = extractNumbers(input);

    if (numbers.length === 0) return null;

    // If input has a clear dollar sign or the number is already large → high confidence
    const hasDollarSign = /\$/.test(input);
    const value = numbers[0];
    const confidence: Confidence = hasDollarSign && !isFuzzy ? 'high' : isFuzzy ? 'low' : 'medium';

    return { value, confidence, raw: input, isFuzzy };
}

/**
 * Extracts age from free text.
 * Handles: "I'm 22", "22 years old", "twenty two", "22yrs"
 */
export function extractAge(input: string): ParseResult<number> | null {
    const text = wordToNumber(input.toLowerCase());
    const isFuzzy = detectFuzzy(input);

    // Match patterns like "22", "age 22", "I'm 22", "22 years", "22yo"
    const patterns = [
        /i'?m\s+(\d{1,2})/,
        /age\s+(\d{1,2})/,
        /(\d{1,2})\s*(?:years?\s*old|yo|yrs?)/,
        /^(\d{1,2})$/,
        /(\d{1,2})/,  // fallback: first 1-2 digit number
    ];

    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
            const value = parseInt(match[1]);
            if (value >= 15 && value <= 85) {
                const confidence: Confidence = pattern === patterns[patterns.length - 1]
                    ? (isFuzzy ? 'low' : 'medium')
                    : (isFuzzy ? 'medium' : 'high');
                return { value, confidence, raw: input, isFuzzy };
            }
        }
    }
    return null;
}

/**
 * Extracts both current age and retirement age from a single input.
 * Handles: "22, retire at 65", "I'm 23 and want to retire at 60", "22 and 65"
 */
export function extractAgeRange(input: string): { age: ParseResult<number>; retirementAge: ParseResult<number> } {
    const text = wordToNumber(input.toLowerCase());
    const isFuzzy = detectFuzzy(input);

    // Try explicit retirement patterns first
    const retirePatterns = [
        /retire\s+(?:at|by|around|when i(?:'m| am)\s+)?(\d{1,2})/,
        /retirement\s+(?:at\s+)?(\d{1,2})/,
        /(\d{1,2})\s*(?:ish)?\s*(?:to\s+)?retire/,
    ];

    let retirementAge: number | null = null;
    for (const p of retirePatterns) {
        const m = text.match(p);
        if (m) { retirementAge = parseInt(m[1]); break; }
    }

    // Extract all standalone numbers
    const allNums = extractNumbers(text);
    const ageNums = allNums.filter(n => n >= 15 && n <= 85);

    const currentAge = ageNums[0] ?? 22;
    const fallbackRetirement = retirementAge ?? (ageNums.length >= 2 ? ageNums[ageNums.length - 1] : 65);

    // Sanity: retirement must be after current age
    const safeRetirement = Math.max(currentAge + 5, Math.min(80, fallbackRetirement));
    const safeAge = Math.max(16, Math.min(75, currentAge));

    const hasExplicitRetire = retirementAge !== null;
    const confidence: Confidence = isFuzzy ? 'low' : hasExplicitRetire ? 'high' : ageNums.length >= 2 ? 'medium' : 'low';

    return {
        age: { value: safeAge, confidence, raw: input, isFuzzy },
        retirementAge: { value: safeRetirement, confidence, raw: input, isFuzzy },
    };
}

/**
 * Formats a ParseResult value for use in a confirmation echo message.
 * e.g. "Just to confirm — did you mean 22 years old, retiring at 65?"
 */
export function buildConfirmationEcho(label: string, value: string | number, unit = ''): string {
    return `Got it — just to confirm, did you mean **${value}${unit ? ' ' + unit : ''}** for ${label}?`;
}

/**
 * Formats a dollar amount for display
 */
export function formatDollar(n: number): string {
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `$${Math.round(n).toLocaleString()}`;
    return `$${n.toFixed(0)}`;
}

/**
 * Fuzzy-match free text to one of a set of known quick reply options.
 * Returns the best match or null if no match found.
 */
export function normalizeToOption<T extends string>(input: string, options: Array<{ value: T; keywords: string[] }>): T | null {
    const lower = input.toLowerCase();
    for (const opt of options) {
        if (opt.keywords.some(kw => lower.includes(kw))) return opt.value;
    }
    return null;
}
