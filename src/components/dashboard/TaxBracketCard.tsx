'use client';
// ============================================================
//  TaxBracketCard — 2025 federal tax bracket visualizer
// ============================================================

import { useMemo } from 'react';
import type { UserProfile } from '../../lib/types';
import { formatDollar } from './shared';
import { KPI } from './KPI';

export interface TaxBracketCardProps {
    profile: UserProfile;
    salary: number;
}

const SINGLE_BRACKETS = [
    { rate: 0.10, min: 0, max: 11925, label: '10%' },
    { rate: 0.12, min: 11925, max: 48475, label: '12%' },
    { rate: 0.22, min: 48475, max: 103350, label: '22%' },
    { rate: 0.24, min: 103350, max: 197300, label: '24%' },
    { rate: 0.32, min: 197300, max: 250525, label: '32%' },
    { rate: 0.35, min: 250525, max: 626350, label: '35%' },
    { rate: 0.37, min: 626350, max: Infinity, label: '37%' },
];

const STANDARD_DEDUCTION = 15000;
const BRACKET_COLORS = ['#4ade80', '#a3e635', '#facc15', '#fb923c', '#f87171', '#e879f9', '#818cf8'];

export function TaxBracketCard({ profile, salary }: TaxBracketCardProps) {
    const taxableIncome = Math.max(0, salary - STANDARD_DEDUCTION);
    const noTax = taxableIncome === 0;

    const segments = useMemo(() => {
        const segs: Array<{ rate: number; label: string; dollars: number; color: string }> = [];
        let remaining = taxableIncome;
        for (let i = 0; i < SINGLE_BRACKETS.length && remaining > 0; i++) {
            const b = SINGLE_BRACKETS[i];
            const width = b.max === Infinity ? remaining : Math.min(remaining, b.max - b.min);
            if (width <= 0) continue;
            segs.push({ rate: b.rate, label: b.label, dollars: width, color: BRACKET_COLORS[i] });
            remaining -= width;
        }
        return segs;
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [taxableIncome]);

    const marginalBracket = SINGLE_BRACKETS.find(b => taxableIncome > b.min && taxableIncome <= b.max)
        ?? SINGLE_BRACKETS[SINGLE_BRACKETS.length - 1];
    const totalTax = segments.reduce((sum, s) => sum + s.dollars * s.rate, 0);
    const effectiveRate = taxableIncome > 0 ? (totalTax / taxableIncome) * 100 : 0;
    const totalWidth = taxableIncome;

    const prevBracket = SINGLE_BRACKETS[SINGLE_BRACKETS.indexOf(marginalBracket) - 1];
    const dropAmount = prevBracket ? Math.ceil(taxableIncome - prevBracket.max) : 0;

    return (
        <section className="dash-section">
            <h2 className="dash-title">🧾 2025 Federal Tax Bracket Breakdown</h2>

            {noTax ? (
                <>
                    <div className="alert-box" style={{ borderColor: 'rgba(0,245,196,0.3)', background: 'rgba(0,245,196,0.08)' }}>
                        🎉 No federal income tax owed! Your {formatDollar(salary)}/yr salary is fully within the ${STANDARD_DEDUCTION.toLocaleString()} standard deduction.
                    </div>
                    <p className="dash-source">2025 IRS Rev. Proc. 2024-61. Single filer standard deduction: ${STANDARD_DEDUCTION.toLocaleString()}.</p>
                </>
            ) : (
                <>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: 13 }}>
                        Your salary of <strong style={{ color: '#00f5c4' }}>{formatDollar(salary)}/yr</strong> minus the ${STANDARD_DEDUCTION.toLocaleString()} standard deduction
                        = <strong style={{ color: '#fff' }}>{formatDollar(taxableIncome)}</strong> taxable income.
                    </p>

                    <div className="tax-bracket-bar">
                        {segments.map((s, i) => (
                            <div
                                key={i}
                                className="bracket-segment"
                                style={{
                                    width: `${(s.dollars / totalWidth) * 100}%`,
                                    background: s.color,
                                }}
                                title={`${s.label}: ${formatDollar(s.dollars)} taxed at ${s.label}`}
                            >
                                {(s.dollars / totalWidth) > 0.08 && (
                                    <span className="bracket-segment-label">{s.label}</span>
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="bracket-legend">
                        {segments.map((s, i) => (
                            <div key={i} className="bracket-legend-item">
                                <span className="bracket-legend-dot" style={{ background: s.color }} />
                                <span>{s.label} bracket: {formatDollar(Math.round(s.dollars * s.rate))} tax on {formatDollar(s.dollars)}</span>
                            </div>
                        ))}
                    </div>

                    <div className="kpi-row" style={{ marginTop: 14 }}>
                        <KPI label="Marginal Rate" value={marginalBracket.label} highlight="red" />
                        <KPI label="Effective Rate" value={`${effectiveRate.toFixed(1)}%`} />
                        <KPI label="Est. Federal Tax" value={formatDollar(Math.round(totalTax))} highlight="red" />
                    </div>

                    {dropAmount > 0 && dropAmount < 23500 && profile && (
                        <div className="alert-box" style={{ marginTop: 14, borderColor: 'rgba(124,106,255,0.4)', background: 'rgba(124,106,255,0.08)' }}>
                            💡 <strong>401(k) Tip:</strong> Contributing {formatDollar(dropAmount)} more per year to your pre-tax 401(k) would drop you into the {prevBracket.label} bracket, saving {formatDollar(Math.round(dropAmount * marginalBracket.rate))} in federal taxes.
                        </div>
                    )}

                    <p className="dash-source">
                        2025 IRS Rev. Proc. 2024-61. Single filer brackets. Does not include state income tax, FICA, or AMT.{' '}
                        {profile?.healthInsurance === 'marketplace' && 'Marketplace ACA premiums may reduce your AGI if self-employed.'}
                    </p>
                </>
            )}
        </section>
    );
}

TaxBracketCard.displayName = 'TaxBracketCard';
