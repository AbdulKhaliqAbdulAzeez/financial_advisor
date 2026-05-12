// ============================================================
//  ProfileContext.tsx — Profile state context for protected routes
//  Replaces the prop-drilling from App.tsx's useProfileState
// ============================================================
'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useProfileState } from '../hooks/useProfileState';
import type { UserProfile } from '../lib/types';

interface ProfileContextValue {
  /** Current persisted profile (null = not yet completed) */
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

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({
  userId,
  children,
}: {
  userId: string;
  children: ReactNode;
}) {
  const { profile, isDone, hasLoaded, setProfile, clearProfile } = useProfileState(userId);

  return (
    <ProfileContext.Provider value={{ profile, isDone, hasLoaded, setProfile, clearProfile }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile(): ProfileContextValue {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
