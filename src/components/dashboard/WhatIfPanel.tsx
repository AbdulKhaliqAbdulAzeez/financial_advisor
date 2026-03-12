'use client';
// ============================================================
//  WhatIfPanel — scenario planner with 3 sliders
// ============================================================

import { useId, useMemo, useState } from 'react';
import type { UserProfile } from '../../lib/types';
import type { CashFlow } from '../../lib/projections';
import { estimateEffectiveTaxRate } from '../../lib/projections';
import { formatDollar } from './shared';
import { KPI } from './KPI';

export interface WhatIfPanelProps {
    profile: UserProfile;
    cashFlow: CashFlow;
}

const RETURN_MAP = { conservative: 5.5, moderate: 7, aggressive: 9 } as const;
const RISK_LABELS = ['🛡️ Conservative', '⚖️ Moderate', '🚀 Aggressive'] as const;
const RISK_MAP = ['conservative', 'moderate', 'aggressive'] as const;

export function WhatIfPanel({ profile, cashFlow }: WhatIfPanelProps) {
    const sliderIdBase = useId();
    const baseSalary = profile.salary ?? 65000;
    const [salaryAdj, setSalaryAdj] = useState(0);
    const [savingsAdj, setSavingsAdj] = useState(Math.round(cashFlow.savingsRate * 100));
    const [riskAdj, setRiskAdj] = useState(profile.riskProfile === 'aggressive' ? 2 : profile.riskProfile === 'conservative' ? 0 : 1);

    const adjSalary = Math.round(baseSalary * (1 + salaryAdj / 100));
    const adjRisk = RISK_MAP[riskAdj];

    const baseProjection = useMemo(() => {
        const years = 10;
        const rate = RETURN_MAP[profile.riskProfile ?? 'moderate'] / 100;
        const savings = cashFlow.savingsRate;
        const monthlyInvest = (baseSalary / 12) * (1 - estimateEffectiveTaxRate(baseSalary)) * savings;
        return Math.round(monthlyInvest * 12 * ((Math.pow(1 + rate, years) - 1) / rate));
    }, [baseSalary, cashFlow.savingsRate, profile.riskProfile]);

    const adjProjection = useMemo(() => {
        const years = 10;
        const rate = RETURN_MAP[adjRisk] / 100;
        const adjTakeHome = (adjSalary / 12) * (1 - estimateEffectiveTaxRate(adjSalary));
        const monthlyInvest = adjTakeHome * (savingsAdj / 100);
        return Math.round(monthlyInvest * 12 * ((Math.pow(1 + rate, years) - 1) / rate));
    }, [adjSalary, savingsAdj, adjRisk]);

    const diff = adjProjection - baseProjection;

    return (
        <section className="dash-section">
            <h2 className="dash-title">🎛️ What-If Scenario Planner</h2>
            <div className="whatif-panel">
                <div className="whatif-slider-row">
                    <label className="whatif-label" htmlFor={`${sliderIdBase}-salary`}>Salary</label>
                    <input id={`${sliderIdBase}-salary`} type="range" className="whatif-slider" min={-30} max={50} value={salaryAdj}
                        aria-valuetext={`${formatDollar(adjSalary)} per year`}
                        onChange={e => setSalaryAdj(Number(e.target.value))} />
                    <span className="whatif-value">{formatDollar(adjSalary)}/yr {salaryAdj > 0 ? `(+${salaryAdj}%)` : salaryAdj < 0 ? `(${salaryAdj}%)` : ''}</span>
                </div>
                <div className="whatif-slider-row">
                    <label className="whatif-label" htmlFor={`${sliderIdBase}-savings`}>Savings Rate</label>
                    <input id={`${sliderIdBase}-savings`} type="range" className="whatif-slider" min={0} max={50} value={savingsAdj}
                        aria-valuetext={`${savingsAdj}% savings rate`}
                        onChange={e => setSavingsAdj(Number(e.target.value))} />
                    <span className="whatif-value">{savingsAdj}%</span>
                </div>
                <div className="whatif-slider-row">
                    <label className="whatif-label" htmlFor={`${sliderIdBase}-risk`}>Risk Profile</label>
                    <input id={`${sliderIdBase}-risk`} type="range" className="whatif-slider" min={0} max={2} step={1} value={riskAdj}
                        aria-valuetext={`${adjRisk} risk profile with ${RETURN_MAP[adjRisk]} percent return assumption`}
                        onChange={e => setRiskAdj(Number(e.target.value))} />
                    <span className="whatif-value">{RISK_LABELS[riskAdj]} ({RETURN_MAP[adjRisk]}%)</span>
                </div>
            </div>
            <div className="kpi-row" style={{ marginTop: 16 }}>
                <KPI label="Current 10yr Projection" value={formatDollar(baseProjection)} />
                <KPI label="What-If 10yr Projection" value={formatDollar(adjProjection)} highlight={diff >= 0 ? 'green' : 'red'} />
                <KPI label="Difference" value={`${diff >= 0 ? '+' : ''}${formatDollar(diff)}`} highlight={diff >= 0 ? 'green' : 'red'} />
            </div>
            <p className="dash-source">Adjust sliders to see how salary, savings rate, and risk profile affect your 10-year investment growth.</p>
        </section>
    );
}

WhatIfPanel.displayName = 'WhatIfPanel';
