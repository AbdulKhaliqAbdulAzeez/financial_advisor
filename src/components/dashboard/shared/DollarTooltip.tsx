'use client';
// ============================================================
//  DollarTooltip — reusable Recharts tooltip for $ values
// ============================================================

import { COLORS } from './constants';
import { formatDollar } from '../../../lib/parser';

export interface DollarTooltipProps {
    active?: boolean;
    payload?: Array<{ color?: string; name?: string; value?: number | string }>;
    label?: string | number;
    title?: string;
    labelFormatter?: (label: string | number | undefined) => string;
    valueFormatter?: (value: number, name: string) => string;
}

export function DollarTooltip({
    active,
    payload,
    label,
    title = 'Data point',
    labelFormatter,
    valueFormatter,
}: DollarTooltipProps) {
    if (!active || !payload?.length) return null;

    const resolvedLabel = labelFormatter
        ? labelFormatter(label)
        : label === undefined
            ? title
            : `${title} · ${String(label)}`;

    return (
        <div style={{
            background: '#1A2A43',
            border: `1px solid ${COLORS.glassBorder}`,
            borderRadius: 10,
            padding: '10px 14px',
            color: '#fff',
            fontSize: 13,
            boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        }}>
            <p style={{ margin: '0 0 4px', color: COLORS.muted }}>{resolvedLabel}</p>
            {payload.map((p, i) => {
                const seriesName = String(p.name ?? 'Value');
                const numericValue = Number(p.value ?? 0);
                const formattedValue = Number.isFinite(numericValue)
                    ? valueFormatter
                        ? valueFormatter(numericValue, seriesName)
                        : formatDollar(numericValue)
                    : String(p.value ?? '—');

                return (
                    <p key={i} style={{ margin: '2px 0', color: String(p.color ?? '#fff') }}>
                        {seriesName}: <strong>{formattedValue}</strong>
                    </p>
                );
            })}
        </div>
    );
}

DollarTooltip.displayName = 'DollarTooltip';
