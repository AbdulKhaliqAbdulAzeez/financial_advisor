'use client';
// ============================================================
//  LandingNav.tsx — Client-side navigation for the landing page
//  Handles auth-aware CTA buttons and navigation.
// ============================================================

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

function LandingNavAvatar({ name, email, onClick }: { name?: string; email?: string; onClick: () => void }) {
    const text = name
        ? name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
        : (email?.[0] ?? '?').toUpperCase();
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label="Account"
            style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #00DDB3 0%, #8B5CF6 100%)',
                border: 'none',
                cursor: 'pointer',
                color: '#fff',
                fontSize: '0.7rem',
                fontWeight: 700,
                letterSpacing: '0.02em',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'opacity 0.15s, transform 0.12s',
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.opacity = '0.8'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}
        >
            {text}
        </button>
    );
}

export function LandingNav() {
    const router = useRouter();
    const { isAuthenticated, user } = useAuth();

    return (
        <nav className="landing-nav">
            <div className="landing-nav-brand">
                <div className="topbar-logo">
                    <Image src="/logo.png" alt="Wealthwise AI" width={36} height={36} />
                </div>
                <span className="landing-nav-name">Wealth<span>wise</span> AI</span>
            </div>
            <div className="landing-nav-actions">
                {isAuthenticated ? (
                    <>
                        <button className="nav-link-btn" onClick={() => router.push('/intake')}>Build Profile</button>
                        <button className="nav-cta-btn" onClick={() => router.push('/dashboard')}>Dashboard</button>
                        <LandingNavAvatar
                            name={user?.name}
                            email={user?.email}
                            onClick={() => router.push('/account')}
                        />
                    </>
                ) : (
                    <>
                        <button className="nav-link-btn" onClick={() => router.push('/login')}>Sign In</button>
                        <button className="nav-cta-btn" onClick={() => router.push('/login?tab=register')}>Get Started Free</button>
                    </>
                )}
            </div>
        </nav>
    );
}

export function LandingCTA() {
    const router = useRouter();
    const { isAuthenticated } = useAuth();

    const handleCTA = () => {
        router.push(isAuthenticated ? '/intake' : '/login');
    };

    return (
        <>
            <div className="hero-actions">
                <button className="hero-cta-primary" onClick={handleCTA}>
                    {isAuthenticated ? '📊 Open My Dashboard' : '🚀 Start Free — No Credit Card'}
                </button>
                <button className="hero-cta-secondary" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
                    See How It Works ↓
                </button>
            </div>
        </>
    );
}

export function LandingFinalCTA() {
    const router = useRouter();
    const { isAuthenticated } = useAuth();

    const handleCTA = () => {
        router.push(isAuthenticated ? '/intake' : '/login');
    };

    return (
        <section className="landing-final-cta">
            <div className="final-cta-card glass-card">
                <h2 className="final-cta-title">Ready to Take Control?</h2>
                <p className="final-cta-sub">Join thousands of users building confidence in their financial future — at no cost.</p>
                <button className="hero-cta-primary" onClick={handleCTA} style={{ fontSize: 18, padding: '16px 40px' }}>
                    {isAuthenticated ? '📊 Open My Dashboard' : '✨ Get Your Free Financial Plan'}
                </button>
                <p className="final-cta-note">No credit card · No data sold · Runs in your browser</p>
            </div>
        </section>
    );
}
