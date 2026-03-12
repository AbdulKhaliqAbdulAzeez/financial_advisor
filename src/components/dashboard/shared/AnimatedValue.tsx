'use client';
// ============================================================
//  AnimatedValue — counts from 0 to target value over ~800ms
//  Uses requestAnimationFrame with easeOutCubic easing.
//  Only starts when element is visible (IntersectionObserver).
// ============================================================

import { useEffect, useRef, useState, useCallback, memo } from 'react';

/* ── Easing ── */
function easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
}

/* ── useAnimatedNumber hook ── */
export function useAnimatedNumber(
    target: number,
    duration = 800,
): { value: number; ref: React.RefObject<HTMLSpanElement | null> } {
    const [display, setDisplay] = useState(0);
    const ref = useRef<HTMLSpanElement | null>(null);
    const hasAnimated = useRef(false);
    const rafId = useRef<number>(0);

    const animate = useCallback(() => {
        const start = performance.now();
        const tick = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = easeOutCubic(progress);
            setDisplay(Math.round(target * eased));
            if (progress < 1) {
                rafId.current = requestAnimationFrame(tick);
            }
        };
        rafId.current = requestAnimationFrame(tick);
    }, [target, duration]);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        // Reduced motion → show final value immediately
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            setDisplay(target);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !hasAnimated.current) {
                    hasAnimated.current = true;
                    animate();
                    observer.unobserve(el);
                }
            },
            { threshold: 0.1 },
        );
        observer.observe(el);

        return () => {
            observer.disconnect();
            if (rafId.current) cancelAnimationFrame(rafId.current);
        };
    }, [target, animate]);

    return { value: display, ref };
}

/* ── Format helpers ── */
function formatAnimatedDollar(n: number): string {
    return `$${n.toLocaleString('en-US')}`;
}
function formatAnimatedPercent(n: number): string {
    return `${n}%`;
}
function formatAnimatedPlain(n: number): string {
    return n.toLocaleString('en-US');
}

const FORMATTERS: Record<string, (n: number) => string> = {
    dollar: formatAnimatedDollar,
    percent: formatAnimatedPercent,
    plain: formatAnimatedPlain,
};

/* ── AnimatedValue component ── */
export interface AnimatedValueProps {
    value: number;
    format?: 'dollar' | 'percent' | 'plain';
    duration?: number;
    className?: string;
}

export const AnimatedValue = memo(function AnimatedValue({
    value: target,
    format = 'dollar',
    duration = 800,
    className = '',
}: AnimatedValueProps) {
    const { value, ref } = useAnimatedNumber(target, duration);
    const formatter = FORMATTERS[format] ?? FORMATTERS.plain;

    return (
        <span ref={ref} className={`animated-value ${className}`.trim()}>
            {formatter(value)}
        </span>
    );
});

AnimatedValue.displayName = 'AnimatedValue';
