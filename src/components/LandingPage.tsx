// ============================================================
//  LandingPage.tsx — Resonant Stark premium landing experience
//  Ultra-premium dark-mode homepage with mesh gradients,
//  Framer Motion animations, and grid-based layout.
//  Zero emojis. Extreme financial trust.
// ============================================================
'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useInView } from 'motion/react';
import { useAuth } from '@/contexts/AuthContext';
import './LandingPage.css';

/* ─── Data ─────────────────────────────────────────────────── */

const STATS = [
  { value: '31',   label: 'Data points collected' },
  { value: '9',    label: 'Live financial tools' },
  { value: '3',    label: 'Scenarios modeled' },
  { value: '100%', label: 'Browser-private' },
];

const FEATURES = [
  {
    title: 'Conversational Intake',
    desc: 'A 31-question AI-driven chat constructs your complete financial DNA — income, debt, housing, goals, and risk tolerance.',
    color: 'var(--lp-teal)',
    tag: 'AI',
  },
  {
    title: 'Scenario Projections',
    desc: 'Monte Carlo simulations project your net worth across best-case, expected, and poor-market bands through retirement.',
    color: 'var(--lp-purple)',
    tag: 'MC',
  },
  {
    title: 'Always-On Advisor',
    desc: 'Post-intake, ask anything — mortgages, taxes, salary benchmarks — powered by Gemini 2.5 with 9 live data integrations.',
    color: 'var(--lp-blue)',
    tag: 'LLM',
  },
  {
    title: 'Smart Action Plan',
    desc: 'A prioritised checklist: emergency fund targets, employer match capture, debt payoff timelines, and portfolio allocation.',
    color: 'var(--lp-amber)',
    tag: 'ACT',
  },
  {
    title: 'Real-Time Market Data',
    desc: 'Housing prices, BLS salary benchmarks, mortgage rates, insurance quotes, and tax calculations — pulled for your exact city.',
    color: 'var(--lp-rose)',
    tag: 'API',
  },
  {
    title: 'Private by Design',
    desc: 'All data lives in your browser. Nothing is sent to external servers except anonymised AI queries. Your data stays yours.',
    color: 'var(--lp-teal)',
    tag: 'E2E',
  },
];

const HOW_IT_WORKS = [
  { num: '01', title: 'Create a free account', desc: 'Sign up in seconds — name, email, and a password. No credit card required.' },
  { num: '02', title: 'Answer 31 smart questions', desc: 'Our AI chat adapts to your answers and pulls live data for your career and city.' },
  { num: '03', title: 'Get your dashboard', desc: 'Instant charts, KPIs, milestones, and a personalised action plan — all in one view.' },
  { num: '04', title: 'Keep asking', desc: 'Use the AI advisor anytime to explore scenarios, track goals, and stay on course.' },
];

const TESTIMONIALS = [
  {
    quote: 'I finally understand where my money is going and what I need to do next. The dashboard showed me I was leaving $2,400 in 401(k) match on the table every year.',
    name: 'Priya S.',
    role: 'Software Engineer, 27',
    initials: 'PS',
  },
  {
    quote: 'The rent vs. buy analysis alone was worth it. I was about to buy a condo — the AI showed me renting saves me $18K over 5 years given my timeline.',
    name: 'Marcus J.',
    role: 'Graphic Designer, 31',
    initials: 'MJ',
  },
  {
    quote: "I'm in nursing school with $40K in student loans. Wealthwise mapped out exactly when I'd be debt-free and how much to put towards my emergency fund first.",
    name: 'Taylor R.',
    role: 'Nursing Student, 24',
    initials: 'TR',
  },
];

/* ─── Animation Helpers ────────────────────────────────────── */

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

function Section({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  return (
    <motion.section
      ref={ref}
      className={className}
      initial="hidden"
      animate={inView ? 'visible' : 'hidden'}
      variants={stagger}
    >
      {children}
    </motion.section>
  );
}

/* ─── Logo SVG (inline, no external deps) ──────────────────── */

function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="28" height="28" rx="7" fill="var(--lp-teal)" fillOpacity="0.12" />
      <path
        d="M8 18L11 12L15 15L20 8"
        stroke="var(--lp-teal)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="8" r="2" fill="var(--lp-teal)" />
    </svg>
  );
}

/* ─── Arrow Icon ───────────────────────────────────────────── */

function ArrowRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/* ─── Star Icon ────────────────────────────────────────────── */

function StarIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="var(--lp-amber)" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 0l2.16 4.38 4.84.7-3.5 3.41.83 4.82L7 11.18 2.67 13.31l.83-4.82L0 5.08l4.84-.7L7 0z" />
    </svg>
  );
}

/* ─── Component ────────────────────────────────────────────── */

export default function LandingPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const handlePrimary = () => router.push(isAuthenticated ? '/intake' : '/login');
  const handleSecondary = () =>
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="landing">
      {/* ── Mesh Background ── */}
      <div className="landing__mesh" aria-hidden="true">
        <div className="landing__mesh-orb landing__mesh-orb--1" />
        <div className="landing__mesh-orb landing__mesh-orb--2" />
        <div className="landing__mesh-orb landing__mesh-orb--3" />
      </div>

      <div className="landing__content">
        {/* ── Navigation ── */}
        <motion.nav
          className="landing__nav"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <div className="landing__nav-brand">
            <LogoMark />
            <span className="landing__nav-name">Wealth<span>wise</span> AI</span>
          </div>
          <div className="landing__nav-actions">
            {isAuthenticated ? (
              <>
                <button className="landing__nav-link" onClick={() => router.push('/intake')}>Build Profile</button>
                <button className="landing__nav-cta" onClick={() => router.push('/dashboard')}>Dashboard</button>
              </>
            ) : (
              <>
                <button className="landing__nav-link" onClick={() => router.push('/login')}>Sign In</button>
                <button className="landing__nav-cta" onClick={() => router.push('/login?tab=register')}>
                  Get Started Free
                </button>
              </>
            )}
          </div>
        </motion.nav>

        {/* ── Hero ── */}
        <Section className="landing__hero">
          <motion.div className="landing__hero-tag" variants={fadeUp}>
            AI-Powered Financial Planning
          </motion.div>

          <motion.h1 className="landing__hero-headline" variants={fadeUp}>
            Your Personal{' '}
            <span className="landing__hero-accent">Financial Roadmap</span>{' '}
            Built in Minutes
          </motion.h1>

          <motion.p className="landing__hero-sub" variants={fadeUp}>
            Tell Wealthwise about your career, lifestyle, and goals. Get a
            data-driven projection to retirement, a debt payoff plan, and an AI
            advisor available 24/7.
          </motion.p>

          <motion.div className="landing__hero-actions" variants={fadeUp}>
            <button className="landing__hero-btn-primary" onClick={handlePrimary}>
              {isAuthenticated ? 'Open My Dashboard' : 'Start Free'}
              <ArrowRight />
            </button>
            <button className="landing__hero-btn-secondary" onClick={handleSecondary}>
              See How It Works
            </button>
          </motion.div>
        </Section>

        {/* ── Stats ── */}
        <Section className="landing__stats">
          {STATS.map((s) => (
            <motion.div key={s.label} className="landing__stat" variants={fadeUp}>
              <span className="landing__stat-value">{s.value}</span>
              <span className="landing__stat-label">{s.label}</span>
            </motion.div>
          ))}
        </Section>

        {/* ── Features ── */}
        <Section className="landing__features">
          <motion.div className="landing__section-tag" variants={fadeUp}>
            What You Get
          </motion.div>
          <motion.h2 className="landing__section-title" variants={fadeUp}>
            Everything to{' '}
            <span className="landing__section-accent">Own Your Financial Future</span>
          </motion.h2>

          <motion.div className="landing__features-grid" variants={stagger}>
            {FEATURES.map((f) => (
              <motion.div key={f.title} className="landing__feature-card" variants={fadeUp}>
                <div
                  className="landing__feature-icon"
                  style={{ background: `${f.color}14`, color: f.color }}
                >
                  {f.tag}
                </div>
                <h3 className="landing__feature-title">{f.title}</h3>
                <p className="landing__feature-desc">{f.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </Section>

        {/* ── How It Works ── */}
        <Section className="landing__how" >
          <div id="how-it-works" style={{ position: 'absolute', top: -80 }} />
          <motion.div className="landing__section-tag" variants={fadeUp}>
            The Process
          </motion.div>
          <motion.h2 className="landing__section-title" variants={fadeUp}>
            From Sign-Up to{' '}
            <span className="landing__section-accent">Full Financial Plan</span>
          </motion.h2>

          <motion.div className="landing__how-grid" variants={stagger}>
            {HOW_IT_WORKS.map((h) => (
              <motion.div key={h.num} className="landing__how-step" variants={fadeUp}>
                <div className="landing__how-number">{h.num}</div>
                <h3 className="landing__how-title">{h.title}</h3>
                <p className="landing__how-desc">{h.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </Section>

        {/* ── Testimonials ── */}
        <Section className="landing__testimonials">
          <motion.h2 className="landing__section-title" variants={fadeUp} style={{ textAlign: 'center', maxWidth: '100%' }}>
            People Taking Control of{' '}
            <span className="landing__section-accent">Their Financial Future</span>
          </motion.h2>

          <motion.div className="landing__testimonials-grid" variants={stagger}>
            {TESTIMONIALS.map((t) => (
              <motion.div key={t.name} className="landing__testimonial" variants={fadeUp}>
                <div className="landing__testimonial-stars">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <StarIcon key={i} />
                  ))}
                </div>
                <p className="landing__testimonial-quote">&ldquo;{t.quote}&rdquo;</p>
                <div className="landing__testimonial-author">
                  <div className="landing__testimonial-avatar">{t.initials}</div>
                  <div>
                    <div className="landing__testimonial-name">{t.name}</div>
                    <div className="landing__testimonial-role">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </Section>

        {/* ── Final CTA ── */}
        <Section className="landing__cta">
          <motion.div className="landing__cta-card" variants={fadeUp}>
            <h2 className="landing__cta-title">Ready to Take Control?</h2>
            <p className="landing__cta-sub">
              Join thousands building confidence in their financial future — at
              no cost, with no data sold.
            </p>
            <button className="landing__hero-btn-primary" onClick={handlePrimary}>
              {isAuthenticated ? 'Open My Dashboard' : 'Get Your Free Financial Plan'}
              <ArrowRight />
            </button>
            <p className="landing__cta-note">
              No credit card required. Runs entirely in your browser.
            </p>
          </motion.div>
        </Section>

        {/* ── Footer ── */}
        <footer className="landing__footer">
          <div className="landing__footer-brand">
            <LogoMark size={22} />
            <span className="landing__footer-name">Wealthwise AI</span>
          </div>
          <p className="landing__footer-note">
            &copy; 2026 Wealthwise AI &middot; Built for IS219 &middot; Data is
            illustrative and not financial advice
          </p>
        </footer>
      </div>
    </div>
  );
}
