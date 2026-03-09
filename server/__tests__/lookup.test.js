// ============================================================
//  Sprint 2 — lookup.test.js
//  TDD Tests for server/routes/lookup.js (Express API)
//  Uses Supertest to test endpoints without starting the server
// ============================================================

import { describe, test, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { handleLookup } from '../routes/lookup.js';

// Create a test-only Express app
function createTestApp() {
    const app = express();
    app.get('/api/lookup', handleLookup);
    return app;
}

// ============================================================
//  POSITIVE TESTS
// ============================================================

describe('Backend /api/lookup — Positive Tests', () => {
    test('GET /api/lookup returns 200 with valid BLS/HUD data', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: 'information technology', city: 'Jersey City, NJ' });

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('salary');
        expect(res.body).toHaveProperty('housing');
        expect(res.body).toHaveProperty('taxes');

        // Salary has correct structure
        expect(res.body.salary).toHaveProperty('median');
        expect(res.body.salary).toHaveProperty('lo');
        expect(res.body.salary).toHaveProperty('hi');
        expect(res.body.salary).toHaveProperty('source');
        expect(res.body.salary).toHaveProperty('label');
        expect(typeof res.body.salary.median).toBe('number');
        expect(res.body.salary.median).toBeGreaterThan(40000);

        // Housing has correct structure
        expect(typeof res.body.housing.rent1BR).toBe('number');
        expect(res.body.housing.rent1BR).toBeGreaterThan(1000);
        expect(res.body.housing).toHaveProperty('source');

        // Tax data for NJ
        expect(res.body.taxes).not.toBeNull();
        expect(res.body.taxes.stateName).toBe('New Jersey');
        expect(res.body.taxes.stateType).toBe('graduated');
        expect(res.body.taxes.topMarginalRate).toBeCloseTo(0.1075, 3);
    });

    test('Calculates roommate share accurately', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: 'nursing', city: 'Austin, TX' });

        expect(res.status).toBe(200);
        const { rent2BR, roommateShare } = res.body.housing;
        expect(roommateShare).toBe(Math.round(rent2BR / 2));
    });

    test('Returns correct tax type for no-income-tax states', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: 'software engineer', city: 'Austin, TX' });

        expect(res.body.taxes).not.toBeNull();
        expect(res.body.taxes.stateType).toBe('none');
        expect(res.body.taxes.topMarginalRate).toBe(0);
    });
});

// ============================================================
//  NEGATIVE TESTS
// ============================================================

describe('Backend /api/lookup — Negative Tests', () => {
    test('returns fallback data for unknown city', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: 'software engineer', city: 'Zephyrvale, XX' });

        expect(res.status).toBe(200); // should not 404 — uses national avg
        expect(res.body.salary.median).toBeGreaterThan(0);
        // Housing falls back to national average
        expect(res.body.housing.source).toMatch(/national/i);
        // Taxes are null for unknown state
        expect(res.body.taxes).toBeNull();
    });

    test('handles missing query parameters', async () => {
        const app = createTestApp();

        // No career param → 400
        const res = await request(app)
            .get('/api/lookup')
            .query({ city: 'Austin, TX' });

        expect(res.status).toBe(400);
        expect(res.body).toHaveProperty('error');
    });

    test('handles empty career string', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: '', city: 'Austin, TX' });

        expect(res.status).toBe(400);
    });

    test('returns valid response even with career that has no SOC mapping', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: 'professional juggling', city: 'Denver, CO' });

        expect(res.status).toBe(200);
        // Salary still returns a fallback value
        expect(res.body.salary.median).toBeGreaterThan(0);
        expect(res.body.salary.isEstimated).toBe(true);
    });

    test('handles city with no housing data gracefully', async () => {
        const app = createTestApp();
        const res = await request(app)
            .get('/api/lookup')
            .query({ career: 'IT', city: 'Boise, ID' });

        expect(res.status).toBe(200);
        // Falls back to national average housing data
        expect(res.body.housing.rent1BR).toBeGreaterThan(0);
        expect(res.body.housing.source).toMatch(/national/i);
    });
});
