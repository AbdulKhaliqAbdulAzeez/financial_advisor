'use client';
// ============================================================
//  SectionWrapper — glass card with scroll-triggered fade-in
// ============================================================

import { useEffect, useRef, type ReactNode } from 'react';

export interface SectionWrapperProps {
    children: ReactNode;
    className?: string;
}

export function SectionWrapper({ children, className = '' }: SectionWrapperProps) {
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    el.setAttribute('data-visible', 'true');
                    observer.unobserve(el);
                }
            },
            { threshold: 0.1, rootMargin: '0px 0px -50px 0px' },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            className={`section-enter ${className}`.trim()}
            data-visible="false"
        >
            {children}
        </div>
    );
}

SectionWrapper.displayName = 'SectionWrapper';
