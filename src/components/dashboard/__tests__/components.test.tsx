// ============================================================
//  Sprint 1 — Dashboard component extraction tests
//  Tests for the 15+ extracted components from Dashboard.tsx
// ============================================================

import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

// ---- KPI ----
import { KPI } from '../KPI';

describe('KPI', () => {
    test('renders label and value', () => {
        render(<KPI label="Take-Home/mo" value="$4,200" />);
        expect(screen.getByText('Take-Home/mo')).toBeTruthy();
        expect(screen.getByText('$4,200')).toBeTruthy();
    });

    test('applies green highlight color', () => {
        const { container } = render(<KPI label="Surplus" value="$500" highlight="green" />);
        const valueEl = container.querySelector('.kpi-value');
        expect(valueEl).toBeTruthy();
        expect(valueEl!.getAttribute('style')).toContain('color');
    });

    test('applies red highlight color', () => {
        const { container } = render(<KPI label="Surplus" value="-$200" highlight="red" />);
        const valueEl = container.querySelector('.kpi-value');
        expect(valueEl!.getAttribute('style')).toContain('rgb(255, 107, 107)');
    });
});

// ---- KPIStrip ----
import { KPIStrip } from '../KPIStrip';

describe('KPIStrip', () => {
    const baseProps = {
        savingsSummary: {
            takeHomeMonthly: 4200,
            monthlySurplus: 800,
            savingsRate: 0.19,
            budgetedMonthlyTotal: 3400,
        },
        cashFlow: {
            isNegative: false,
            savingsRate: 0.19,
            monthlySurplus: 800,
            takeHomeMonthly: 4200,
        },
        assumptions: {
            riskLabel: 'Moderate',
            salaryGrowthProfile: 'steady',
            salaryGrowthLabel: 'Steady',
            salaryGrowthDescription: '3% annual growth',
            sideIncomeMonthly: 0,
            partnerIncomeAnnual: 0,
            accountMixLabel: 'Roth IRA + 401(k)',
            debtStrategyLabel: 'Minimum payments',
            expenseInflationAnnual: 0.025,
            employerMatchRate: 0,
        },
        profile: {
            salary: 85000,
            sideIncome: 0,
            hasPartner: false,
            partnerIncome: 0,
        },
    };

    test('renders 4 base KPIs', () => {
        // @ts-expect-error — partial profile is fine for testing
        render(<KPIStrip {...baseProps} />);
        expect(screen.getByText('Take-Home/mo')).toBeTruthy();
        expect(screen.getByText('Monthly Surplus')).toBeTruthy();
        expect(screen.getByText('Savings Rate')).toBeTruthy();
        expect(screen.getByText('Risk Profile')).toBeTruthy();
    });

    test('shows warning when cashFlow.isNegative', () => {
        const negativeProps = {
            ...baseProps,
            cashFlow: { ...baseProps.cashFlow, isNegative: true },
        };
        // @ts-expect-error — partial profile
        render(<KPIStrip {...negativeProps} />);
        expect(screen.getByText(/expenses exceed your take-home pay/i)).toBeTruthy();
    });

    test('shows side income KPI when sideIncome > 0', () => {
        const withSide = {
            ...baseProps,
            profile: { ...baseProps.profile, sideIncome: 500 },
        };
        // @ts-expect-error — partial profile
        render(<KPIStrip {...withSide} />);
        expect(screen.getByText('Side Income')).toBeTruthy();
    });
});

// ---- ActionPlan ----
import { ActionPlan } from '../ActionPlan';

describe('ActionPlan', () => {
    const steps = [
        { title: 'Build emergency fund', detail: 'Save 3-6 months of expenses' },
        { title: 'Pay off high-interest debt', detail: 'Focus on credit cards first' },
        { title: 'Max out 401(k) match', detail: 'Free money from employer' },
    ];

    test('renders all action steps', () => {
        render(<ActionPlan actionPlan={steps} />);
        expect(screen.getByText('Build emergency fund')).toBeTruthy();
        expect(screen.getByText('Pay off high-interest debt')).toBeTruthy();
        expect(screen.getByText('Max out 401(k) match')).toBeTruthy();
    });

    test('toggles items when clicked', () => {
        render(<ActionPlan actionPlan={steps} />);
        const firstButton = screen.getByRole('button', { name: /action item 1/i });
        expect(firstButton.getAttribute('aria-pressed')).toBe('false');

        fireEvent.click(firstButton);
        expect(firstButton.getAttribute('aria-pressed')).toBe('true');
        expect(firstButton.className).toContain('action-step-done');

        fireEvent.click(firstButton);
        expect(firstButton.getAttribute('aria-pressed')).toBe('false');
    });

    test('shows celebration animation on check', () => {
        render(<ActionPlan actionPlan={steps} />);
        const firstButton = screen.getByRole('button', { name: /action item 1/i });
        fireEvent.click(firstButton);
        expect(firstButton.innerHTML).toContain('🎉');
    });
});

// ---- SectionWrapper ----
import { SectionWrapper } from '../SectionWrapper';

describe('SectionWrapper', () => {
    test('renders children', () => {
        render(
            <SectionWrapper>
                <p>Test content</p>
            </SectionWrapper>,
        );
        expect(screen.getByText('Test content')).toBeTruthy();
    });

    test('starts with data-visible=false by default, then sets true via IntersectionObserver', () => {
        const { container } = render(
            <SectionWrapper>
                <p>Content</p>
            </SectionWrapper>,
        );
        const wrapper = container.firstElementChild as HTMLElement;
        // IntersectionObserver mock immediately fires, so it should be 'true'
        expect(wrapper.getAttribute('data-visible')).toBe('true');
    });

    test('applies custom className', () => {
        const { container } = render(
            <SectionWrapper className="test-class">
                <p>Content</p>
            </SectionWrapper>,
        );
        const wrapper = container.firstElementChild as HTMLElement;
        expect(wrapper.className).toContain('section-enter');
        expect(wrapper.className).toContain('test-class');
    });
});

// ---- DashboardSkeleton ----
import { DashboardSkeleton } from '../DashboardSkeleton';

describe('DashboardSkeleton', () => {
    test('renders skeleton placeholders', () => {
        const { container } = render(<DashboardSkeleton />);
        const skeletons = container.querySelectorAll('.skeleton-pulse');
        expect(skeletons.length).toBeGreaterThan(5);
    });

    test('renders market badge skeletons', () => {
        const { container } = render(<DashboardSkeleton />);
        const badgeSkeletons = container.querySelectorAll('.market-badge-skeleton');
        expect(badgeSkeletons.length).toBe(6);
    });

    test('renders KPI skeleton cards', () => {
        const { container } = render(<DashboardSkeleton />);
        const kpiCards = container.querySelectorAll('.kpi-card');
        expect(kpiCards.length).toBe(4);
    });

    test('renders action step skeletons', () => {
        const { container } = render(<DashboardSkeleton />);
        const actionSteps = container.querySelectorAll('.action-step');
        expect(actionSteps.length).toBe(3);
    });

    test('renders chart skeleton', () => {
        const { container } = render(<DashboardSkeleton />);
        const chartSkeletons = container.querySelectorAll('.skeleton-chart');
        expect(chartSkeletons.length).toBeGreaterThan(0);
    });
});

// ---- MilestoneTimeline ----
import { MilestoneTimeline } from '../MilestoneTimeline';

describe('MilestoneTimeline', () => {
    const milestones = {
        timeline: [
            { month: 6, label: 'Emergency fund: 3 months', value: 5000 },
            { month: 24, label: 'Debt-free', value: 0 },
            { month: 48, label: 'First $100k invested', value: 100000 },
        ],
    };

    test('renders milestone cards', () => {
        render(<MilestoneTimeline milestones={milestones} profile={{} as never} />);
        expect(screen.getByText('Emergency fund: 3 months')).toBeTruthy();
        expect(screen.getByText('Debt-free')).toBeTruthy();
        expect(screen.getByText('First $100k invested')).toBeTruthy();
    });

    test('renders month labels', () => {
        render(<MilestoneTimeline milestones={milestones} profile={{} as never} />);
        expect(screen.getByText('6 months')).toBeTruthy();
        expect(screen.getByText('~2.0 years')).toBeTruthy();
    });

    test('renders kids life event milestone from enriched data', () => {
        const withKids = {
            timeline: [
                ...milestones.timeline,
                { month: 36, label: 'First child expenses', value: 17000, confidence: 'medium' as const, category: 'life-event' as const, icon: '👶' },
            ],
        };
        render(
            <MilestoneTimeline
                milestones={withKids}
                profile={{} as never}
            />,
        );
        expect(screen.getByText(/First child/i)).toBeTruthy();
    });

    test('renders empty state when no milestones', () => {
        render(
            <MilestoneTimeline
                milestones={{ timeline: [] }}
                profile={{} as never}
            />,
        );
        expect(screen.getByText(/Add salary and expense data/i)).toBeTruthy();
    });
});

// ---- AskAICTA ----
import { AskAICTA } from '../AskAICTA';

describe('AskAICTA', () => {
    test('renders CTA button and descriptive text', () => {
        const onAskAI = vi.fn();
        render(<AskAICTA onAskAI={onAskAI} />);
        expect(screen.getByText(/Have a What-If Question/i)).toBeTruthy();
        expect(screen.getByRole('button', { name: /Open your AI advisor chat/i })).toBeTruthy();
    });

    test('calls onAskAI when button is clicked', () => {
        const onAskAI = vi.fn();
        render(<AskAICTA onAskAI={onAskAI} />);
        fireEvent.click(screen.getByRole('button', { name: /Open your AI advisor chat/i }));
        expect(onAskAI).toHaveBeenCalledOnce();
    });
});

// ---- Shared utilities ----
import { formatDollar, yAxisDollar, getTickInterval, buildDebtCurve } from '../shared';
import { COLORS, PIE_COLORS } from '../shared/constants';

describe('shared/constants', () => {
    test('COLORS has required keys', () => {
        expect(COLORS.teal).toBeTruthy();
        expect(COLORS.purple).toBeTruthy();
        expect(COLORS.pink).toBeTruthy();
        expect(COLORS.muted).toBeTruthy();
    });

    test('PIE_COLORS is a non-empty array', () => {
        expect(Array.isArray(PIE_COLORS)).toBe(true);
        expect(PIE_COLORS.length).toBeGreaterThan(3);
    });
});

describe('shared/chartUtils', () => {
    test('yAxisDollar formats large numbers', () => {
        expect(yAxisDollar(1500000)).toBe('$1.5M');
        expect(yAxisDollar(250000)).toBe('$250K');
        expect(yAxisDollar(800)).toBe('$800');
    });

    test('getTickInterval returns reasonable intervals', () => {
        expect(getTickInterval(50, 10)).toBeGreaterThanOrEqual(1);
        expect(getTickInterval(5, 10)).toBe(0);
    });

    test('buildDebtCurve returns array with correct shape', () => {
        const curve = buildDebtCurve(10000, 0.055, 300, 36);
        expect(curve.length).toBeGreaterThan(1);
        expect(curve[0]).toHaveProperty('month');
        expect(curve[0]).toHaveProperty('Remaining');
        expect(curve[0]).toHaveProperty('Principal');
        expect(curve[0]).toHaveProperty('Interest');
        expect(curve[0].month).toBe(0);
        expect(curve[0].Remaining).toBe(10000);
    });

    test('buildDebtCurve ends with near-zero remaining', () => {
        const curve = buildDebtCurve(10000, 0.055, 300, 36);
        const last = curve[curve.length - 1];
        expect(last.Remaining).toBeLessThan(100);
    });

    test('formatDollar formats numbers as currency', () => {
        expect(formatDollar(1234)).toBe('$1,234');
        expect(formatDollar(0)).toBe('$0');
    });
});

// ---- ChartDialog ----
import { ChartDialog } from '../shared/ChartDialog';

describe('ChartDialog', () => {
    test('renders title and description', () => {
        render(
            <ChartDialog title="Net Worth" description="Test description" onClose={vi.fn()}>
                <div>Chart content</div>
            </ChartDialog>,
        );
        expect(screen.getByText('Net Worth')).toBeTruthy();
        expect(screen.getByText('Test description')).toBeTruthy();
        expect(screen.getByText('Chart content')).toBeTruthy();
    });

    test('calls onClose when close button is clicked', () => {
        const onClose = vi.fn();
        render(
            <ChartDialog title="Test" description="Desc" onClose={onClose}>
                <div>Content</div>
            </ChartDialog>,
        );
        fireEvent.click(screen.getByRole('button', { name: /Close full screen view/i }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    test('renders footer when provided', () => {
        render(
            <ChartDialog title="Test" description="Desc" onClose={vi.fn()} footer={<p>Footer note</p>}>
                <div>Content</div>
            </ChartDialog>,
        );
        expect(screen.getByText('Footer note')).toBeTruthy();
    });
});

// ---- DollarTooltip ----
import { DollarTooltip } from '../shared/DollarTooltip';

describe('DollarTooltip', () => {
    test('renders nothing when not active', () => {
        const { container } = render(
            <DollarTooltip active={false} payload={[]} label="Year 5" />,
        );
        expect(container.firstChild).toBeNull();
    });

    test('renders tooltip content when active', () => {
        const payload = [
            { name: 'Expected', value: 250000, color: '#7c6aff' },
        ];
        const { container } = render(
            <DollarTooltip active={true} payload={payload} label="Age 30" />,
        );
        expect(container.textContent).toContain('Age 30');
        expect(container.textContent).toContain('Expected');
    });
});
