'use client';
// ============================================================
//  CashFlowSankey — 4-column budget-integrated Sankey diagram.
//
//  Col A  →  Col B       →  Col C              →  Col D
//  Gross     Taxes           Fixed                  Rent
//            Net Income      Discretionary          Transport
//                            Savings                Health Ins
//                                                   ─────────
//                                                   Food
//                                                   Hobbies
//                                                   Subscriptions
//
//  Replaces the separate Monthly Budget widget.
// ============================================================

import { useMemo } from 'react';
import { motion } from 'motion/react';
import { GlassCard } from './GlassCard';
import './CashFlowSankey.css';

/* ── Helpers ── */

function fmt(n: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
    }).format(Math.abs(n));
}

function fmtShort(n: number) {
    const abs = Math.abs(n);
    if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 10_000)    return `$${Math.round(abs / 1_000)}k`;
    if (abs >= 1_000)     return `$${(abs / 1_000).toFixed(1)}k`;
    return `$${Math.round(abs)}`;
}

/* ── Categorisation ──
   FIXED_NAMES: expenses that recur on a fixed schedule (rent, insurance, etc.).
   Everything else (except Savings) is treated as discretionary.
   This makes the Sankey scale automatically with whatever the user enters. */
const FIXED_NAMES = new Set([
    'Rent', 'Mortgage', 'Transport', 'Health Insurance',
    'Insurance', 'Utilities', 'Phone', 'Internet', 'Childcare',
    'Car Payment', 'Loan Payment',
]);

/* ── Fallback palette for intake-defined categories not in COLOR map ── */
const OVERFLOW_PALETTE = [
    '#A78BFA', '#34D399', '#FB923C', '#60A5FA',
    '#F472B6', '#FBBF24', '#2DD4BF', '#E879F9',
];

/* ── Color map (known items) ── */
const COLOR: Record<string, string> = {
    gross:            '#00DDB3',
    taxes:            '#FF6B6B',
    net:              '#5B9BFF',
    fixed:            '#8B7AFF',
    discretionary:    '#F5A623',
    other:            '#64748B',   // unaccounted remainder
    savings:          '#00DDB3',
    Rent:             '#8B7AFF',
    Mortgage:         '#7C6AFF',
    Transport:        '#5B9BFF',
    'Health Insurance': '#94A3B8',
    Insurance:        '#94A3B8',
    Utilities:        '#64748B',
    Phone:            '#60A5FA',
    Internet:         '#34D399',
    Childcare:        '#F472B6',
    'Car Payment':    '#A78BFA',
    'Loan Payment':   '#E879F9',
    Food:             '#F5C842',
    Hobbies:          '#F5A623',
    Subscriptions:    '#FF8C5E',
};

/** Returns a color for a budget item, cycling through the overflow palette for unknowns. */
function itemColor(name: string, overflowIndex: number): string {
    return COLOR[name] ?? OVERFLOW_PALETTE[overflowIndex % OVERFLOW_PALETTE.length];
}

/* ── Types ── */

export interface BudgetItem { name: string; value: number; }

export interface CashFlowSankeyProps {
    grossMonthly: number;
    taxMonthly:   number;
    netMonthly:   number;
    /** Full budget breakdown (Rent, Transport, Food, Hobbies, Subscriptions,
     *  Health Insurance, Savings — any items with value > 0) */
    budgetItems:  BudgetItem[];
    className?:   string;
    title?:       string;
    /** Short explanatory caption below the title */
    description?: string;
    id?: string;
    'data-testid'?: string;
}

/* ── SVG layout constants (horizontal are fixed; height is computed dynamically) ── */
const W         = 1300;  // viewBox width
const PAD_TOP   = 32;
const PAD_BOT   = 32;
const NODE_W    = 16;
const MAIN_GAP  = 20;    // gap between sibling main nodes
const SUB_GAP   = 11;    // gap between sub-category nodes
const MIN_H     = 26;    // minimum node height ensures labels always fit
const MIN_H_SUB = 26;    // sub-category minimum — same, guarantees readable labels
const COL_A     = 160;   // x of left edge of node bar — room for left-side label
const COL_B     = 440;
const COL_C     = 730;
const COL_D     = 1010;
const LBL_PAD   = 10;    // px from node right edge to label start

/* ── Flow path (smooth cubic Bézier ribbon) ── */
function ribbon(
    x1: number, srcTop: number, srcBot: number,
    x2: number, tgtTop: number, tgtBot: number,
): string {
    const mx = (x1 + x2) / 2;
    return (
        `M${x1},${srcTop}` +
        `C${mx},${srcTop} ${mx},${tgtTop} ${x2},${tgtTop}` +
        `L${x2},${tgtBot}` +
        `C${mx},${tgtBot} ${mx},${srcBot} ${x1},${srcBot}Z`
    );
}

/* ── Proportional height ── */
function proH(value: number, total: number, available: number, minH = MIN_H): number {
    return Math.max(minH, Math.round((value / Math.max(total, 1)) * available));
}

/* ── Main component ── */

export function CashFlowSankey({
    grossMonthly,
    taxMonthly,
    netMonthly,
    budgetItems,
    className = '',
    title = 'Income Pipeline',
    description = '',
    id,
    'data-testid': testId,
}: CashFlowSankeyProps) {

    const layout = useMemo(() => {
        const gross = Math.max(grossMonthly, 1);
        const taxes = Math.max(taxMonthly, 0);
        const net   = Math.max(netMonthly, 0);

        /* ── Categorise budget items dynamically ── */
        let overflowIdx = 0;
        const fixedItems: BudgetItem[] = [];
        const discItems:  BudgetItem[] = [];

        for (const b of budgetItems) {
            if (b.name === 'Savings' || b.value <= 0) continue;
            if (FIXED_NAMES.has(b.name)) {
                fixedItems.push(b);
            } else {
                discItems.push(b);
            }
        }

        const totalFixed = fixedItems.reduce((s, b) => s + b.value, 0);
        const totalDisc  = discItems.reduce((s, b) => s + b.value, 0);
        const savings    = Math.max(budgetItems.find(b => b.name === 'Savings')?.value ?? 0, 0);
        // "Other Expenses" = unlisted costs (utilities, commute, childcare, etc.) that
        // are included in cashFlow.expenses but not in the visible budget categories.
        const otherExpenses = Math.max(net - totalFixed - totalDisc - savings, 0);

        /* ── Dynamic SVG height — dual-formula approach ──
           We take the MAX of two independently derived TRACK_H values:

           Method A — savings-proportional: ensures savings gets a visible
             proportional band even when it's the dominant slice (e.g. 58%).
             netH_A = (fixedMin + discMin + otherMin + gaps) / (1 - savShare)

           Method B — minima-first: ensures ALL Col-C nodes always fit at
             their minimum heights.  Covers the near-zero-savings case where
             Method A produces a track that's too small for discMinH.
             netH_B = fixedMin + discMin + otherMin + savMin + gaps

           Both are then back-calculated to TRACK_H via the tax fraction.    */
        const numSubD   = fixedItems.length + discItems.length;

        // Min Col-D height
        const colDMinH = numSubD > 0
            ? numSubD * MIN_H_SUB + Math.max(numSubD - 1, 0) * SUB_GAP + MAIN_GAP * 3
            : 180;

        // Min heights for Col-C parent nodes (so sub-items fit without wrapping)
        const fixedMinH = fixedItems.length > 0
            ? fixedItems.length * MIN_H_SUB + Math.max(fixedItems.length - 1, 0) * SUB_GAP
            : MIN_H;
        const discMinH = discItems.length > 0
            ? discItems.length * MIN_H_SUB + Math.max(discItems.length - 1, 0) * SUB_GAP
            : MIN_H;

        // numColCNodes: Fixed + Disc + (Other?) + Savings-slot (always present)
        const numColCNodes = 2 + (otherExpenses > 0 ? 1 : 0) + 1;
        const numGapsC     = numColCNodes - 1;

        const taxFraction = taxes / Math.max(gross, 1);

        // Method A — savings proportional
        const savShare      = savings / Math.max(net, 1);
        const floorAboveSav = fixedMinH + discMinH + (otherExpenses > 0 ? MIN_H : 0)
                              + numGapsC * MAIN_GAP;
        const netH_A   = Math.ceil(floorAboveSav / Math.max(1 - savShare, 0.05));

        // Method B — all minimums fit (covers near-zero-savings profiles)
        const netH_B   = fixedMinH + discMinH + (otherExpenses > 0 ? MIN_H : 0)
                         + MIN_H                // savings slot
                         + numGapsC * MAIN_GAP;

        const netH_required = Math.max(netH_A, netH_B);
        const TRACK_H_colC  = Math.ceil((netH_required + MAIN_GAP) / Math.max(1 - taxFraction, 0.1));

        const TRACK_H = Math.max(TRACK_H_colC, colDMinH, 300);
        const H       = PAD_TOP + TRACK_H + PAD_BOT;

        /* ── Col A: Gross ── */
        const aGross = { x: COL_A, y: PAD_TOP, h: TRACK_H,
                         color: COLOR.gross, label: 'Gross Income', value: gross };

        /* ── Col B: Taxes + Net ── */
        const taxH  = proH(taxes, gross, TRACK_H);
        const netH  = Math.max(TRACK_H - taxH - MAIN_GAP, MIN_H);
        const bTax  = { x: COL_B, y: PAD_TOP,               h: taxH, color: COLOR.taxes, label: 'Taxes',      value: taxes };
        const bNet  = { x: COL_B, y: PAD_TOP + taxH + MAIN_GAP, h: netH, color: COLOR.net,   label: 'Net Income', value: net };

        /* ── Col C: Fixed + Discretionary + Other + Savings ──
           Layout strategy: Fixed and Disc get at least their sub-item minimum heights.
           Savings gets whatever remains (after fixed, disc, other, and gaps).
           If clamped expense totals overflow availableC, fixedH is reduced first
           (never below fixedMinH), then otherH. discH is never reduced below
           discMinH — it must accommodate its sub-items in Col D.             */
        const netTotal   = Math.max(totalFixed + totalDisc + otherExpenses + savings, net, 1);
        // numGapsC already declared above (= numColCNodes - 1) — reuse it here
        const availableC = Math.max(netH - numGapsC * MAIN_GAP, MIN_H * numColCNodes);

        // Proportional then clamped to minimums
        let fixedH = Math.max(fixedMinH, proH(totalFixed,     netTotal, availableC));
        const discH  = Math.max(discMinH,  proH(totalDisc,      netTotal, availableC));
        let otherH = otherExpenses > 0
            ? Math.max(MIN_H, proH(otherExpenses, netTotal, availableC))
            : 0;

        // If expenses overflow, trim fixedH first, then otherH (discH is sacred)
        const expMax   = availableC - MIN_H;  // reserve MIN_H for savings slot
        const expTotal = fixedH + discH + otherH;
        if (expTotal > expMax) {
            const excess     = expTotal - expMax;
            const fixedSlack = fixedH - fixedMinH;
            if (fixedSlack >= excess) {
                fixedH -= excess;
            } else {
                fixedH = fixedMinH;
                const remain     = excess - fixedSlack;
                const otherSlack = otherH - (otherExpenses > 0 ? MIN_H : 0);
                otherH = Math.max(otherExpenses > 0 ? MIN_H : 0, otherH - Math.min(remain, otherSlack));
            }
        }

        // Savings = remainder (proportionally correct when expenses < net income)
        const savH = savings > 0
            ? Math.max(MIN_H, availableC - fixedH - discH - otherH)
            : MIN_H;  // MIN_H → dashed outline when $0

        const cFixed = { x: COL_C, y: bNet.y,                         h: fixedH, color: COLOR.fixed,         label: 'Fixed Expenses',  value: totalFixed     };
        const cDisc  = { x: COL_C, y: bNet.y + fixedH + MAIN_GAP,     h: discH,  color: COLOR.discretionary, label: 'Discretionary',   value: totalDisc      };
        const cOther = otherH > 0
            ? { x: COL_C, y: cDisc.y + discH + MAIN_GAP,              h: otherH, color: COLOR.other,         label: 'Other Expenses',  value: otherExpenses  }
            : null;
        const cSavY  = cOther ? cOther.y + cOther.h + MAIN_GAP : cDisc.y + discH + MAIN_GAP;
        const cSav   = { x: COL_C, y: cSavY, h: savH, color: COLOR.savings, label: 'Savings', value: savings };

        /* ── Col D: sub-category nodes ── */

        // Fixed sub-items (proportional within cFixed, each at least MIN_H_SUB)
        const fixedSubAvail = Math.max(cFixed.h - SUB_GAP * Math.max(fixedItems.length - 1, 0), MIN_H_SUB * fixedItems.length);
        let fixedCursor = cFixed.y;
        const dFixed = fixedItems.map((item, i) => {
            const h = i < fixedItems.length - 1
                ? proH(item.value, totalFixed, fixedSubAvail, MIN_H_SUB)
                : Math.max(MIN_H_SUB, cFixed.y + cFixed.h - fixedCursor);
            const node = { x: COL_D, y: fixedCursor, h, color: itemColor(item.name, overflowIdx++), label: item.name, value: item.value };
            fixedCursor += h + (i < fixedItems.length - 1 ? SUB_GAP : 0);
            return node;
        });

        // Disc sub-items (proportional within cDisc, each at least MIN_H_SUB)
        const discSubAvail = Math.max(cDisc.h - SUB_GAP * Math.max(discItems.length - 1, 0), MIN_H_SUB * discItems.length);
        let discCursor = cDisc.y;
        const dDisc = discItems.map((item, i) => {
            const h = i < discItems.length - 1
                ? proH(item.value, totalDisc, discSubAvail, MIN_H_SUB)
                : Math.max(MIN_H_SUB, cDisc.y + cDisc.h - discCursor);
            const node = { x: COL_D, y: discCursor, h, color: itemColor(item.name, overflowIdx++), label: item.name, value: item.value };
            discCursor += h + (i < discItems.length - 1 ? SUB_GAP : 0);
            return node;
        });

        /* ── Flow ribbons ── */
        // A → Taxes  (source: top of A, no gap between A's contributions)
        const fTax = ribbon(
            COL_A + NODE_W, PAD_TOP, PAD_TOP + taxH,
            COL_B,          bTax.y,  bTax.y + taxH,
        );
        // A → Net  (source: immediately after tax portion)
        const fNet = ribbon(
            COL_A + NODE_W, PAD_TOP + taxH, PAD_TOP + TRACK_H,
            COL_B,          bNet.y,          bNet.y + netH,
        );

        // Net → Fixed / Disc / Other / Savings (stacked continuously on source side)
        let srcCursor = bNet.y;
        const fFixed = ribbon(
            COL_B + NODE_W, srcCursor,            (srcCursor += fixedH, srcCursor),
            COL_C,          cFixed.y,              cFixed.y + fixedH,
        );
        const fDisc = ribbon(
            COL_B + NODE_W, srcCursor,            (srcCursor += discH, srcCursor),
            COL_C,          cDisc.y,               cDisc.y + discH,
        );
        const fOther = cOther ? ribbon(
            COL_B + NODE_W, srcCursor,            (srcCursor += otherH, srcCursor),
            COL_C,          cOther.y,              cOther.y + otherH,
        ) : null;
        const fSav = savings > 0 ? ribbon(
            COL_B + NODE_W, srcCursor,            bNet.y + netH,
            COL_C,          cSav.y,                cSav.y + savH,
        ) : null;

        // Fixed → D sub-items (stacked continuously on source side)
        let fixedSrc = cFixed.y;
        const fFixedSub = dFixed.map(node => {
            const top = fixedSrc;
            fixedSrc += node.h;
            return ribbon(COL_C + NODE_W, top, fixedSrc, COL_D, node.y, node.y + node.h);
        });

        // Disc → D sub-items
        let discSrc = cDisc.y;
        const fDiscSub = dDisc.map(node => {
            const top = discSrc;
            discSrc += node.h;
            return ribbon(COL_C + NODE_W, top, discSrc, COL_D, node.y, node.y + node.h);
        });

        return {
            nodes: { aGross, bTax, bNet, cFixed, cDisc, cOther, cSav },
            dFixed, dDisc,
            flows: { fTax, fNet, fFixed, fDisc, fOther, fSav },
            fFixedSub, fDiscSub,
            totals: { gross, taxes, net, totalFixed, totalDisc, otherExpenses, savings },
            H,  // dynamic viewBox height
        };
    }, [grossMonthly, taxMonthly, netMonthly, budgetItems]);

    const { nodes, dFixed, dDisc, flows, fFixedSub, fDiscSub } = layout;

    const hasSavings = layout.totals.savings > 0;
    const hasOther   = nodes.cOther !== null;

    const allFlows = [
        { d: flows.fTax,  c1: COLOR.gross, c2: COLOR.taxes,         id: 'sk-tax'   },
        { d: flows.fNet,  c1: COLOR.gross, c2: COLOR.net,           id: 'sk-net'   },
        { d: flows.fFixed,c1: COLOR.net,   c2: COLOR.fixed,         id: 'sk-fixed' },
        { d: flows.fDisc, c1: COLOR.net,   c2: COLOR.discretionary, id: 'sk-disc'  },
        ...(hasOther && flows.fOther   ? [{ d: flows.fOther,  c1: COLOR.net, c2: COLOR.other,   id: 'sk-other' }] : []),
        ...(hasSavings && flows.fSav   ? [{ d: flows.fSav,    c1: COLOR.net, c2: COLOR.savings, id: 'sk-sav'   }] : []),
        ...fFixedSub.map((d, i) => ({ d, c1: COLOR.fixed,         c2: dFixed[i]?.color ?? COLOR.fixed,         id: `sk-fs${i}`  })),
        ...fDiscSub.map( (d, i) => ({ d, c1: COLOR.discretionary, c2: dDisc[i]?.color  ?? COLOR.discretionary, id: `sk-ds${i}` })),
    ];

    const allNodes = [
        nodes.aGross, nodes.bTax, nodes.bNet,
        nodes.cFixed, nodes.cDisc,
        ...(hasOther   && nodes.cOther ? [nodes.cOther] : []),
        ...(hasSavings ? [nodes.cSav]  : []),
        ...dFixed, ...dDisc,
    ];

    return (
        <GlassCard className={`v2-sankey ${className}`} data-testid={testId} id={id}>
            <span className="v2-sankey__title">{title}</span>
            {description && <p className="v2-chart-description">{description}</p>}

            <div className="v2-sankey__wrap">
                <svg
                    viewBox={`0 0 ${W} ${layout.H}`}
                    preserveAspectRatio="xMidYMid meet"
                    className="v2-sankey__svg"
                    aria-label="Income pipeline Sankey diagram"
                    role="img"
                >
                    <defs>
                        {allFlows.map(({ id, c1, c2 }) => (
                            <linearGradient key={id} id={id} x1="0" x2="1" y1="0" y2="0">
                                <stop offset="0%"   stopColor={c1} stopOpacity="0.32" />
                                <stop offset="100%" stopColor={c2} stopOpacity="0.26" />
                            </linearGradient>
                        ))}
                    </defs>

                    {/* ── Flow ribbons (back-most layer) ── */}
                    {allFlows.map(({ d, id }, i) => (
                        <motion.path
                            key={id}
                            d={d}
                            fill={`url(#${id})`}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.55, delay: 0.1 + i * 0.06, ease: 'easeOut' }}
                        />
                    ))}

                    {/* ── Node bars ── */}
                    {allNodes.map((n, i) => (
                        <motion.rect
                            key={`${n.label}-${i}`}
                            x={n.x} y={n.y} width={NODE_W} height={n.h} rx={3}
                            fill={n.color}
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            style={{ transformOrigin: `${n.x}px ${n.y}px` }}
                            transition={{ duration: 0.5, delay: 0.05 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                        />
                    ))}

                    {/* ── Col A labels (LEFT side) ── */}
                    <InlineLabel node={nodes.aGross} side="left"  />

                    {/* ── Col B labels (RIGHT side) ── */}
                    <InlineLabel node={nodes.bTax}  side="right" />
                    <InlineLabel node={nodes.bNet}  side="right" />

                    {/* ── Col C labels (RIGHT side) ── */}
                    <InlineLabel node={nodes.cFixed} side="right" />
                    <InlineLabel node={nodes.cDisc}  side="right" />
                    {hasOther && nodes.cOther && (
                        <InlineLabel node={nodes.cOther} side="right" />
                    )}
                    {hasSavings
                        ? <InlineLabel node={nodes.cSav} side="right" />
                        : (
                            /* Zero-savings: dashed outline shows the category exists but flow is empty */
                            <g opacity={0.45}>
                                <rect
                                    x={COL_C} y={nodes.cSav.y}
                                    width={NODE_W} height={MIN_H} rx={3}
                                    fill="none"
                                    stroke={COLOR.savings}
                                    strokeWidth="1.5"
                                    strokeDasharray="4 3"
                                />
                                <text
                                    x={COL_C + NODE_W + LBL_PAD}
                                    y={nodes.cSav.y + MIN_H / 2 + 4}
                                    textAnchor="start"
                                    className="v2-sankey__sub-label"
                                    fill={COLOR.savings}
                                >
                                    Savings — $0
                                </text>
                            </g>
                        )
                    }

                    {/* ── Col D labels (RIGHT side) ── */}
                    {dFixed.map((n, i) => <InlineLabel key={`df${i}`} node={n} side="right" small />)}
                    {dDisc.map( (n, i) => <InlineLabel key={`dd${i}`} node={n} side="right" small />)}
                </svg>
            </div>

            {/* ── Summary legend (below diagram) ── */}
            <div className="v2-sankey__legend">
                {([
                    { label: 'Taxes',         color: COLOR.taxes,         value: layout.totals.taxes          },
                    { label: 'Fixed',         color: COLOR.fixed,         value: layout.totals.totalFixed     },
                    { label: 'Discretionary', color: COLOR.discretionary, value: layout.totals.totalDisc      },
                    ...(hasOther
                        ? [{ label: 'Other',  color: COLOR.other,         value: layout.totals.otherExpenses  }]
                        : []
                    ),
                    ...(hasSavings
                        ? [{ label: 'Savings', color: COLOR.savings,      value: layout.totals.savings        }]
                        : []
                    ),
                ] as { label: string; color: string; value: number }[]).map(({ label, color, value }) => (
                    <div key={label} className="v2-sankey__legend-item">
                        <span className="v2-sankey__legend-dot" style={{ background: color }} />
                        <span className="v2-sankey__legend-label">{label}</span>
                        <span className="v2-sankey__legend-value">{fmt(value)}</span>
                    </div>
                ))}
            </div>
        </GlassCard>
    );
}

/* ── Node label helper ── */

interface NodeSpec { x: number; y: number; h: number; color: string; label: string; value: number; }

function InlineLabel({ node, side, small = false }: {
    node: NodeSpec;
    side: 'left' | 'right';
    small?: boolean;
}) {
    /* Main nodes: skip if genuinely tiny (shouldn't happen with MIN_H=26).
       Sub-items:  always render — MIN_H_SUB guarantees enough height. */
    if (!small && node.h < 16) return null;

    const cy  = node.y + node.h / 2;
    const x   = side === 'left'
        ? node.x - LBL_PAD
        : node.x + NODE_W + LBL_PAD;
    const anchor = side === 'left' ? 'end' : 'start';

    return (
        <g>
            <text x={x} y={cy - (small ? 5 : 7)} textAnchor={anchor}
                  className={small ? 'v2-sankey__sub-label' : 'v2-sankey__node-label'}
                  fill="var(--v2-text-secondary, #A8B4C4)">
                {node.label}
            </text>
            <text x={x} y={cy + (small ? 8 : 10)} textAnchor={anchor}
                  className={small ? 'v2-sankey__sub-value' : 'v2-sankey__node-value'}
                  fill={node.color}>
                {fmtShort(node.value)}
            </text>
        </g>
    );
}

CashFlowSankey.displayName = 'CashFlowSankey';
