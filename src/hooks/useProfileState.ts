'use client';
// ============================================================
//  useProfileState.ts — Persistent UserProfile hook (multi-user)
//  Profile is keyed by authenticated user ID so each account
//  gets its own independent profile slot in localStorage.
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import type { UserProfile } from '../lib/types';

function storageKey(userId: string) {
    return `wealthwise_profile_v3_${userId}`;
}
function storageDoneKey(userId: string) {
    return `wealthwise_done_v3_${userId}`;
}

interface PersistedState {
    profile: UserProfile | null;
    isDone: boolean;
}

function canUseStorage(): boolean {
    try {
        return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    } catch {
        return false;
    }
}

function loadFromStorage(userId: string): PersistedState {
    if (!canUseStorage()) return { profile: null, isDone: false };
    try {
        const raw = localStorage.getItem(storageKey(userId));
        const done = localStorage.getItem(storageDoneKey(userId));
        if (!raw) return { profile: null, isDone: false };
        const parsed = JSON.parse(raw) as UserProfile;
        return { profile: parsed, isDone: done === 'true' };
    } catch {
        return { profile: null, isDone: false };
    }
}

function saveToStorage(userId: string, profile: UserProfile | null, isDone: boolean): void {
    if (!canUseStorage()) return;
    try {
        if (profile) {
            localStorage.setItem(storageKey(userId), JSON.stringify(profile));
            localStorage.setItem(storageDoneKey(userId), String(isDone));
        } else {
            localStorage.removeItem(storageKey(userId));
            localStorage.removeItem(storageDoneKey(userId));
        }
    } catch {
        // localStorage may be full or unavailable — fail silently
    }
}

interface UseProfileState {
    /** The current persisted profile (null = not yet completed) */
    profile: UserProfile | null;
    /** Whether the chat intake was completed */
    isDone: boolean;
    /** Whether persisted profile state has been loaded from storage */
    hasLoaded: boolean;
    /** Call when chat intake completes */
    setProfile: (p: UserProfile) => void;
    /** Clear session (re-take the intake) */
    clearProfile: () => void;
}

export function useProfileState(userId: string): UseProfileState {
    const [state, setState] = useState<PersistedState>({ profile: null, isDone: false });
    const [hasLoaded, setHasLoaded] = useState(false);

    // Reload if the user changes (e.g. different account logged in)
    useEffect(() => {
        setState(loadFromStorage(userId));
        setHasLoaded(true);
    }, [userId]);

    // Sync to localStorage whenever state changes
    useEffect(() => {
        if (!hasLoaded) return;
        saveToStorage(userId, state.profile, state.isDone);
    }, [hasLoaded, userId, state]);

    const setProfile = useCallback((p: UserProfile) => {
        setState({ profile: p, isDone: true });
    }, []);

    const clearProfile = useCallback(() => {
        saveToStorage(userId, null, false);
        setState({ profile: null, isDone: false });
    }, [userId]);

    return {
        profile: state.profile,
        isDone: state.isDone,
        hasLoaded,
        setProfile,
        clearProfile,
    };
}
