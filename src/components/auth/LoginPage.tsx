'use client';
// ============================================================
//  LoginPage.tsx — Resonant Stark auth page
//  Supports OAuth (Google, GitHub) via Auth.js + fallback
//  email/password via localStorage. Framer Motion polish.
// ============================================================

import { useState, type FormEvent } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import './LoginPage.css';

/* ── SVG icons for OAuth providers (inline, no external deps) ── */

function GoogleIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4" />
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853" />
            <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.997 8.997 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05" />
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335" />
        </svg>
    );
}

function GitHubIcon() {
    return (
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M9 0C4.03 0 0 4.03 0 9c0 3.978 2.579 7.35 6.155 8.54.45.083.614-.195.614-.433 0-.213-.008-.78-.012-1.53-2.504.544-3.032-1.207-3.032-1.207-.41-1.04-1-1.316-1-1.316-.816-.558.062-.546.062-.546.903.063 1.378.927 1.378.927.802 1.374 2.104.977 2.617.747.081-.581.314-.977.571-1.201-1.998-.227-4.1-1-4.1-4.448 0-.983.351-1.786.927-2.416-.093-.228-.402-1.143.088-2.382 0 0 .756-.242 2.475.923A8.63 8.63 0 0 1 9 4.362c.765.004 1.534.103 2.253.303 1.718-1.165 2.472-.923 2.472-.923.492 1.239.182 2.154.09 2.382.577.63.925 1.433.925 2.416 0 3.457-2.105 4.218-4.11 4.44.323.278.611.828.611 1.668 0 1.204-.011 2.175-.011 2.471 0 .24.162.52.619.432C15.424 16.346 18 12.975 18 9c0-4.97-4.03-9-9-9Z"
                fill="#F0F2F5"
            />
        </svg>
    );
}

function EyeIcon({ open }: { open: boolean }) {
    if (open) {
        return (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5Z" />
                <circle cx="8" cy="8" r="2" />
            </svg>
        );
    }
    return (
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6.585 6.585a2 2 0 0 0 2.83 2.83" />
            <path d="M2.5 2.5l11 11M9.88 9.88A4.5 4.5 0 0 1 8 10.5c-3 0-5.5-3-6.5-4.5a9.7 9.7 0 0 1 1.885-2.18m2.07-1.265A5.1 5.1 0 0 1 8 2c3 0 5.5 3 6.5 4.5a9.7 9.7 0 0 1-1.062 1.378" />
        </svg>
    );
}

/* ── Component ── */

export function LoginPage() {
    const { login, register, oauthSignIn } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [mode, setMode] = useState<'login' | 'register'>(
        searchParams.get('tab') === 'register' ? 'register' : 'login',
    );
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = mode === 'register'
            ? await register(name, email, password)
            : await login(email, password);

        setLoading(false);

        if (result.ok) {
            router.push('/intake');
        } else {
            setError(result.error ?? 'Something went wrong.');
        }
    };

    /* ── Motion variants ── */
    const cardVariants: Variants = {
        hidden: { opacity: 0, y: 24, scale: 0.97 },
        visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] } },
    };

    const stagger: Variants = {
        visible: { transition: { staggerChildren: 0.08 } },
    };

    const fadeUp: Variants = {
        hidden: { opacity: 0, y: 12 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
    };

    const oauthHover = {
        scale: 1.02,
        borderColor: 'rgba(255, 255, 255, 0.16)',
        boxShadow: '0 0 20px rgba(0, 221, 179, 0.12), 0 0 40px rgba(139, 122, 255, 0.06)',
        transition: { duration: 0.2 },
    };

    const oauthTap = { scale: 0.98 };

    return (
        <div className="v2-auth">
            {/* Ambient blobs */}
            <div className="v2-auth__blob v2-auth__blob--teal" />
            <div className="v2-auth__blob v2-auth__blob--purple" />

            {/* Logo */}
            <motion.div
                className="v2-auth__logo"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
            >
                <Image src="/logo.png" alt="Wealthwise AI" width={40} height={40} />
                <span className="v2-auth__logo-text">Wealth<span>wise</span> AI</span>
            </motion.div>

            {/* Headline */}
            <motion.h1
                className="v2-auth__headline"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2, ease: 'easeOut' }}
            >
                Sign in to Wealthwise
            </motion.h1>

            {/* Card */}
            <motion.div
                className="v2-auth__card"
                variants={cardVariants}
                initial="hidden"
                animate="visible"
            >
                <motion.div variants={stagger} initial="hidden" animate="visible">
                    {/* Tabs */}
                    <motion.div className="v2-auth__tabs" variants={fadeUp}>
                        <button
                            className={`v2-auth__tab${mode === 'login' ? ' v2-auth__tab--active' : ''}`}
                            onClick={() => { setMode('login'); setError(''); }}
                            type="button"
                        >
                            Sign In
                        </button>
                        <button
                            className={`v2-auth__tab${mode === 'register' ? ' v2-auth__tab--active' : ''}`}
                            onClick={() => { setMode('register'); setError(''); }}
                            type="button"
                        >
                            Create Account
                        </button>
                    </motion.div>

                    {/* OAuth providers */}
                    <motion.div className="v2-auth__oauth-group" variants={fadeUp}>
                        <motion.button
                            type="button"
                            className="v2-auth__oauth-btn"
                            onClick={() => oauthSignIn('google')}
                            whileHover={oauthHover}
                            whileTap={oauthTap}
                        >
                            <GoogleIcon />
                            Continue with Google
                        </motion.button>
                        <motion.button
                            type="button"
                            className="v2-auth__oauth-btn"
                            onClick={() => oauthSignIn('github')}
                            whileHover={oauthHover}
                            whileTap={oauthTap}
                        >
                            <GitHubIcon />
                            Continue with GitHub
                        </motion.button>
                    </motion.div>

                    <motion.div className="v2-auth__divider" variants={fadeUp}>or</motion.div>

                    {/* Email/password form */}
                    <motion.form onSubmit={handleSubmit} noValidate variants={fadeUp}>
                        <AnimatePresence mode="wait">
                            {mode === 'register' && (
                                <motion.div
                                    className="v2-auth__field"
                                    key="register-name"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.25 }}
                                >
                                    <label className="v2-auth__label" htmlFor="auth-name">Full Name</label>
                                    <input
                                        id="auth-name"
                                        className="v2-auth__input"
                                        type="text"
                                        placeholder="Jane Doe"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        autoComplete="name"
                                        required
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="v2-auth__field">
                            <label className="v2-auth__label" htmlFor="auth-email">Email Address</label>
                            <input
                                id="auth-email"
                                className="v2-auth__input"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete={mode === 'login' ? 'username' : 'email'}
                                required
                            />
                        </div>

                        <div className="v2-auth__field">
                            <label className="v2-auth__label" htmlFor="auth-password">Password</label>
                            <div className="v2-auth__input-wrap">
                                <input
                                    id="auth-password"
                                    className="v2-auth__input"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                    required
                                />
                                <button
                                    type="button"
                                    className="v2-auth__eye-btn"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    <EyeIcon open={showPassword} />
                                </button>
                            </div>
                        </div>

                        <AnimatePresence>
                            {error && (
                                <motion.div
                                    className="v2-auth__error"
                                    role="alert"
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -4 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    {error}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <motion.button
                            className="v2-auth__submit"
                            type="submit"
                            disabled={loading}
                            whileHover={{ filter: 'brightness(1.08)', y: -1, boxShadow: '0 4px 16px rgba(0, 221, 179, 0.25)' }}
                            whileTap={{ scale: 0.98 }}
                        >
                            {loading
                                ? 'Please wait...'
                                : mode === 'login' ? 'Sign In' : 'Create Account'}
                        </motion.button>
                    </motion.form>

                    <motion.p className="v2-auth__footer" variants={fadeUp}>
                        {mode === 'login'
                            ? "Don't have an account? "
                            : 'Already have an account? '}
                        <button
                            className="v2-auth__footer-link"
                            type="button"
                            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
                        >
                            {mode === 'login' ? 'Create one' : 'Sign in'}
                        </button>
                    </motion.p>
                </motion.div>
            </motion.div>

            {/* Trust bar */}
            <motion.div
                className="v2-auth__trust"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.6 }}
            >
                <span>Data stays in your browser</span>
                <span className="v2-auth__trust-dot" />
                <span>Powered by Gemini 2.5</span>
                <span className="v2-auth__trust-dot" />
                <span>31 financial data points</span>
            </motion.div>
        </div>
    );
}
