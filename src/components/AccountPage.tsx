'use client';
// ============================================================
//  AccountPage — user account settings + profile summary.
//  Accessible from every page via the sidebar, chat topbar,
//  intake header, and landing nav.
// ============================================================

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/contexts/ProfileContext';
import './AccountPage.css';

/* ── Helpers ── */

function initials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0] ?? '')
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

function fmtDate(iso: string | undefined): string {
    if (!iso) return 'N/A';
    return new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function fmtCurrency(n: number | undefined): string {
    if (!n) return '—';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

function capitalize(s: string | undefined): string {
    if (!s) return '—';
    return s.charAt(0).toUpperCase() + s.slice(1);
}

/* ── Component ── */

export function AccountPage() {
    const router = useRouter();
    const { user, logout, isOAuth } = useAuth();
    const { profile, clearProfile } = useProfile();
    const [showConfirm, setShowConfirm] = useState(false);

    const handleSignOut = () => {
        logout();
        router.push('/login');
    };

    const handleRedoIntake = () => {
        clearProfile();
        router.push('/intake');
    };

    const handleClearData = () => {
        clearProfile();
        logout();
        router.push('/login');
    };

    const avatarText = user?.name ? initials(user.name) : (user?.email?.[0] ?? '?').toUpperCase();

    const profileStats = profile ? [
        { label: 'Age',            value: profile.age ? `${profile.age}` : '—' },
        { label: 'City',           value: profile.currentCity || '—' },
        { label: 'Career',         value: profile.career || '—' },
        { label: 'Annual Salary',  value: fmtCurrency(profile.salary) },
        { label: 'Risk Profile',   value: capitalize(profile.riskProfile) },
        { label: 'Retire At',      value: profile.retirementAge ? `Age ${profile.retirementAge}` : '—' },
        { label: 'Current Savings',value: fmtCurrency(profile.savings) },
        { label: 'Debt Balance',   value: fmtCurrency(profile.debtAmount) },
    ] : [];

    return (
        <div className="acct-shell dash-v2">
            {/* Ambient blobs */}
            <div className="acct-ambient" aria-hidden="true">
                <div className="acct-blob acct-blob--teal" />
                <div className="acct-blob acct-blob--purple" />
            </div>

            {/* Top bar */}
            <header className="acct-topbar">
                <button
                    type="button"
                    className="acct-topbar__back"
                    onClick={() => router.back()}
                    aria-label="Go back"
                >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <path d="M9 2L4 7l5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    Back
                </button>
                <span className="acct-topbar__title">Account</span>
                <div />
            </header>

            {/* Page content */}
            <main className="acct-content">

                {/* ── Hero card: identity ── */}
                <section className="acct-card acct-card--hero" aria-label="Account identity">
                    <div className="acct-avatar" aria-hidden="true">{avatarText}</div>
                    <div className="acct-identity">
                        <h1 className="acct-name">{user?.name || 'User'}</h1>
                        <p className="acct-email">{user?.email || '—'}</p>
                        <div className="acct-badges">
                            <span className={`acct-badge ${isOAuth ? 'acct-badge--oauth' : 'acct-badge--local'}`}>
                                {isOAuth ? 'OAuth' : 'Local Account'}
                            </span>
                            {user?.createdAt && (
                                <span className="acct-badge acct-badge--muted">
                                    Member since {fmtDate(user.createdAt)}
                                </span>
                            )}
                            {profile && (
                                <span className="acct-badge acct-badge--active">
                                    Profile Complete
                                </span>
                            )}
                        </div>
                    </div>
                </section>

                {/* ── Financial profile summary ── */}
                {profile ? (
                    <section className="acct-card" aria-label="Financial profile summary">
                        <h2 className="acct-section-title">Financial Profile</h2>
                        <p className="acct-section-sub">Snapshot from your last intake. <button type="button" className="acct-inline-link" onClick={handleRedoIntake}>Update it →</button></p>
                        <div className="acct-stats-grid">
                            {profileStats.map(({ label, value }) => (
                                <div key={label} className="acct-stat">
                                    <span className="acct-stat__label">{label}</span>
                                    <span className="acct-stat__value">{value}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                ) : (
                    <section className="acct-card acct-card--empty" aria-label="No profile yet">
                        <div className="acct-empty-icon" aria-hidden="true">
                            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                                <circle cx="20" cy="20" r="19" stroke="var(--v2-accent-teal)" strokeWidth="1.5" strokeDasharray="4 3" />
                                <path d="M20 12v8M20 24v2" stroke="var(--v2-accent-teal)" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                        </div>
                        <p className="acct-empty-text">No financial profile yet</p>
                        <button type="button" className="acct-btn acct-btn--primary" onClick={handleRedoIntake}>
                            Build My Profile
                        </button>
                    </section>
                )}

                {/* ── Quick actions ── */}
                <section className="acct-card" aria-label="Account actions">
                    <h2 className="acct-section-title">Quick Actions</h2>
                    <div className="acct-actions">
                        <button type="button" className="acct-action-btn" onClick={() => router.push('/edit-profile')}>
                            <span className="acct-action-btn__icon acct-action-btn__icon--teal">
                                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                    <path d="M3 13.5V15h1.5l8.3-8.3-1.5-1.5L3 13.5ZM14.7 4.3a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0l-1.2 1.2 3 3 1.2-1.2Z" fill="currentColor" />
                                </svg>
                            </span>
                            <span className="acct-action-btn__text">
                                <strong>Edit Profile</strong>
                                <span>Update individual intake answers</span>
                            </span>
                            <svg className="acct-action-btn__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>

                        <button type="button" className="acct-action-btn" onClick={() => router.push('/dashboard')}>
                            <span className="acct-action-btn__icon">
                                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                    <rect x="1" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                                    <rect x="11" y="1" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                                    <rect x="1" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                                    <rect x="11" y="11" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                                </svg>
                            </span>
                            <span className="acct-action-btn__text">
                                <strong>Dashboard</strong>
                                <span>View your financial overview</span>
                            </span>
                            <svg className="acct-action-btn__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>

                        <button type="button" className="acct-action-btn" onClick={() => router.push('/chat')}>
                            <span className="acct-action-btn__icon">
                                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                    <path d="M9 2a7 7 0 0 1 7 7c0 3.866-3.134 7-7 7a6.97 6.97 0 0 1-3.5-.937L2 16l.937-3.5A6.97 6.97 0 0 1 2 9a7 7 0 0 1 7-7Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M6 9h.01M9 9h.01M12 9h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                                </svg>
                            </span>
                            <span className="acct-action-btn__text">
                                <strong>AI Advisor</strong>
                                <span>Chat about your finances</span>
                            </span>
                            <svg className="acct-action-btn__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>

                        <button type="button" className="acct-action-btn" onClick={handleRedoIntake}>
                            <span className="acct-action-btn__icon acct-action-btn__icon--amber">
                                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                    <path d="M3.5 9a5.5 5.5 0 1 0 1-3.19" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M3.5 4.5v2.5H6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                            <span className="acct-action-btn__text">
                                <strong>Redo Intake</strong>
                                <span>Update your financial profile</span>
                            </span>
                            <svg className="acct-action-btn__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>

                        <button type="button" className="acct-action-btn" onClick={handleSignOut}>
                            <span className="acct-action-btn__icon acct-action-btn__icon--rose">
                                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                                    <path d="M6 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h2M12 13l4-4-4-4M16 9H7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </span>
                            <span className="acct-action-btn__text">
                                <strong>Sign Out</strong>
                                <span>End your current session</span>
                            </span>
                            <svg className="acct-action-btn__arrow" width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                                <path d="M5 2l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </section>

                {/* ── Danger zone ── */}
                <section className="acct-card acct-card--danger" aria-label="Danger zone">
                    <h2 className="acct-section-title acct-section-title--danger">Danger Zone</h2>
                    <p className="acct-section-sub">This will permanently delete your financial profile and sign you out. This action cannot be undone.</p>
                    {!showConfirm ? (
                        <button
                            type="button"
                            className="acct-btn acct-btn--danger"
                            onClick={() => setShowConfirm(true)}
                        >
                            Clear All Data &amp; Sign Out
                        </button>
                    ) : (
                        <div className="acct-confirm">
                            <p className="acct-confirm__text">Are you absolutely sure?</p>
                            <div className="acct-confirm__btns">
                                <button type="button" className="acct-btn acct-btn--ghost" onClick={() => setShowConfirm(false)}>
                                    Cancel
                                </button>
                                <button type="button" className="acct-btn acct-btn--danger" onClick={handleClearData}>
                                    Yes, delete everything
                                </button>
                            </div>
                        </div>
                    )}
                </section>

            </main>
        </div>
    );
}

AccountPage.displayName = 'AccountPage';
