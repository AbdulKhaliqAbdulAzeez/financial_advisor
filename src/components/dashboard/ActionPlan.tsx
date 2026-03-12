'use client';
// ============================================================
//  ActionPlan — personalised checklist of financial actions
// ============================================================

import { useState } from 'react';
import type { ActionStep } from '../../lib/projections';

export interface ActionPlanProps {
    actionPlan: ActionStep[];
}

export function ActionPlan({ actionPlan }: ActionPlanProps) {
    const [checkedItems, setCheckedItems] = useState<Set<number>>(new Set());
    const [celebAnim, setCelebAnim] = useState<number | null>(null);

    return (
        <section className="dash-section">
            <h2 className="dash-title">🎯 Your Personalised Action Plan</h2>
            <div className="action-plan">
                {actionPlan.map((step, i) => (
                    <button
                        type="button"
                        key={i}
                        className={`action-step${checkedItems.has(i) ? ' action-step-done' : ''}`}
                        aria-pressed={checkedItems.has(i)}
                        aria-label={`${checkedItems.has(i) ? 'Completed' : 'Mark complete'} action item ${i + 1}: ${step.title}`}
                        onClick={() => {
                            setCheckedItems(prev => {
                                const next = new Set(prev);
                                if (next.has(i)) {
                                    next.delete(i);
                                } else {
                                    next.add(i);
                                    setCelebAnim(i);
                                    setTimeout(() => setCelebAnim(a => a === i ? null : a), 1400);
                                }
                                return next;
                            });
                        }}
                    >
                        <span className="action-num">{checkedItems.has(i) ? '✓' : i + 1}</span>
                        <div className="action-body">
                            <strong style={{ textDecoration: checkedItems.has(i) ? 'line-through' : 'none', opacity: checkedItems.has(i) ? 0.5 : 1 }}>{step.title}</strong>
                            <p style={{ opacity: checkedItems.has(i) ? 0.5 : 1 }}>{step.detail}</p>
                        </div>
                        {celebAnim === i && <span className="celebrate-anim">🎉</span>}
                    </button>
                ))}
            </div>
            <p className="dash-source" style={{ marginTop: 8 }}>
                Click any item to check it off. Source: BLS OES 2024, HUD FMR 2025, IRS 2025 tax brackets.
            </p>
        </section>
    );
}

ActionPlan.displayName = 'ActionPlan';
