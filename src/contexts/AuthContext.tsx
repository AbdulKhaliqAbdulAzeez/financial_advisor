// ============================================================
//  AuthContext.tsx — Simple client-side auth with localStorage
//  Supports multi-user: each user gets their own profile slot
// ============================================================

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';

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
    login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
    register: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USERS_KEY = 'wealthwise_users_v1';
const SESSION_KEY = 'wealthwise_session_v1';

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
    try {
        const raw = localStorage.getItem(USERS_KEY);
        return raw ? (JSON.parse(raw) as StoredUser[]) : [];
    } catch {
        return [];
    }
}

function saveUsers(users: StoredUser[]): void {
    try {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } catch { /* silently fail */ }
}

function loadSession(): AuthUser | null {
    try {
        const raw = localStorage.getItem(SESSION_KEY);
        return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
        return null;
    }
}

function saveSession(user: AuthUser | null): void {
    try {
        if (user) {
            localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        } else {
            localStorage.removeItem(SESSION_KEY);
        }
    } catch { /* silently fail */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(() => loadSession());

    useEffect(() => {
        saveSession(user);
    }, [user]);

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
        setUser(sessionUser);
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
        setUser(sessionUser);
        return { ok: true };
    }, []);

    const logout = useCallback(() => {
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
    return ctx;
}
