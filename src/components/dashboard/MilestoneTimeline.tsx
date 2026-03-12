'use client';
// ============================================================
//  MilestoneTimeline — enriched financial milestone cards
//  Renders confidence badges, category icons, dynamic values
// ============================================================

import type { Milestones, MilestoneEntry } from '../../lib/projections';
import type { UserProfile } from '../../lib/types';
import { formatDollar } from './shared';

export interface MilestoneTimelineProps {
    milestones: Milestones;
    profile: UserProfile;
}

const CONFIDENCE_BADGE: Record<string, { label: string; className: string }> = {
    high:   { label: 'High confidence', className: 'confidence-high' },
    medium: { label: 'Medium confidence', className: 'confidence-medium' },
    low:    { label: 'Low confidence', className: 'confidence-low' },
};

function formatMonth(month: number): string {
    if (month < 12) return `${month} month${month !== 1 ? 's' : ''}`;
    return `~${(month / 12).toFixed(1)} years`;
}

function MilestoneCard({ m }: { m: MilestoneEntry }) {
    const badge = m.confidence ? CONFIDENCE_BADGE[m.confidence] : null;
    const isLifeEvent = m.category === 'life-event';

    return (
        <div className={`milestone-card${isLifeEvent ? ' milestone-life-event' : ''}`}>
            <div className="milestone-month">{formatMonth(m.month)}</div>
            <div className="milestone-label">
                {m.icon && <span className="milestone-icon">{m.icon} </span>}
                {m.label}
            </div>
            {m.value > 0 && (
                <div className="milestone-value">
                    {m.category === 'life-event' && m.icon === '🏥' ? `+${formatDollar(m.value)}/mo` : formatDollar(m.value)}
                </div>
            )}
            {badge && (
                <span className={`milestone-confidence ${badge.className}`}>
                    {badge.label}
                </span>
            )}
        </div>
    );
}

export function MilestoneTimeline({ milestones }: MilestoneTimelineProps) {
    return (
        <section className="dash-section">
            <h2 className="dash-title">🏁 Milestone Timeline</h2>
            {milestones.timeline.length > 0 ? (
                <div className="milestone-list">
                    {milestones.timeline.map((m, i) => (
                        <MilestoneCard key={i} m={m} />
                    ))}
                </div>
            ) : (
                <p className="dash-muted">Add salary and expense data to see milestones.</p>
            )}
        </section>
    );
}

MilestoneTimeline.displayName = 'MilestoneTimeline';
