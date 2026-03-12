// ============================================================
//  app/error.tsx — Global error boundary
//  Shown when an unhandled error occurs in any route
// ============================================================
'use client';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  return (
    <div className="app-shell">
      <div className="dashboard-scroll" style={{ maxWidth: 760 }}>
        <section className="dash-section">
          <h2 className="dash-title">Something went wrong</h2>
          <p className="dash-muted" style={{ marginBottom: 16 }}>
            An unexpected error occurred. This is not your fault — try again or return home.
          </p>
          {process.env.NODE_ENV === 'development' && (
            <pre style={{ color: '#ff6b6b', fontSize: 13, marginBottom: 16, whiteSpace: 'pre-wrap' }}>
              {error.message}
            </pre>
          )}
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="topbar-badge dash-back-btn" onClick={reset} aria-label="Try again">
              🔄 Try Again
            </button>
            <button
              className="topbar-badge dash-back-btn"
              onClick={() => { window.location.href = '/'; }}
            >
              🏠 Go Home
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
