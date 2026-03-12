import '@testing-library/jest-dom/vitest';

// Polyfill window.matchMedia for jsdom (used by AnimatedValue, useReducedMotion)
if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'matchMedia', {
        writable: true,
        value: (query: string) => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        }),
    });

    // Polyfill Element.scrollIntoView for jsdom (used by OnboardingTour)
    if (!Element.prototype.scrollIntoView) {
        Element.prototype.scrollIntoView = () => {};
    }
}

// Polyfill IntersectionObserver for jsdom (used by SectionWrapper)
if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
        readonly root: Element | null = null;
        readonly rootMargin: string = '0px';
        readonly thresholds: ReadonlyArray<number> = [0];
        constructor(private callback: IntersectionObserverCallback, _options?: IntersectionObserverInit) {}
        observe(target: Element) {
            // Immediately report as intersecting so components render their content
            this.callback(
                [{ isIntersecting: true, target, intersectionRatio: 1, boundingClientRect: {} as DOMRectReadOnly, intersectionRect: {} as DOMRectReadOnly, rootBounds: null, time: Date.now() }],
                this as unknown as IntersectionObserver,
            );
        }
        unobserve() {}
        disconnect() {}
        takeRecords(): IntersectionObserverEntry[] { return []; }
    } as unknown as typeof IntersectionObserver;
}
