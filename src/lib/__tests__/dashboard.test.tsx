// ============================================================
//  Sprint 4 — dashboard.test.tsx
//  Tests for Dashboard UI component + live data states
// ============================================================

import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import type { UserProfile } from '../types';
import { DEFAULT_PROFILE } from '../types';
import { Dashboard } from '../../components/Dashboard';
import type { ToolFetchResult } from '../dataService';

vi.mock('next/navigation', () => ({
    useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
    usePathname: () => '/dashboard',
    useSearchParams: () => new URLSearchParams(),
}));

const mockClearProfile = vi.fn();
const mockLogout = vi.fn();

vi.mock('../../contexts/ProfileContext', () => ({
    useProfile: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
    useAuth: () => ({
        user: { id: 'test', email: 'test@test.com', name: 'Test', createdAt: '' },
        isAuthenticated: true,
        login: vi.fn(),
        register: vi.fn(),
        logout: mockLogout,
    }),
}));

const { fetchToolWithStatus } = vi.hoisted(() => ({
    fetchToolWithStatus: vi.fn(),
}));

vi.mock('../dataService', () => ({
    fetchToolWithStatus,
}));

function okResult<T>(data: T): ToolFetchResult<T> {
    return {
        ok: true,
        data,
        status: 'success',
        fromCache: false,
    };
}

function failResult<T>(
    status: ToolFetchResult<T>['status'] = 'network-error',
    errorMessage = 'backend unavailable',
    statusCode?: number,
): ToolFetchResult<T> {
    return {
        ok: false,
        data: null,
        status,
        errorMessage,
        statusCode,
        fromCache: false,
    };
}

function mockLiveData(options?: {
    market?: ToolFetchResult<Record<string, unknown>>;
    job?: ToolFetchResult<Record<string, unknown>>;
}) {
    const market = options?.market ?? okResult<Record<string, unknown>>({
        source: 'Yahoo Finance (live)',
        asOf: '2026-03-09',
        marketIndicators: {
            sp500: { level: 5842, ytdReturn: '+6.1%' },
            tenYearYield: '4.32%',
            fedFundsRate: '4.25-4.50%',
            inflation: '2.5% (CPI YoY)',
            hysaAvgAPY: '4.3%',
            vix: 16.2,
        },
    });
    const job = options?.job ?? okResult<Record<string, unknown>>({
        source: 'BLS Occupational Employment Statistics 2024',
        salaryRange: {
            p25: 78000,
            median: 99000,
            p75: 122000,
            p90: 148000,
        },
    });

    fetchToolWithStatus.mockImplementation(async (toolName: string) => {
        if (toolName === 'get_market_data') return market;
        if (toolName === 'get_job_market_data') return job;
        return failResult('tool-error', `Unexpected tool: ${toolName}`);
    });
}

function fullProfile(): UserProfile {
    return {
        ...DEFAULT_PROFILE,
        age: 22,
        retirementAge: 65,
        career: 'Software Engineering',
        salary: 85000,
        currentCity: 'Austin, TX',
        futureCity: 'Austin, TX',
        moveIntent: false,
        wentToCollege: true,
        pursuingGradSchool: false,
        gradLevel: 'none',
        salaryConfirmed: true,
        salaryGrowthRate: 'steady',
        housing: 'roommates',
        transport: 'transit',
        food: 'mix',
        debtAmount: 25000,
        debtBreakdown: 'student',
        debtPaymentPhase: 'minimum',
        savings: 5000,
        riskProfile: 'moderate',
        hobbies: 'tech_gaming',
        conveniences: 'basic_subs',
        emergencyReady: 'card',
        derivedRent: 1200,
        derivedTransportCost: 80,
        derivedGroceryCost: 470,
        derivedHobbyBudget: 125,
        derivedConvenienceCost: 65,
        derivedMonthlyExpenses: 1940,
        colMultiplier: 1.10,
    } as UserProfile;
}

beforeEach(() => {
    vi.clearAllMocks();
    mockLiveData();
});

import { useProfile } from '../../contexts/ProfileContext';

function renderDashboard(profile = fullProfile()) {
    (useProfile as ReturnType<typeof vi.fn>).mockReturnValue({
        profile,
        isDone: true,
        setProfile: vi.fn(),
        clearProfile: mockClearProfile,
    });
    return render(
        <Dashboard />,
    );
}

describe('Dashboard — projection and overview UI', () => {
    test('renders the updated dashboard sections', async () => {
        renderDashboard();

        await waitFor(() => {
            expect(screen.getByText(/Live data connected/i)).toBeTruthy();
        });

        expect(screen.getByText(/Your Financial Overview/i)).toBeTruthy();
        expect(screen.getByText(/Net Worth to Retirement/i)).toBeTruthy();
        expect(screen.getByText(/Monthly Budget Breakdown/i)).toBeTruthy();
        expect(screen.getByText(/Milestone Timeline/i)).toBeTruthy();
        expect(screen.getAllByText(/Software Engineering/i).length).toBeGreaterThan(0);
        expect(screen.getByText(/BLS OES 2024 salary data/i)).toBeTruthy();
    });

    test('renders the personalised action plan', async () => {
        renderDashboard();

        await waitFor(() => {
            expect(screen.getByText(/Your Personalised Action Plan/i)).toBeTruthy();
        });

        expect(screen.getAllByText(/emergency fund/i).length).toBeGreaterThan(0);
    });
});

describe('Dashboard — live API states', () => {
    test('shows a loading state before tool requests resolve', () => {
        fetchToolWithStatus.mockImplementation(() => new Promise(() => undefined));

        renderDashboard();

        expect(screen.getByText(/Loading live data/i)).toBeTruthy();
        expect(screen.getByText(/Pulling market metrics and salary benchmarks/i)).toBeTruthy();
    });

    test('shows partial live data when one tool falls back', async () => {
        mockLiveData({
            job: failResult('network-error', 'backend unavailable'),
        });

        renderDashboard();

        await waitFor(() => {
            expect(screen.getByText(/Partial live data/i)).toBeTruthy();
        });

        expect(screen.getAllByText(/Fallback estimate/i).length).toBeGreaterThan(0);
        expect(screen.getByText(/some cards are live, but fallback estimates are being shown/i)).toBeTruthy();
    });

    test('shows explicit API unavailable fallback mode when both tools fail', async () => {
        mockLiveData({
            market: failResult('network-error', 'backend unavailable'),
            job: failResult('config-error', 'missing NEXT_PUBLIC_API_BASE'),
        });

        renderDashboard();

        await waitFor(() => {
            expect(screen.getByText(/API unavailable/i)).toBeTruthy();
        });

        expect(screen.getByText(/Fallback reference data is being shown where possible/i)).toBeTruthy();
        expect(screen.getByText(/Showing reference data as of/i)).toBeTruthy();
        expect(screen.getByText(/Fallback estimate/i)).toBeTruthy();
    });
});

describe('Dashboard — resilience', () => {
    test('renders fallback UI if profile has missing fields', async () => {
        const partial = { ...DEFAULT_PROFILE, salary: 50000, derivedMonthlyExpenses: 2000 } as UserProfile;

        renderDashboard(partial);

        await waitFor(() => {
            expect(screen.getByText(/Your Financial Overview/i)).toBeTruthy();
        });

        expect(document.body.innerHTML.length).toBeGreaterThan(0);
    });

    test('handles zero salary gracefully', async () => {
        const zeroSalary = {
            ...DEFAULT_PROFILE,
            career: 'Software Engineering',
            salary: 0,
            derivedMonthlyExpenses: 0,
        } as UserProfile;

        renderDashboard(zeroSalary);

        await waitFor(() => {
            expect(screen.getByText(/Your Financial Overview/i)).toBeTruthy();
        });

        expect(document.body.innerHTML).not.toContain('NaN');
        expect(document.body.innerHTML).not.toContain('Infinity');
    });
});
