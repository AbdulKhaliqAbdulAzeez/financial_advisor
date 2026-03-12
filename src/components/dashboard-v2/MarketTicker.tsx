'use client';
// ============================================================
//  MarketTicker — compact horizontal marquee displaying
//  mocked market indices. Uses a seamless CSS translation
//  that pauses on hover for accessibility.
// ============================================================

import { GlassCard } from './GlassCard';
import { V2 } from './charts/chart-theme';

export interface TickerItem {
    /** Index/asset name (e.g. "S&P 500") */
    symbol: string;
    /** Current value */
    value: string;
    /** Daily change string (e.g. "+1.24%") */
    change: string;
    /** Direction determines colour */
    direction: 'up' | 'down' | 'flat';
}

export interface MarketTickerProps {
    items: TickerItem[];
    /** Card title */
    title?: string;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

const DIRECTION_COLOR: Record<TickerItem['direction'], string> = {
    up:   V2.teal,
    down: V2.rose,
    flat: V2.textMuted,
};

export function MarketTicker({
    items,
    title = 'Market Snapshot',
    className = '',
    'data-testid': testId,
}: MarketTickerProps) {
    // Duplicate items for seamless loop
    const doubled = [...items, ...items];

    return (
        <GlassCard
            className={`v2-ticker ${className}`}
            disableHover
            data-testid={testId}
        >
            {title && <span className="v2-ticker__title">{title}</span>}

            <div
                className="v2-ticker__viewport"
                role="marquee"
                aria-label="Market data ticker"
            >
                <div className="v2-ticker__track">
                    {doubled.map((item, i) => (
                        <span key={`${item.symbol}-${i}`} className="v2-ticker__item">
                            <span className="v2-ticker__symbol">{item.symbol}</span>
                            <span className="v2-ticker__value">{item.value}</span>
                            <span
                                className="v2-ticker__change"
                                style={{ color: DIRECTION_COLOR[item.direction] }}
                            >
                                {item.direction === 'up' && '\u25B2 '}
                                {item.direction === 'down' && '\u25BC '}
                                {item.change}
                            </span>
                        </span>
                    ))}
                </div>
            </div>
        </GlassCard>
    );
}

MarketTicker.displayName = 'MarketTicker';
