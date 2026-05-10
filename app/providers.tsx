'use client';

import { ProfileProvider } from '@/contexts/ProfileContext';

const PROFILE_USER_ID = 'guest';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ProfileProvider userId={PROFILE_USER_ID}>
      {children}
    </ProfileProvider>
  );
}
