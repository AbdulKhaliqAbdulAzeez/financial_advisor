// ============================================================
//  HeroGrowthChart.tsx — Animated portfolio growth hero visual
// ============================================================
'use client';
import { useEffect, useState } from 'react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';

// ── Simulated 30-year scenario projection data ──────────────
const RAW = [
    { year: '2025', portfolio: 12000,  benchmark: 12000  },
    { year: '2026', portfolio: 15800,  benchmark: 13900  },
    { year: '2027', portfolio: 20400,  benchmark: 16100  },
    { year: '2028', portfolio: 26200,  benchmark: 18700  },
    { year: '2029', portfolio: 33500,  benchmark: 21600  },
    { year: '2030', portfolio: 42800,  benchmark: 25000  },
    { year: '2031', portfolio: 54600,  benchmark: 28900  },
    { year: '2032', portfolio: 69500,  benchmark: 33400  },
    { year: '2033', portfolio: 88400,  benchmark: 38600  },
    { year: '2034', portfolio: 112300, benchmark: 44700  },
    { year: '2035', portfolio: 142600, benchmark: 51700  },
    { year: '2036', portfolio: 181000, benchmark: 59800  },
    { year: '2037', portfolio: 229600, benchmark: 69200  },
    { year: '2038', portfolio: 291200, benchmark: 80000  },
    { year: '2039', portfolio: 369400, benchmark: 92500  },
    { year: '2040', portfolio: 468500, benchmark: 107000 },
    { year: '2041', portfolio: 594000, benchmark: 123700 },
    { year: '2042', portfolio: 753000, benchmark: 143100 },
    { year: '2043', portfolio: 954500, benchmark: 165500 },
    { year: '2044', portfolio: 1210000,benchmark: 191400 },
    { year: '2045', portfolio: 1534000,benchmark: 221300 },
    { year: '2046', portfolio: 1946000,benchmark: 255900 },
    { year: '2047', portfolio: 2468000,benchmark: 295900 },
    { year: '2048', portfolio: 3129000,benchmark: 342200 },
    { year: '2049', portfolio: 3967000,benchmark: 395700 },
    { year: '2050', portfolio: 5030000,benchmark: 457700 },
    { year: '2051', portfolio: 6380000,benchmark: 529400 },
    { year: '2052', portfolio: 8090000,benchmark: 612300 },
    { year: '2053', portfolio: 10260000,benchmark: 708200 },
    { year: '2054', portfolio: 13010000,benchmark: 819300 },
    { year: '2055', portfolio: 16500000,benchmark: 947700 },
];

// Only show tick labels every 5 years to keep it clean
const TICK_YEARS = new Set(['2025','2030','2035','2040','2045','2050','2055']);

function fmt(v: number): string {
    if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000)     return `$${(v / 1_000).toFixed(0)}K`;
    return `$${v}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
        <div style={{
            background: 'rgba(7,8,15,0.92)',
            border: '1px solid rgba(0,255,180,0.3)',
            borderRadius: 10,
            padding: '10px 16px',
            backdropFilter: 'blur(12px)',
            fontSize: 13,
        }}>
            <div style={{ color: '#8b9cb8', marginBottom: 6, fontWeight: 600, letterSpacing: 1 }}>{label}</div>
            {payload.map((p: { name: string; value: number; color: string }) => (
                <div key={p.name} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 3 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: p.color, display: 'inline-block', boxShadow: `0 0 6px ${p.color}` }} />
                    <span style={{ color: '#c8d8e8' }}>{p.name}:</span>
                    <span style={{ color: p.color, fontWeight: 700 }}>{fmt(p.value)}</span>
                </div>
            ))}
        </div>
    );
};

export function HeroGrowthChart() {
    const [animated, setAnimated] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => setAnimated(true), 200);
        return () => clearTimeout(t);
    }, []);

    return (
        <div style={{
            width: '100%',
            background: 'linear-gradient(160deg, #06090f 0%, #0b1220 60%, #0a0e1a 100%)',
            borderRadius: '0 0 16px 16px',
            padding: '28px 8px 40px 4px',
            position: 'relative',
            overflow: 'hidden',
            minHeight: 320,
        }}>
            {/* Subtle dot grid */}
            <div style={{
                position: 'absolute', inset: 0, pointerEvents: 'none',
                backgroundImage: 'radial-gradient(circle, rgba(0,255,180,0.06) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
            }} />

            {/* Ambient glow blobs */}
            <div style={{
                position: 'absolute', top: '30%', left: '60%',
                width: 260, height: 160,
                background: 'radial-gradient(ellipse, rgba(0,255,160,0.10) 0%, transparent 70%)',
                pointerEvents: 'none',
                transform: 'translate(-50%, -50%)',
            }} />
            <div style={{
                position: 'absolute', top: '55%', left: '75%',
                width: 200, height: 130,
                background: 'radial-gradient(ellipse, rgba(255,165,0,0.07) 0%, transparent 70%)',
                pointerEvents: 'none',
                transform: 'translate(-50%, -50%)',
            }} />

            {/* Legend */}
            <div style={{
                display: 'flex', gap: 20, justifyContent: 'flex-end',
                paddingRight: 20, marginBottom: 12,
            }}>
                {[
                    { color: '#00ffb4', label: 'Your Portfolio' },
                    { color: '#f5a623', label: 'Market Benchmark' },
                ].map(item => (
                    <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#8b9cb8' }}>
                        <span style={{
                            width: 24, height: 3, borderRadius: 2,
                            background: item.color,
                            boxShadow: `0 0 7px ${item.color}`,
                            display: 'inline-block',
                        }} />
                        {item.label}
                    </div>
                ))}
            </div>

            <ResponsiveContainer width="100%" height={240}>
                <AreaChart
                    data={RAW}
                    margin={{ top: 10, right: 20, left: 10, bottom: 0 }}
                >
                    <defs>
                        <linearGradient id="gradPortfolio" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#00ffb4" stopOpacity={0.30} />
                            <stop offset="100%" stopColor="#00ffb4" stopOpacity={0.01} />
                        </linearGradient>
                        <linearGradient id="gradBenchmark" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#f5a623" stopOpacity={0.25} />
                            <stop offset="100%" stopColor="#f5a623" stopOpacity={0.01} />
                        </linearGradient>
                    </defs>

                    <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(255,255,255,0.05)"
                        vertical={false}
                    />

                    <XAxis
                        dataKey="year"
                        tick={{ fill: '#4a5568', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={v => TICK_YEARS.has(v) ? v : ''}
                        interval={0}
                    />

                    <YAxis
                        tickFormatter={fmt}
                        tick={{ fill: '#4a5568', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                        scale="sqrt"
                    />

                    <Tooltip content={<CustomTooltip />} />

                    {/* Benchmark area — render first (underneath) */}
                    <Area
                        type="monotone"
                        dataKey="benchmark"
                        name="Market Benchmark"
                        stroke="#f5a623"
                        strokeWidth={2}
                        fill="url(#gradBenchmark)"
                        dot={false}
                        activeDot={{ r: 5, fill: '#f5a623', stroke: '#f5a62366', strokeWidth: 6 }}
                        isAnimationActive={animated}
                        animationDuration={2400}
                        animationEasing="ease-out"
                    />

                    {/* Portfolio area — render on top */}
                    <Area
                        type="monotone"
                        dataKey="portfolio"
                        name="Your Portfolio"
                        stroke="#00ffb4"
                        strokeWidth={2.5}
                        fill="url(#gradPortfolio)"
                        dot={false}
                        activeDot={{ r: 5, fill: '#00ffb4', stroke: '#00ffb466', strokeWidth: 6 }}
                        isAnimationActive={animated}
                        animationDuration={2000}
                        animationEasing="ease-out"
                    />
                </AreaChart>
            </ResponsiveContainer>

            {/* Bottom label */}
            <div style={{
                textAlign: 'center',
                marginTop: 14,
                letterSpacing: '0.25em',
                fontSize: 11,
                fontWeight: 600,
                color: '#2a5a4a',
                textTransform: 'uppercase',
                fontFamily: 'var(--font-head, monospace)',
                userSelect: 'none',
            }}>
                Portfolio Growth
            </div>
        </div>
    );
}
