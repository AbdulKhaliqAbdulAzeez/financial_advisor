// ============================================================
//  NotFoundPage.tsx — 404 catch-all route
// ============================================================

import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function NotFoundPage() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();

    return (
        <>
            <div className="app-bg">
                <div className="blob blob-teal" />
                <div className="blob blob-purple" />
            </div>
            <div style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                gap: 24,
                textAlign: 'center',
                padding: '0 24px',
            }}>
                <div style={{ fontSize: 80 }}>🗺️</div>
                <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 'clamp(36px, 6vw, 64px)', color: 'var(--text-primary)' }}>
                    404 — Page Not Found
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 18, maxWidth: 400 }}>
                    Looks like this URL doesn't exist. Let's get you back on track.
                </p>
                <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <button
                        className="hero-cta-primary"
                        onClick={() => navigate('/')}
                    >
                        🏠 Go Home
                    </button>
                    {isAuthenticated && (
                        <button
                            className="hero-cta-secondary"
                            onClick={() => navigate('/dashboard')}
                        >
                            📊 My Dashboard
                        </button>
                    )}
                </div>
            </div>
        </>
    );
}
