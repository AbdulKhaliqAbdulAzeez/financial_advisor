'use client';
// ============================================================
//  ProfileIdentityBar — full-width strip at the top of the
//  Overview. Displays the user's key identity fields so every
//  projection is clearly grounded in their real situation.
// ============================================================

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from './GlassCard';
import type { UserProfile } from '@/lib/types';

/* ── Stat chip icons ── */

function IconAge() {
    return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
            <path d="M7 4v3l2 1.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IconJob() {
    return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <rect x="1" y="5" width="12" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
            <path d="M5 5V3.5a2 2 0 0 1 4 0V5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
    );
}

function IconSalary() {
    return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.3" />
            <path d="M7 3.5v7M5 5.5h3a1 1 0 0 1 0 2H6a1 1 0 0 0 0 2h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
    );
}

function IconLocation() {
    return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M7 1a4 4 0 0 1 4 4c0 3-4 8-4 8S3 8 3 5a4 4 0 0 1 4-4Z" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="7" cy="5" r="1.2" fill="currentColor" />
        </svg>
    );
}

function IconRetire() {
    return (
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M2 11h10M4 11V7l3-4 3 4v4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6 11V9h2v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

function IconEdit() {
    return (
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path d="M2 9.5V10h.5l5.3-5.3-.5-.5L2 9.5ZM9.8 3l-1.3-1.3a.7.7 0 0 0-.9 0L6.7 2.5l1.8 1.8.8-.8a.7.7 0 0 0 0-1Z" fill="currentColor" />
        </svg>
    );
}

/* ── Stat chip ── */

interface ChipProps {
    icon: React.ReactNode;
    label: string;
    value: string;
    accent?: string;
}

function Chip({ icon, label, value, accent }: ChipProps) {
    return (
        <div className="v2-profile-bar__chip" aria-label={`${label}: ${value}`}>
            <span className="v2-profile-bar__chip-icon" style={accent ? { color: accent } : undefined}>
                {icon}
            </span>
            <span className="v2-profile-bar__chip-content">
                <span className="v2-profile-bar__chip-label">{label}</span>
                <span className="v2-profile-bar__chip-value">{value}</span>
            </span>
        </div>
    );
}

/* ── Helpers ── */

function fmtSalary(n: number): string {
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `$${Math.round(n / 1_000)}K`;
    return `$${n}`;
}

function initials(name: string): string {
    return name.split(' ').map((w) => w[0] ?? '').join('').toUpperCase().slice(0, 2);
}

/* ── Component ── */

interface ProfileIdentityBarProps {
    profile: UserProfile;
    className?: string;
}

export function ProfileIdentityBar({ profile, className = '' }: ProfileIdentityBarProps) {
    const router = useRouter();
    const { user } = useAuth();

    const displayName = user?.name || profile.career || 'Your Profile';
    const avatarText  = user?.name ? initials(user.name) : (user?.email?.[0] ?? 'W').toUpperCase();

    const chips: ChipProps[] = [
        {
            icon: <IconAge />,
            label: 'Age',
            value: profile.age ? `${profile.age} yrs` : '—',
            accent: 'var(--v2-accent-blue)',
        },
        {
            icon: <IconJob />,
            label: 'Role',
            value: profile.career || '—',
            accent: 'var(--v2-accent-teal)',
        },
        {
            icon: <IconSalary />,
            label: 'Salary',
            value: profile.salary ? `${fmtSalary(profile.salary)}/yr` : '—',
            accent: 'var(--v2-accent-teal)',
        },
        {
            icon: <IconLocation />,
            label: 'Location',
            value: profile.currentCity || '—',
            accent: 'var(--v2-accent-purple)',
        },
        {
            icon: <IconRetire />,
            label: 'Retire At',
            value: profile.retirementAge ? `Age ${profile.retirementAge}` : '—',
            accent: 'var(--v2-accent-amber)',
        },
    ];

    return (
        <GlassCard
            className={`v2-profile-bar ${className}`}
            disableHover
            aria-label="Your profile summary"
        >
            {/* Avatar + name */}
            <div className="v2-profile-bar__identity">
                <div className="v2-profile-bar__avatar" aria-hidden="true">
                    {avatarText}
                </div>
                <div className="v2-profile-bar__name-wrap">
                    <span className="v2-profile-bar__name">{displayName}</span>
                    <span className="v2-profile-bar__sub">Financial Profile</span>
                </div>
            </div>

            {/* Divider */}
            <div className="v2-profile-bar__divider" aria-hidden="true" />

            {/* Stat chips */}
            <div className="v2-profile-bar__chips" role="list">
                {chips.map((chip) => (
                    <Chip key={chip.label} {...chip} />
                ))}
            </div>

            {/* Edit shortcut */}
            <button
                type="button"
                className="v2-profile-bar__edit"
                onClick={() => router.push('/edit-profile')}
                aria-label="Edit your profile"
            >
                <IconEdit />
                Edit
            </button>
        </GlassCard>
    );
}

ProfileIdentityBar.displayName = 'ProfileIdentityBar';
