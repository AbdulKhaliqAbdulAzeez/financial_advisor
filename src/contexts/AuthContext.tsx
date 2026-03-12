// ============================================================
//  AuthContext.tsx — Hybrid auth layer
//  Priority 1: Auth.js (NextAuth) OAuth session (server-side)
//  Priority 2: localStorage fallback (client-side demo mode)
//  Both produce the same AuthUser shape downstream.
// ============================================================
'use client';

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut, useSession } from 'next-auth/react';

export interface AuthUser {
    id: string;
    email: string;
    name: string;
    createdAt: string;
}

interface StoredUser extends AuthUser {
    passwordHash: string;
}

interface AuthContextValue {
    user: AuthUser | null;
    isAuthenticated: boolean;
    /** True while the NextAuth session is still resolving (prevents premature redirects) */
    isAuthLoading: boolean;
    /** localStorage login (email/password) */
    login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
    /** localStorage register */
    register: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
    /** Sign out from both OAuth + localStorage */
    logout: () => void;
    /** OAuth sign-in via Auth.js provider */
    oauthSignIn: (provider: 'google' | 'github') => Promise<void>;
    /** Whether an OAuth session is active */
    isOAuth: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USERS_KEY = 'wealthwise_users_v1';
const SESSION_KEY = 'wealthwise_session_v1';

function canUseStorage(): boolean {
    try {
        return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
        return false;
    }
}

// Very simple hash — not cryptographic, suitable for a demo app
function simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0;
    }
    return hash.toString(36);
}

function loadUsers(): StoredUser[] {
    if (!canUseStorage()) return [];
    try {
        const raw = localStorage.getItem(USERS_KEY);
        return raw ? (JSON.parse(raw) as StoredUser[]) : [];
    } catch {
        return [];
    }
}

function saveUsers(users: StoredUser[]): void {
    if (!canUseStorage()) return;
    try {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch { /* silently fail */ }
}

function loadSession(): AuthUser | null {
    if (!canUseStorage()) return null;
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
        return null;
    }
}

function saveSession(user: AuthUser | null): void {
    if (!canUseStorage()) return;
    try {
        if (user) {
            localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        } else {
            localStorage.removeItem(SESSION_KEY);
        }
    } catch { /* silently fail */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    // Start null for SSR/hydration compatibility (localStorage is unavailable server-side).
    // A useEffect syncs the real localStorage value after client mount.
    const [localUser, setLocalUser] = useState<AuthUser | null>(null);
    const [localUserLoaded, setLocalUserLoaded] = useState(false);
    const { data: oauthSession, status: oauthStatus } = useSession();

    // Read localStorage only on the client, after hydration
    useEffect(() => {
        const stored = loadSession();
        if (stored) setLocalUser(stored);
        setLocalUserLoaded(true);
    }, []);

    useEffect(() => {
        if (localUserLoaded) saveSession(localUser);
    }, [localUser, localUserLoaded]);

    /* ── Derive effective user: OAuth takes precedence ── */
    const oauthUser: AuthUser | null = (oauthStatus === 'authenticated' && oauthSession?.user)
        ? {
            id: oauthSession.user.id ?? oauthSession.user.email ?? 'oauth-user',
            email: oauthSession.user.email ?? '',
            name: oauthSession.user.name ?? '',
            createdAt: new Date().toISOString(),
        }
        : null;

    const user = oauthUser ?? localUser;
    const isOAuth = !!oauthUser;

    const register = useCallback(async (name: string, email: string, password: string) => {
        const trimmedEmail = email.trim().toLowerCase();
        const trimmedName = name.trim();

        if (!trimmedName || !trimmedEmail || !password) {
            return { ok: false, error: 'All fields are required.' };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            return { ok: false, error: 'Enter a valid email address.' };
        }
        if (password.length < 6) {
            return { ok: false, error: 'Password must be at least 6 characters.' };
        }

        const users = loadUsers();
        if (users.some(u => u.email === trimmedEmail)) {
            return { ok: false, error: 'An account with that email already exists.' };
        }

        const newUser: StoredUser = {
            id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            email: trimmedEmail,
            name: trimmedName,
            createdAt: new Date().toISOString(),
            passwordHash: simpleHash(password + trimmedEmail),
        };

        saveUsers([...users, newUser]);

        const { passwordHash: _, ...sessionUser } = newUser;
        setLocalUser(sessionUser);
        return { ok: true };
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedEmail || !password) {
            return { ok: false, error: 'Email and password are required.' };
        }

        const users = loadUsers();
        const found = users.find(u => u.email === trimmedEmail);
        if (!found) {
            return { ok: false, error: 'No account found with that email.' };
        }

        const expectedHash = simpleHash(password + trimmedEmail);
        if (found.passwordHash !== expectedHash) {
            return { ok: false, error: 'Incorrect password.' };
        }

        const { passwordHash: _, ...sessionUser } = found;
        setLocalUser(sessionUser);
        return { ok: true };
    }, []);

    const logout = useCallback(() => {
        setLocalUser(null);
        // Also sign out of OAuth if active
        if (oauthUser) {
            nextAuthSignOut({ callbackUrl: '/login' });
        }
    }, [oauthUser]);

    const oauthSignIn = useCallback(async (provider: 'google' | 'github') => {
        await nextAuthSignIn(provider, { callbackUrl: '/intake' });
    }, []);

    // True until BOTH the localStorage read AND the NextAuth fetch have settled.
    // Prevents the protected layout from redirecting during the loading window.
    const isAuthLoading = !localUserLoaded || oauthStatus === 'loading';

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, isAuthLoading, login, register, logout, oauthSignIn, isOAuth }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
