'use client';
// ============================================================
//  PortfolioAllocation — recommended portfolio split cards
// ============================================================

import { useMemo } from 'react';
import type { UserProfile } from '../../lib/types';
import { calcPortfolioAllocation } from '../../lib/portfolioAllocation';
import { formatDollar } from './shared';

export interface PortfolioSectionProps {
    profile: UserProfile;
    surplus: number;
}

export function PortfolioSection({ profile, surplus }: PortfolioSectionProps) {
    const allocation = useMemo(() => calcPortfolioAllocation(profile, surplus), [profile, surplus]);

    return (
        <section className="dash-section">
            <h2 className="dash-title">📊 Recommended Portfolio Allocation</h2>
            <p className="portfolio-ai-tag">
                ✶ AI-generated based on your {profile.riskProfile ?? 'moderate'} risk tolerance
            </p>
            <p className="portfolio-intro">
                How to split your <strong className="text-highlight">{formatDollar(Math.max(0, surplus))}/mo</strong> surplus across accounts:
            </p>
            <div className="portfolio-cards">
                {allocation.map((slice, i) => (
                    <div key={i} className="portfolio-card">
                        <div className="portfolio-card-header">
                            <span>{slice.emoji}</span>
                            <span>{slice.name}</span>
                        </div>
                        <div className="portfolio-pct" style={{ color: slice.color }}>{slice.pct}%</div>
                        <div className="portfolio-amount">{formatDollar(slice.monthlyAmount)}/mo</div>
                        <div className="portfolio-bar">
                            <div className="portfolio-bar-fill" style={{ width: `${slice.pct}%`, background: slice.color }} />
                        </div>
                        <div className="portfolio-amount">{slice.note}</div>
                    </div>
                ))}
            </div>
            <p className="dash-source">
                Allocation follows the priority waterfall: Emergency Fund → Debt → 401(k) Match → Roth IRA → Brokerage → Goals.
                Adjust based on your personal priorities and tax situation.
            </p>
        </section>
    );
}

PortfolioSection.displayName = 'PortfolioSection';
