// ============================================================
//  LoginPage.tsx — Register + Login with glassmorphism UI
// ============================================================

import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function LoginPage() {
    const { login, register } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [mode, setMode] = useState<'login' | 'register'>(
        searchParams.get('tab') === 'register' ? 'register' : 'login'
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
            // Navigate to intake — App.tsx route guard will redirect to /dashboard if profile exists
            navigate('/intake');
        } else {
            setError(result.error ?? 'Something went wrong.');
        }
    };

    return (
        <>
            <div className="app-bg">
                <div className="blob blob-teal" />
                <div className="blob blob-purple" />
                <div className="blob blob-mid" />
            </div>

            <div className="auth-shell">
                {/* Logo */}
                <div className="auth-logo-wrap">
                    <div className="topbar-logo" style={{ width: 44, height: 44 }}>
                        <img src="/logo.png" alt="Wealthwise AI" />
                    </div>
                    <span className="auth-logo-text">Wealth<span>wise</span> AI</span>
                </div>

                <div className="auth-card glass-card">
                    <div className="auth-tabs">
                        <button
                            className={`auth-tab${mode === 'login' ? ' active' : ''}`}
                            onClick={() => { setMode('login'); setError(''); }}
                            type="button"
                        >
                            Sign In
                        </button>
                        <button
                            className={`auth-tab${mode === 'register' ? ' active' : ''}`}
                            onClick={() => { setMode('register'); setError(''); }}
                            type="button"
                        >
                            Create Account
                        </button>
                    </div>

                    <form className="auth-form" onSubmit={handleSubmit} noValidate>
                        {mode === 'register' && (
                            <div className="auth-field">
                                <label className="auth-label" htmlFor="auth-name">Full Name</label>
                                <input
                                    id="auth-name"
                                    className="auth-input"
                                    type="text"
                                    placeholder="Jane Doe"
                                    value={name}
                                    onChange={e => setName(e.target.value)}
                                    autoComplete="name"
                                    required
                                />
                            </div>
                        )}

                        <div className="auth-field">
                            <label className="auth-label" htmlFor="auth-email">Email Address</label>
                            <input
                                id="auth-email"
                                className="auth-input"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                autoComplete={mode === 'login' ? 'username' : 'email'}
                                required
                            />
                        </div>

                        <div className="auth-field">
                            <label className="auth-label" htmlFor="auth-password">Password</label>
                            <div className="auth-input-wrap">
                                <input
                                    id="auth-password"
                                    className="auth-input"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder={mode === 'register' ? 'At least 6 characters' : '••••••••'}
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                    required
                                />
                                <button
                                    type="button"
                                    className="auth-eye-btn"
                                    onClick={() => setShowPassword(v => !v)}
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="auth-error" role="alert">
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            className="auth-submit-btn"
                            type="submit"
                            disabled={loading}
                        >
                            {loading
                                ? '⏳ Please wait…'
                                : mode === 'login' ? '→ Sign In' : '✨ Create Account'}
                        </button>
                    </form>

                    <p className="auth-footer-note">
                        {mode === 'login'
                            ? "Don't have an account? "
                            : 'Already have an account? '}
                        <button
                            className="auth-link-btn"
                            type="button"
                            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}
                        >
                            {mode === 'login' ? 'Create one' : 'Sign in'}
                        </button>
                    </p>
                </div>

                {/* Trust indicators */}
                <div className="auth-trust">
                    <span>🔒 Data stays in your browser</span>
                    <span>·</span>
                    <span>🤖 Powered by Gemini AI</span>
                    <span>·</span>
                    <span>📊 31 financial data points</span>
                </div>
            </div>
        </>
    );
}
