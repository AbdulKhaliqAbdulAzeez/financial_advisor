// ============================================================
//  LandingPage.tsx — Marketing home page for Wealthwise AI
// ============================================================

import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { HeroGrowthChart } from './HeroGrowthChart';

const FEATURES = [
    {
        icon: '🤖',
        title: 'AI-Powered Intake',
        desc: 'A conversational 31-question chat builds your complete financial DNA — salary, debt, housing, goals, and risk tolerance.',
    },
    {
        icon: '📊',
        title: 'Monte Carlo Projections',
        desc: 'See your net worth trajectory to retirement with best-case, expected, and worst-case confidence bands based on market history.',
    },
    {
        icon: '💬',
        title: 'Always-On AI Advisor',
        desc: 'After your profile is built, ask anything — mortgages, taxes, salary benchmarks — powered by Gemini with 9 live data tools.',
    },
    {
        icon: '🏦',
        title: 'Smart Action Plan',
        desc: 'Get a prioritised checklist: emergency fund targets, 401(k) free money, debt payoff timelines, and portfolio allocation.',
    },
    {
        icon: '📈',
        title: 'Live Market Data',
        desc: 'Real-time housing prices, BLS salary benchmarks, mortgage rates, insurance quotes, and more pulled for your exact city.',
    },
    {
        icon: '🔒',
        title: 'Private by Design',
        desc: 'All data lives in your browser. Nothing is sent to external servers except anonymised AI queries — your data stays yours.',
    },
];

const HOW_IT_WORKS = [
    { step: '01', title: 'Create a free account', desc: 'Sign up in seconds — just name, email, and a password.' },
    { step: '02', title: 'Answer 31 smart questions', desc: 'Our AI chat adapts to your answers and pulls live data for your career and city.' },
    { step: '03', title: 'Get your dashboard', desc: 'Instant charts, KPIs, milestones, and a personalised action plan.' },
    { step: '04', title: 'Keep asking', desc: 'Use the AI advisor anytime to explore scenarios, track goals, and stay on course.' },
];

const STATS = [
    { value: '31', label: 'Data points collected' },
    { value: '9', label: 'Live financial tools' },
    { value: '1,000+', label: 'Monte Carlo simulations' },
    { value: '100%', label: 'Browser-private' },
];

const TESTIMONIALS = [
    {
        quote: 'I finally understand where my money is going and what I need to do next. The dashboard showed me I was leaving $2,400 in 401(k) match on the table every year.',
        name: 'Priya S.',
        role: 'Software Engineer, 27',
        avatar: '👩‍💻',
    },
    {
        quote: 'The rent vs. buy analysis alone was worth it. I was about to buy a condo — the AI showed me renting saves me $18K over 5 years given my timeline.',
        name: 'Marcus J.',
        role: 'Graphic Designer, 31',
        avatar: '🎨',
    },
    {
        quote: 'I\'m in nursing school with $40K in student loans. Wealthwise mapped out exactly when I\'d be debt-free and how much to put towards my emergency fund first.',
        name: 'Taylor R.',
        role: 'Nursing Student, 24',
        avatar: '🏥',
    },
];

export function LandingPage() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();

    const handleCTA = () => {
        if (isAuthenticated) {
            navigate('/intake');
        } else {
            navigate('/login');
        }
    };

    return (
        <>
            <div className="app-bg">
                <div className="blob blob-teal" />
                <div className="blob blob-purple" />
                <div className="blob blob-mid" />
            </div>

            <div className="landing-shell">
                {/* ── Top Nav ── */}
                <nav className="landing-nav">
                    <div className="landing-nav-brand">
                        <div className="topbar-logo">
                            <img src="/logo.png" alt="Wealthwise AI" />
                        </div>
                        <span className="landing-nav-name">Wealth<span>wise</span> AI</span>
                    </div>
                    <div className="landing-nav-actions">
                        {isAuthenticated ? (
                            <>
                                <button className="nav-link-btn" onClick={() => navigate('/intake')}>Build Profile</button>
                                <button className="nav-cta-btn" onClick={() => navigate('/dashboard')}>📊 Dashboard</button>
                            </>
                        ) : (
                            <>
                                <button className="nav-link-btn" onClick={() => navigate('/login')}>Sign In</button>
                                <button className="nav-cta-btn" onClick={() => navigate('/login?tab=register')}>Get Started Free</button>
                            </>
                        )}
                    </div>
                </nav>

                {/* ── Hero ── */}
                <section className="landing-hero">
                    <div className="hero-badge">✨ AI-Powered Financial Planning</div>
                    <h1 className="hero-headline">
                        Your Personal<br />
                        <span className="hero-highlight">Financial Roadmap</span><br />
                        Built in Minutes
                    </h1>
                    <p className="hero-sub">
                        Tell Wealthwise about your career, lifestyle, and goals.<br />
                        Get a data-driven projection to retirement, a debt payoff plan,<br />
                        and an AI advisor available 24/7.
                    </p>
                    <div className="hero-actions">
                        <button className="hero-cta-primary" onClick={handleCTA}>
                            {isAuthenticated ? '📊 Open My Dashboard' : '🚀 Start Free — No Credit Card'}
                        </button>
                        <button className="hero-cta-secondary" onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
                            See How It Works ↓
                        </button>
                    </div>
                    {/* Hero image preview */}
                    <div className="hero-preview-wrap">
                        <div className="hero-preview-bar">
                            <span className="preview-dot" style={{ background: '#ff5f57' }} />
                            <span className="preview-dot" style={{ background: '#febc2e' }} />
                            <span className="preview-dot" style={{ background: '#28c840' }} />
                            <span className="preview-url">wealthwise.ai · Protected</span>
                        </div>
                        <HeroGrowthChart />
                    </div>
                </section>

                {/* ── Stats Bar ── */}
                <section className="landing-stats">
                    {STATS.map(s => (
                        <div key={s.label} className="stat-item">
                            <span className="stat-value">{s.value}</span>
                            <span className="stat-label">{s.label}</span>
                        </div>
                    ))}
                </section>

                {/* ── Features ── */}
                <section className="landing-features" id="features">
                    <div className="section-label">What You Get</div>
                    <h2 className="section-title">Everything You Need to<br /><span className="hero-highlight">Own Your Financial Future</span></h2>
                    <div className="features-grid">
                        {FEATURES.map(f => (
                            <div key={f.title} className="feature-card glass-card">
                                <div className="feature-icon">{f.icon}</div>
                                <h3 className="feature-title">{f.title}</h3>
                                <p className="feature-desc">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── How It Works ── */}
                <section className="landing-how" id="how-it-works">
                    <div className="section-label">The Process</div>
                    <h2 className="section-title">From Sign-Up to<br /><span className="hero-highlight">Full Financial Plan</span> in 10 Minutes</h2>
                    <div className="how-steps">
                        {HOW_IT_WORKS.map((h, i) => (
                            <div key={h.step} className="how-step">
                                <div className="how-step-num">{h.step}</div>
                                {i < HOW_IT_WORKS.length - 1 && <div className="how-step-connector" />}
                                <h3 className="how-step-title">{h.title}</h3>
                                <p className="how-step-desc">{h.desc}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── Testimonials ── */}
                <section className="landing-testimonials">
                    <h2 className="section-title">People Taking Control of<br /><span className="hero-highlight">Their Financial Future</span></h2>
                    <div className="testimonials-grid">
                        {TESTIMONIALS.map(t => (
                            <div key={t.name} className="testimonial-card glass-card">
                                <div className="testimonial-stars">★★★★★</div>
                                <p className="testimonial-quote">&ldquo;{t.quote}&rdquo;</p>
                                <div className="testimonial-author">
                                    <span className="testimonial-avatar">{t.avatar}</span>
                                    <div>
                                        <div className="testimonial-name">{t.name}</div>
                                        <div className="testimonial-role">{t.role}</div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* ── Final CTA ── */}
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

                {/* ── Footer ── */}
                <footer className="landing-footer">
                    <div className="footer-brand">
                        <div className="topbar-logo" style={{ width: 28, height: 28, fontSize: 14 }}>
                            <img src="/logo.png" alt="Wealthwise AI" />
                        </div>
                        <span style={{ fontFamily: 'var(--font-head)', fontWeight: 600 }}>Wealthwise AI</span>
                    </div>
                    <p className="footer-note">© 2026 Wealthwise AI · Built for IS219 · Data is illustrative and not financial advice</p>
                </footer>
            </div>
        </>
    );
}
