'use client';
// ============================================================
//  TaxBracketCard — federal bracket visualization.
//
//  Each bar represents the dollar amount of the user's income
//  that falls within that bracket — normalized against the
//  largest single-bracket amount so relative widths are honest.
//
//  Three visual states per row:
//    completed  — bracket fully consumed by user's income (0.7 opacity)
//    active     — bracket the user is currently in (full opacity, bold border)
//    future     — bracket not yet reached (0.25 opacity, no fill)
// ============================================================

import { useMemo } from 'react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import { V2, fmtDollarCompact, fmtPercent } from './charts/chart-theme';

export interface TaxBracket {
    rate: number;
    min: number;
    max: number;
}

export interface TaxBracketCardProps {
    income: number;
    filingStatus: string;
    brackets: TaxBracket[];
    effectiveRate: number;
    title?: string;
    className?: string;
    'data-testid'?: string;
}

function bracketColor(rate: number): string {
    if (rate <= 12) return V2.teal;
    if (rate <= 22) return V2.blue;
    if (rate <= 32) return V2.amber;
    return V2.rose;
}

/** Dollar amount of taxable income that falls inside this bracket */
function incomeInBracket(b: TaxBracket, income: number): number {
    if (income <= b.min) return 0;
    const cap = b.max === Infinity ? income : Math.min(income, b.max);
    return Math.max(0, cap - b.min);
}

export function TaxBracketCard({
    income,
    filingStatus,
    brackets,
    effectiveRate,
    title = 'Federal Tax Bracket',
    className = '',
    'data-testid': testId,
}: TaxBracketCardProps) {
    const currentBracket = brackets.find(
        (b) => income >= b.min && income < b.max,
    ) ?? brackets[brackets.length - 1];

    /* Per-bracket income amounts, normalized to [0, 100] */
    const { amounts, maxAmount } = useMemo(() => {
        const a = brackets.map((b) => incomeInBracket(b, income));
        return { amounts: a, maxAmount: Math.max(...a, 1) };
    }, [brackets, income]);

    return (
        <GlassCard className={`v2-tax-bracket ${className}`} data-testid={testId}>
            <span className="v2-tax-bracket__title">{title}</span>

            {/* Headline */}
            <div className="v2-tax-bracket__hero">
                <span
                    className="v2-tax-bracket__rate"
                    style={{ color: bracketColor(currentBracket.rate) }}
                >
                    {fmtPercent(currentBracket.rate)}
                </span>
                <span className="v2-tax-bracket__label">
                    Marginal Rate &middot; {filingStatus}
                </span>
            </div>

            {/* Bracket rows */}
            <div className="v2-tax-bracket__bars" role="list">
                {brackets.map((b, i) => {
                    const isActive  = b.rate === currentBracket.rate;
                    const isFuture  = income < b.min;
                    const color     = bracketColor(b.rate);
                    const fillPct   = (amounts[i] / maxAmount) * 100;

                    return (
                        <div
                            key={b.rate}
                            className={[
                                'v2-tax-bracket__row',
                                isActive  ? 'v2-tax-bracket__row--active'  : '',
                                isFuture  ? 'v2-tax-bracket__row--future'  : '',
                            ].join(' ')}
                            role="listitem"
                            aria-label={`${b.rate}% bracket ${fmtDollarCompact(b.min)}${b.max < Infinity ? ` to ${fmtDollarCompact(b.max)}` : '+'}`}
                        >
                            <span className="v2-tax-bracket__row-rate" style={{ color }}>
                                {b.rate}%
                            </span>

                            <div className="v2-tax-bracket__row-track">
                                {/* Active bracket: show the partial remaining track */}
                                {isActive && (
                                    <div
                                        className="v2-tax-bracket__row-remaining"
                                        style={{ background: color, opacity: 0.12 }}
                                    />
                                )}
                                <motion.div
                                    className="v2-tax-bracket__row-fill"
                                    style={{ background: color }}
                                    initial={{ width: 0 }}
                                    animate={{ width: isFuture ? 0 : `${fillPct}%` }}
                                    transition={{
                                        duration: 0.8,
                                        ease: [0.16, 1, 0.3, 1],
                                        delay: 0.06 * i,
                                    }}
                                />
                            </div>

                            <span className="v2-tax-bracket__row-range">
                                {fmtDollarCompact(b.min)}
                                {b.max < Infinity ? ` – ${fmtDollarCompact(b.max)}` : '+'}
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* Effective rate footer */}
            <div className="v2-tax-bracket__footer">
                <span className="v2-tax-bracket__eff-label">Effective Rate</span>
                <span className="v2-tax-bracket__eff-value">{fmtPercent(effectiveRate)}</span>
            </div>
        </GlassCard>
    );
}

TaxBracketCard.displayName = 'TaxBracketCard';
