// ============================================================
//  Sprint 1 — parser.test.ts
//  TDD Tests for src/lib/parser.ts (NLP extraction)
//  3 Positive + 3 Negative tests per letter.md directive
// ============================================================

import { describe, test, expect } from 'vitest';
import {
    extractNumbers,
    extractDollar,
    extractAge,
    extractAgeRange,
    wordToNumber,
    detectFuzzy,
    isNegation,
    formatDollar,
} from '../parser';

// ============================================================
//  POSITIVE TESTS (Happy Path / Expected Behavior)
// ============================================================

describe('Parser — Positive Tests', () => {
    test('extracts raw number from fuzzy string', () => {
        // "around 65k" should produce 65000
        const result = extractDollar('around 65k');
        expect(result).not.toBeNull();
        expect(result!.value).toBe(65000);
        expect(result!.isFuzzy).toBe(true);
        expect(result!.confidence).toBe('low'); // fuzzy → low confidence
    });

    test('extracts written words to numbers', () => {
        // "twenty two" should produce "22"
        const result = wordToNumber('twenty two');
        expect(result).toBe('22');

        // "thirty thousand" → "30000"
        expect(wordToNumber('thirty thousand')).toBe('30000');

        // "seventy five" → "75"
        expect(wordToNumber('seventy five')).toBe('75');
    });

    test('extracts age range from natural language', () => {
        // "22, retire at 65"
        const r1 = extractAgeRange('22, retire at 65');
        expect(r1.age.value).toBe(22);
        expect(r1.retirementAge.value).toBe(65);

        // "I'm 23 and want to retire around 60"
        const r2 = extractAgeRange("I'm 23 and want to retire around 60");
        expect(r2.age.value).toBe(23);
        expect(r2.retirementAge.value).toBe(60);
        expect(r2.retirementAge.isFuzzy).toBe(true); // "around" is a fuzzy qualifier
    });

    test('extracts dollar amounts with various formats', () => {
        // "$85,000"
        const r1 = extractDollar('$85,000');
        expect(r1).not.toBeNull();
        expect(r1!.value).toBe(85000);
        expect(r1!.confidence).toBe('high'); // has $ sign, not fuzzy

        // "72k"
        const r2 = extractDollar('72k');
        expect(r2).not.toBeNull();
        expect(r2!.value).toBe(72000);

        // "maybe $70k?"
        const r3 = extractDollar('maybe $70k?');
        expect(r3).not.toBeNull();
        expect(r3!.value).toBe(70000);
        expect(r3!.isFuzzy).toBe(true);
    });

    test('formatDollar produces readable output', () => {
        expect(formatDollar(85000)).toBe('$85,000');
        expect(formatDollar(1500000)).toBe('$1.5M');
        expect(formatDollar(500)).toBe('$500');
    });

    test('detects fuzzy language correctly', () => {
        expect(detectFuzzy('around 60')).toBe(true);
        expect(detectFuzzy('maybe $70k')).toBe(true);
        expect(detectFuzzy('approximately 90')).toBe(true);
        expect(detectFuzzy('~65000')).toBe(true);
        expect(detectFuzzy('65000')).toBe(false);
    });

    test('detects negation correctly', () => {
        expect(isNegation('No debt')).toBe(true);
        expect(isNegation('nothing yet')).toBe(true);
        expect(isNegation('nope')).toBe(true);
        expect(isNegation("I don't have any")).toBe(true);
        expect(isNegation('$25,000 in loans')).toBe(false);
    });
});

// ============================================================
//  NEGATIVE TESTS (Edge Cases & Errors)
// ============================================================

describe('Parser — Negative Tests', () => {
    test('handles completely invalid input gracefully', () => {
        // "I don't know" should return null (no number to extract)
        const result = extractDollar("I don't know");
        // isNegation catches "don't have" but "I don't know" is borderline
        // extractDollar should return null since there's no number
        expect(result).toBeNull();

        // extractAge with nonsense should return null
        const ageResult = extractAge('banana smoothie');
        expect(ageResult).toBeNull();
    });

    test('ignores malicious/extreme numbers', () => {
        // The parser extracts what's there, but downstream steps should clamp
        const result = extractNumbers('999999999999');
        expect(result.length).toBeGreaterThan(0);
        expect(result[0]).toBe(999999999999);

        // For age extraction, extreme numbers should be filtered (not in 15-85 range)
        const ageResult = extractAge('999');
        expect(ageResult).toBeNull(); // 999 is outside valid age range (15-85)
    });

    test('handles negative inputs for salary', () => {
        // "-50000" — the parser's extractDollar strips non-numeric chars first
        const result = extractDollar('-50000');
        expect(result).not.toBeNull();
        // The regex strips the minus sign, extracting 50000
        // Downstream steps should validate positive values
        expect(result!.value).toBe(50000);
    });

    test('handles empty string input', () => {
        expect(extractDollar('')).toBeNull();
        expect(extractAge('')).toBeNull();
        expect(extractNumbers('')).toEqual([]);
    });

    test('handles strings with no extractable numbers', () => {
        expect(extractNumbers('hello world')).toEqual([]);
        expect(extractDollar('no money at all')).toEqual({ value: 0, confidence: 'high', raw: 'no money at all', isFuzzy: false });
    });

    test('handles mixed number formats correctly', () => {
        // "$25,000 in student loans and $5K credit card" — should extract both
        const results = extractNumbers('$25,000 in student loans and $5K credit card');
        expect(results).toContain(25000);
        expect(results).toContain(5000);
    });
});
