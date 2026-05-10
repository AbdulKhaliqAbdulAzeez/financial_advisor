import '@testing-library/jest-dom/vitest';

// Polyfill window.matchMedia for jsdom (used by AnimatedValue, useReducedMotion)
if (typeof window !== 'undefined') {
    const storage = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
        configurable: true,
        value: {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => { storage.set(key, String(value)); },
            removeItem: (key: string) => { storage.delete(key); },
            clear: () => { storage.clear(); },
            key: (index: number) => Array.from(storage.keys())[index] ?? null,
            get length() { return storage.size; },
        },
    });
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: window.localStorage,
    });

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

const originalFetch = globalThis.fetch?.bind(globalThis);
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string'
        ? input
        : input instanceof URL
            ? input.toString()
            : input.url;

    if (url === '/api/auth/session' || url.endsWith('/api/auth/session')) {
        return new Response(JSON.stringify(null), {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });
    }

    if (!originalFetch) {
        throw new Error(`Unhandled fetch in test: ${url}`);
    }

    return originalFetch(input, init);
};

// Polyfill IntersectionObserver for jsdom (used by SectionWrapper)
if (typeof globalThis.IntersectionObserver === 'undefined') {
    globalThis.IntersectionObserver = class IntersectionObserver {
        readonly root: Element | null = null;
        readonly rootMargin: string = '0px';
        readonly thresholds: ReadonlyArray<number> = [0];
        constructor(private callback: IntersectionObserverCallback) {}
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
