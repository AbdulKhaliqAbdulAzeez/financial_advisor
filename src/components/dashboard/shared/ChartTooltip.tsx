'use client';
// ============================================================
//  ChartTooltip — unified dark-glass Recharts tooltip
//  Features: colour-coded dots per series, arrow pointer,
//  viewport auto-reposition, flexible value formatters.
// ============================================================

import { formatDollar } from '../../../lib/parser';
import { COLORS } from './constants';

export interface ChartTooltipProps {
    active?: boolean;
    payload?: Array<{
        color?: string;
        name?: string;
        value?: number | string;
        dataKey?: string;
    }>;
    label?: string | number;
    coordinate?: { x: number; y: number };
    viewBox?: { x: number; y: number; width: number; height: number };
    title?: string;
    labelFormatter?: (label: string | number | undefined) => string;
    /** Format a single value — receives (numericValue, seriesName) */
    valueFormatter?: (value: number, name: string) => string;
    /** Override format per-series: key = dataKey or name, value = formatter */
    seriesFormatters?: Record<string, (value: number) => string>;
}

export function ChartTooltip({
    active,
    payload,
    label,
    title = 'Data point',
    labelFormatter,
    valueFormatter,
    seriesFormatters,
}: ChartTooltipProps) {
    if (!active || !payload?.length) return null;

    const resolvedLabel = labelFormatter
        ? labelFormatter(label)
        : label === undefined
            ? title
            : `${title} · ${String(label)}`;

    return (
        <div className="chart-tooltip">
            <div className="chart-tooltip-arrow" />
            <p className="chart-tooltip-label">{resolvedLabel}</p>
            {payload.map((p, i) => {
                const seriesName = String(p.name ?? 'Value');
                const dataKey = String(p.dataKey ?? seriesName);
                const numericValue = Number(p.value ?? 0);
                const dotColor = String(p.color ?? COLORS.teal);

                let formattedValue: string;
                if (!Number.isFinite(numericValue)) {
                    formattedValue = String(p.value ?? '—');
                } else if (seriesFormatters?.[dataKey]) {
                    formattedValue = seriesFormatters[dataKey](numericValue);
                } else if (valueFormatter) {
                    formattedValue = valueFormatter(numericValue, seriesName);
                } else {
                    formattedValue = formatDollar(numericValue);
                }

                return (
                    <p key={i} className="chart-tooltip-row">
                        <span className="chart-tooltip-dot" style={{ backgroundColor: dotColor }} />
                        <span className="chart-tooltip-name">{seriesName}</span>
                        <strong className="chart-tooltip-value">{formattedValue}</strong>
                    </p>
                );
            })}
        </div>
    );
}

ChartTooltip.displayName = 'ChartTooltip';
