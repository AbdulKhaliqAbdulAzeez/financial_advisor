'use client';
// ============================================================
//  AIAdvisorCTA — compact horizontal banner inviting the user
//  to chat with their AI financial advisor. Designed to sit
//  inline at the bottom of the Overview section.
// ============================================================

import { motion } from 'motion/react';
import { V2 } from './charts/chart-theme';
import './AIAdvisorCTA.css';

export interface AIAdvisorCTAProps {
    /** CTA headline */
    headline?: string;
    /** Supporting text */
    description?: string;
    /** Button label */
    buttonLabel?: string;
    /** Click handler for the CTA button */
    onChat?: () => void;
    /** Extra className for grid placement */
    className?: string;
    'data-testid'?: string;
}

export function AIAdvisorCTA({
    headline = 'Have a question about your finances?',
    description = 'Your AI advisor understands your full picture — ask anything.',
    buttonLabel = 'Chat with Advisor',
    onChat,
    className = '',
    'data-testid': testId,
}: AIAdvisorCTAProps) {
    return (
        <motion.div
            className={`v2-ai-cta ${className}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
            data-testid={testId}
        >
            {/* Subtle ambient gradient */}
            <div className="v2-ai-cta__ambient" aria-hidden="true" />

            {/* Icon */}
            <div className="v2-ai-cta__icon" aria-hidden="true">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <path
                        d="M12 3C6.48 3 2 6.93 2 11.78c0 2.44 1.09 4.64 2.85 6.22L4 21l3.45-1.44A10.7 10.7 0 0012 20.56C17.52 20.56 22 16.63 22 11.78S17.52 3 12 3z"
                        stroke={V2.teal}
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                    />
                    <circle cx="8.5"  cy="11.75" r="1.25" fill={V2.teal} />
                    <circle cx="12"   cy="11.75" r="1.25" fill={V2.teal} />
                    <circle cx="15.5" cy="11.75" r="1.25" fill={V2.teal} />
                </svg>
            </div>

            {/* Text */}
            <div className="v2-ai-cta__text">
                <span className="v2-ai-cta__headline">{headline}</span>
                <span className="v2-ai-cta__desc">{description}</span>
            </div>

            {/* CTA button */}
            <button
                type="button"
                className="v2-ai-cta__btn"
                onClick={onChat}
                aria-label={buttonLabel}
            >
                {buttonLabel}
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true">
                    <path d="M2.5 6.5h8M8 3.5l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>
        </motion.div>
    );
}

AIAdvisorCTA.displayName = 'AIAdvisorCTA';
