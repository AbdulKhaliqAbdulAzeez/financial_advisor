'use client';
// ============================================================
//  OnboardingTour — first-time spotlight tour for the dashboard
//  5 steps: KPIs → Net Worth → Action Plan → What-If → AI Advisor
//  Persists completion in localStorage.
// ============================================================

import { useCallback, useEffect, useState } from 'react';

/* ── Tour step definition ── */
interface TourStep {
    targetSelector: string;
    title: string;
    description: string;
    placement: 'top' | 'bottom' | 'left' | 'right';
}

const TOUR_STEPS: TourStep[] = [
    {
        targetSelector: '.kpi-row',
        title: 'Your Financial KPIs',
        description: 'At-a-glance metrics: take-home pay, monthly surplus, savings rate, and risk profile. Animated numbers show your latest figures.',
        placement: 'bottom',
    },
    {
        targetSelector: '.chart-section',
        title: 'Net Worth Projection',
        description: 'See your projected net worth across best-case, expected, and poor-market scenarios. Toggle between linear and log scale, or zoom into the next 5 years.',
        placement: 'bottom',
    },
    {
        targetSelector: '.action-plan',
        title: 'Your Action Plan',
        description: 'Personalised steps based on your profile. Check off items as you complete them to track your financial progress.',
        placement: 'top',
    },
    {
        targetSelector: '.whatif-panel',
        title: 'What-If Scenarios',
        description: 'Slide the controls to simulate changes in salary, savings rate, or expenses and see the projected impact in real time.',
        placement: 'top',
    },
    {
        targetSelector: '.ask-ai-cta',
        title: 'AI Financial Advisor',
        description: 'Ask questions about your finances, get personalised advice, or explore strategies. Powered by Gemini AI with your full financial context.',
        placement: 'top',
    },
];

const STORAGE_KEY = 'wealthwise_onboarding_done';

/* ── Spotlight mask helpers ── */
function getRect(el: Element): DOMRect {
    const rect = el.getBoundingClientRect();
    return rect;
}

/* ── OnboardingTour component ── */
export interface OnboardingTourProps {
    /** Force show even if already completed (for replay) */
    forceShow?: boolean;
    onComplete?: () => void;
}

export function OnboardingTour({ forceShow = false, onComplete }: OnboardingTourProps) {
    const [step, setStep] = useState(0);
    const [visible, setVisible] = useState(false);
    const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

    // Check if tour should show
    useEffect(() => {
        if (forceShow) { setVisible(true); return; }
        try {
            if (!localStorage.getItem(STORAGE_KEY)) setVisible(true);
        } catch { /* SSR / privacy mode */ }
    }, [forceShow]);

    // Position spotlight on current step target
    useEffect(() => {
        if (!visible) return;
        const sel = TOUR_STEPS[step]?.targetSelector;
        if (!sel) return;

        const el = document.querySelector(sel);
        if (el) {
            el.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'nearest' });
            const updateRect = () => setTargetRect(getRect(el));

            const raf = requestAnimationFrame(updateRect);
            window.addEventListener('resize', updateRect);
            window.addEventListener('scroll', updateRect, true);

            return () => {
                cancelAnimationFrame(raf);
                window.removeEventListener('resize', updateRect);
                window.removeEventListener('scroll', updateRect, true);
            };
        } else {
            setTargetRect(null);
        }
    }, [visible, step]);

    const complete = useCallback(() => {
        setVisible(false);
        try { localStorage.setItem(STORAGE_KEY, 'true'); } catch { /* noop */ }
        onComplete?.();
    }, [onComplete]);

    const handleNext = useCallback(() => {
        if (step < TOUR_STEPS.length - 1) setStep(s => s + 1);
        else complete();
    }, [step, complete]);

    const handleBack = useCallback(() => {
        if (step > 0) setStep(s => s - 1);
    }, [step]);

    const handleSkip = useCallback(() => {
        complete();
    }, [complete]);

    // Keyboard navigation
    useEffect(() => {
        if (!visible) return;
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'Escape') handleSkip();
            if (e.key === 'Enter' || e.key === 'ArrowRight') handleNext();
            if (e.key === 'ArrowLeft') handleBack();
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [visible, handleSkip, handleNext, handleBack]);

    if (!visible) return null;

    const currentStep = TOUR_STEPS[step];
    const padding = 12;

    // Spotlight rectangle around current target
    const spotlightStyle: React.CSSProperties | undefined = targetRect
        ? {
            left: Math.max(8, targetRect.left - padding),
            top: Math.max(8, targetRect.top - padding),
            width: Math.max(40, targetRect.width + padding * 2),
            height: Math.max(40, targetRect.height + padding * 2),
        }
        : undefined;

    // Popover positioning
    const popoverStyle: React.CSSProperties = { left: 16, top: 16 };
    if (targetRect) {
        const POPOVER_WIDTH = 360;
        const POPOVER_HEIGHT = 220;
        const VIEWPORT_PAD = 16;
        const gap = 16;
        let left = targetRect.left + targetRect.width / 2 - POPOVER_WIDTH / 2;
        let top = targetRect.bottom + padding + gap;

        if (currentStep.placement === 'bottom') {
            top = targetRect.bottom + padding + gap;
            left = targetRect.left + targetRect.width / 2 - POPOVER_WIDTH / 2;
        } else if (currentStep.placement === 'top') {
            top = targetRect.top - gap - POPOVER_HEIGHT;
            left = targetRect.left + targetRect.width / 2 - POPOVER_WIDTH / 2;
        } else if (currentStep.placement === 'right') {
            top = targetRect.top + targetRect.height / 2 - POPOVER_HEIGHT / 2;
            left = targetRect.right + padding + gap;
        } else {
            top = targetRect.top + targetRect.height / 2 - POPOVER_HEIGHT / 2;
            left = targetRect.left - padding - gap - POPOVER_WIDTH;
        }

        popoverStyle.left = Math.min(
            Math.max(VIEWPORT_PAD, left),
            Math.max(VIEWPORT_PAD, window.innerWidth - POPOVER_WIDTH - VIEWPORT_PAD),
        );
        popoverStyle.top = Math.min(
            Math.max(VIEWPORT_PAD, top),
            Math.max(VIEWPORT_PAD, window.innerHeight - POPOVER_HEIGHT - VIEWPORT_PAD),
        );
    }

    return (
        <div
            className="onboarding-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={`Onboarding tour step ${step + 1} of ${TOUR_STEPS.length}`}
        >
            {/* Dimmed backdrop with spotlight cutout */}
            <div
                className="onboarding-mask"
                style={targetRect ? undefined : { background: 'rgba(0, 0, 0, 0.72)' }}
                onClick={handleSkip}
            />

            {targetRect && (
                <div
                    className="onboarding-spotlight"
                    style={spotlightStyle}
                    aria-hidden="true"
                />
            )}

            {/* Popover */}
            <div className="onboarding-popover" style={popoverStyle}>
                <div className="onboarding-step-counter">
                    Step {step + 1} of {TOUR_STEPS.length}
                </div>
                <h3 className="onboarding-title">{currentStep.title}</h3>
                <p className="onboarding-desc">{currentStep.description}</p>
                <div className="onboarding-actions">
                    <button
                        type="button"
                        className="onboarding-btn onboarding-btn-skip"
                        onClick={handleSkip}
                    >
                        Skip
                    </button>
                    <div className="onboarding-btn-group">
                        {step > 0 && (
                            <button
                                type="button"
                                className="onboarding-btn onboarding-btn-back"
                                onClick={handleBack}
                            >
                                Back
                            </button>
                        )}
                        <button
                            type="button"
                            className="onboarding-btn onboarding-btn-next"
                            onClick={handleNext}
                            autoFocus
                        >
                            {step === TOUR_STEPS.length - 1 ? 'Finish' : 'Next'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

OnboardingTour.displayName = 'OnboardingTour';

/* ── Static helper for "Replay Tour" button ── */
export function clearOnboardingState(): void {
    try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
}
