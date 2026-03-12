'use client';
// ============================================================
//  CustomTooltip — glassmorphic Recharts tooltip matching
//  the Resonant Stark design system. Drop-in replacement
//  for the default white Recharts tooltip.
// ============================================================

import { V2, fmtDollar } from './chart-theme';

export type ValueFormatter = (value: number, name: string) => string;

interface PayloadEntry {
    value?: string | number | (string | number)[];
    name?: string | number;
    color?: string;
    dataKey?: string | number;
    payload?: Record<string, unknown>;
}

export interface CustomTooltipProps {
    /** Recharts injects this — true when hovering */
    active?: boolean;
    /** Recharts injects this — data for each series */
    payload?: PayloadEntry[];
    /** Recharts injects this — axis label of hovered point */
    label?: string | number;
    /** Format each payload value — defaults to dollar formatting */
    valueFormatter?: ValueFormatter;
    /** Optional title override (shows label by default) */
    title?: string;
}

const defaultFormatter: ValueFormatter = (v) => fmtDollar(v);

export function CustomTooltip({
    active,
    payload,
    label,
    valueFormatter = defaultFormatter,
    title,
}: CustomTooltipProps) {
    if (!active || !payload?.length) return null;

    return (
        <div className="v2-tooltip">
            {(title || label != null) && (
                <div className="v2-tooltip__header">
                    {title ?? String(label)}
                </div>
            )}
            <ul className="v2-tooltip__list">
                {payload.map((entry, i) => {
                    const val = typeof entry.value === 'number' ? entry.value : 0;
                    const name = String(entry.name ?? '');
                    const color = String(entry.color ?? V2.textSecondary);
                    return (
                        <li key={`${name}-${i}`} className="v2-tooltip__row">
                            <span
                                className="v2-tooltip__dot"
                                style={{ background: color }}
                            />
                            <span className="v2-tooltip__label">{name}</span>
                            <span className="v2-tooltip__value">
                                {valueFormatter(val, name)}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

CustomTooltip.displayName = 'CustomTooltip';
