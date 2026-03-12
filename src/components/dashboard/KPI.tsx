'use client';
// ============================================================
//  KPI — single key-performance-indicator card
//  Uses AnimatedValue for numeric displays
// ============================================================

import { COLORS } from './shared/constants';
import { AnimatedValue } from './shared/AnimatedValue';

export interface KPIProps {
    label: string;
    value: string;
    /** Numeric target for animation (if omitted, static text is shown) */
    numericValue?: number;
    /** Format for AnimatedValue: 'dollar' | 'percent' | 'plain' */
    format?: 'dollar' | 'percent' | 'plain';
    highlight?: 'red' | 'green' | string;
}

const HIGHLIGHT_MAP: Record<string, string> = {
    red: '#ff6b6b',
    green: COLORS.teal,
};

export function KPI({ label, value, numericValue, format, highlight }: KPIProps) {
    const color = highlight
        ? (HIGHLIGHT_MAP[highlight] ?? highlight)
        : '#ffffff';

    return (
        <div className="kpi-card">
            <span className="kpi-label">{label}</span>
            <span className="kpi-value text-value" style={{ color }}>
                {numericValue !== undefined && format
                    ? <AnimatedValue value={numericValue} format={format} />
                    : value}
            </span>
        </div>
    );
}

KPI.displayName = 'KPI';
