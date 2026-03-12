'use client';
// ============================================================
//  AskAICTA — bottom call-to-action for AI advisor chat
// ============================================================

export interface AskAICTAProps {
    onAskAI: () => void;
}

export function AskAICTA({ onAskAI }: AskAICTAProps) {
    return (
        <section className="dash-section ask-ai-cta" style={{ textAlign: 'center', padding: '28px 32px' }}>
            <h2 className="dash-title" style={{ marginBottom: 8 }}>🤖 Have a What-If Question?</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20, maxWidth: 520, margin: '0 auto 20px' }}>
                Your AI advisor has access to live market data, tax calculators, housing prices, and salary benchmarks.
                Ask anything — &ldquo;Should I rent or buy?&rdquo;, &ldquo;What if I negotiate a raise?&rdquo;, &ldquo;How do I pay off debt faster?&rdquo;
            </p>
            <button
                type="button"
                className="hero-cta-primary"
                style={{ fontSize: 15, padding: '12px 32px' }}
                aria-label="Open your AI advisor chat"
                onClick={onAskAI}
            >
                💬 Ask Your AI Advisor
            </button>
            <p className="dash-source" style={{ marginTop: 14 }}>Powered by Gemini 2.5 Flash-Lite + 9 MCP financial tools.</p>
        </section>
    );
}

AskAICTA.displayName = 'AskAICTA';
