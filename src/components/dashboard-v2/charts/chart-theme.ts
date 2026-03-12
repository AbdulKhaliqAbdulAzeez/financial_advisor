// ============================================================
//  chart-theme.ts — Recharts colour & styling constants
//  sourced from tokens.css. Every V2 chart imports from here
//  so we never hardcode hex inside components.
// ============================================================

/* ── Literal hex values mirroring tokens.css ── */
export const V2 = {
    /* Surfaces */
    surface0:      '#0A0E14',
    surface1:      '#111820',
    surface2:      '#1A2230',
    surfaceBorder: 'rgba(255, 255, 255, 0.06)',
    glass:         'rgba(17, 24, 32, 0.72)',
    glassBorder:   'rgba(255, 255, 255, 0.08)',

    /* Accents */
    teal:   '#00DDB3',
    purple: '#8B7AFF',
    rose:   '#FF6B8A',
    amber:  '#FFBE5C',
    blue:   '#5B9BFF',

    /* Text */
    textPrimary:   '#F0F2F5',
    textSecondary: '#8A94A6',
    /* #748096 matches --v2-text-muted (4.61:1 contrast, WCAG AA) */
    textMuted:     '#748096',
} as const;

/* ── Ordered palette for multi-series charts ── */
export const PALETTE = [
    V2.teal,
    V2.purple,
    V2.blue,
    V2.amber,
    V2.rose,
] as const;

/* ── Low-opacity variants for gradient fills ── */
export function withAlpha(hex: string, alpha: number): string {
    /* Handles #RRGGBB format */
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/* ── Shared axis tick props ── */
export const AXIS_TICK = {
    fill: V2.textMuted,
    fontSize: 12,
    fontFamily: "'Inter', system-ui, sans-serif",
} as const;

/* ── Minimal grid styling ── */
export const GRID_STROKE = 'rgba(255, 255, 255, 0.04)';
export const GRID_DASH   = '2 4';

/* ── Common Recharts margin for chart containers ── */
export const CHART_MARGIN = {
    top: 8,
    right: 12,
    bottom: 4,
    left: 4,
} as const;

/* ── Dollar formatters ── */
export function fmtDollar(n: number): string {
    return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

export function fmtDollarCompact(n: number): string {
    if (Math.abs(n) >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M';
    if (Math.abs(n) >= 1_000) return '$' + (n / 1_000).toFixed(0) + 'K';
    return '$' + n.toFixed(0);
}

export function fmtPercent(n: number): string {
    return n.toFixed(1) + '%';
}

/* ── Y-axis tick formatter (compact dollars) ── */
export function yAxisDollar(value: number): string {
    return fmtDollarCompact(value);
}
