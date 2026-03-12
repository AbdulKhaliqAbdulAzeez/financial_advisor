// ============================================================
//  app/providers.tsx — Client-side context providers
//  Wraps children in SessionProvider (NextAuth) + AuthProvider
// ============================================================
'use client';

import { SessionProvider } from 'next-auth/react';
import { AuthProvider } from '@/contexts/AuthContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthProvider>{children}</AuthProvider>
    </SessionProvider>
  );
}
