'use client';
// ============================================================
//  WealthPlanView — assembles the Wealth Plan domain view
//  inside the Shell's 12-column bento grid.
//
//  Row 1: NetWorthBandChart (span 12)
//  Row 2: FIREGauge (span 12)
//  Row 3: HorizontalTimeline (span 12)
//
//  All data is live — sourced from projection engine.
// ============================================================

import { useMemo } from 'react';
import type { V2ViewProps } from '../DashboardV2Root';
import { NetWorthBandChart, type BandDataPoint } from '../NetWorthBandChart';
import { FIREGauge } from '../FIREGauge';
import { HorizontalTimeline, type Milestone } from '../HorizontalTimeline';

/* ── Milestone colours ─────────────────────────────────────── */
const M_COLORS: Record<string, string> = {
    emergency: '#00DDB3',   // teal
    debt:      '#8B7AFF',   // purple
    '100k':    '#5B9BFF',   // blue
    fire:      '#FF6B8A',   // rose
    default:   '#FFBE5C',   // amber
};

/* ── Component ─────────────────────────────────────────────── */

export function WealthPlanView({ profile, model }: V2ViewProps) {
    const { scenarioProjection, fire, milestones: ms } = model;
    const startAge = profile.age ?? 22;
    const currentYear = new Date().getFullYear();

    /* ── Band chart data: sample every 12 months from scenarioProjection ── */
    const bandData: BandDataPoint[] = useMemo(() => {
        if (scenarioProjection.length === 0) return [];
        return scenarioProjection
            .filter((_, i) => i % 12 === 0)
            .map((pt) => {
                const yearOffset = Math.floor(pt.month / 12);
                return {
                    year: String(currentYear + yearOffset),
                    p10: Math.round(pt.p10),
                    p50: Math.round(pt.p50),
                    p90: Math.round(pt.p90),
                };
            })
            .filter((_, i, arr) => {
                // Thin out for readability: keep every Nth for large horizons
                if (arr.length <= 15) return true;
                const step = Math.ceil(arr.length / 12);
                return i === 0 || i === arr.length - 1 || i % step === 0;
            });
    }, [scenarioProjection, currentYear]);

    /* ── FIRE gauge values ── */
    const fireProgress = fire.progressPct;
    const fireCurrent = profile.savings ?? 0;
    const fireTarget = fire.fireNumber;
    const fireTargetYear = useMemo(() => {
        if (fire.yearsToFIRE < Infinity) return currentYear + Math.round(fire.yearsToFIRE);
        return undefined;
    }, [fire.yearsToFIRE, currentYear]);

    /* ── Timeline milestones ── */
    const timelineMilestones: Milestone[] = useMemo(() => {
        const items: Milestone[] = [];

        if (ms.emergencyFundMonth >= 0 && ms.emergencyFundMonth < 1200) {
            items.push({
                label: 'Emergency Fund',
                date: String(currentYear + Math.floor(ms.emergencyFundMonth / 12)),
                value: model.emergencyGoal,
                achieved: ms.emergencyFundMonth === 0,
                color: M_COLORS.emergency,
            });
        }

        if (ms.debtFreeMonth > 0 && ms.debtFreeMonth < 1200) {
            items.push({
                label: 'Debt Free',
                date: String(currentYear + Math.floor(ms.debtFreeMonth / 12)),
                value: 0,
                achieved: false,
                color: M_COLORS.debt,
            });
        }

        if (ms.hundredKMonth > 0 && ms.hundredKMonth < 1200) {
            items.push({
                label: '$100K Net Worth',
                date: String(currentYear + Math.floor(ms.hundredKMonth / 12)),
                value: 100_000,
                achieved: false,
                color: M_COLORS['100k'],
            });
        }

        // Add life-event milestones from the timeline array
        for (const entry of ms.timeline) {
            if (entry.category === 'life-event' || entry.category === 'goal') {
                items.push({
                    label: entry.label,
                    date: String(currentYear + Math.floor(entry.month / 12)),
                    value: entry.value,
                    achieved: false,
                    color: M_COLORS.default,
                });
            }
        }

        if (fireTarget > 0 && fire.yearsToFIRE < Infinity) {
            items.push({
                label: 'FIRE Target',
                date: String(currentYear + fire.yearsToFIRE),
                value: fireTarget,
                achieved: false,
                color: M_COLORS.fire,
            });
        }

        return items;
    }, [ms, fireTarget, fire.yearsToFIRE, currentYear, model.emergencyGoal]);

    /* ── Empty state if no projection data ── */
    if (bandData.length === 0) {
        return (
            <div className="v2-wealth-plan">
                <div style={{ gridColumn: 'span 12', textAlign: 'center', padding: '4rem 1rem' }}>
                    <p style={{ color: 'var(--v2-text-secondary)', fontSize: '0.95rem' }}>
                        Wealth projections are being calculated…
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="v2-wealth-plan">
            {/* Row 1 — Net Worth band chart (8 cols) + FIRE Gauge (4 cols) */}
            <NetWorthBandChart
                data={bandData}
                title="Projected Net Worth (P10 / P50 / P90)"
                description="Three market scenarios based on investment returns. P90 = strong market (optimistic). P50 = average market (expected). P10 = poor market sequence (conservative). Hover any year to see the range."
                height={340}
                className="v2-wealth-plan__band"
            />
            <FIREGauge
                progress={fireProgress}
                currentValue={fireCurrent}
                targetValue={fireTarget}
                targetYear={fireTargetYear}
                title="FIRE Progress"
                description={`FIRE = Financial Independence, Retire Early. Your target is 25× annual expenses (4% safe withdrawal rule). At 100%, your portfolio sustains your lifestyle without working.`}
                className="v2-wealth-plan__fire"
            />

            {/* Row 3 — Milestone timeline (full width) */}
            {timelineMilestones.length > 0 && (
                <HorizontalTimeline
                    milestones={timelineMilestones}
                    title="Milestone Timeline"
                    description="Key financial checkpoints projected from your savings rate, income growth, and life goals. Dates shift automatically as your profile changes."
                    className="v2-wealth-plan__timeline"
                />
            )}
        </div>
    );
}

WealthPlanView.displayName = 'WealthPlanView';
