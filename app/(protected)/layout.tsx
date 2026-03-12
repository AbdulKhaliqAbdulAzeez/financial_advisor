// ============================================================
//  app/(protected)/layout.tsx — Auth guard + ProfileProvider
//  Redirects unauthenticated users to /login and provides
//  ProfileContext to all protected child routes.
// ============================================================
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ProfileProvider } from '@/contexts/ProfileContext';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, isAuthLoading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // Wait for the NextAuth session to resolve before deciding to redirect.
    // Without this guard, the redirect fires during the 'loading' phase and
    // bounces OAuth users to /login before their session is confirmed.
    if (!isAuthLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isAuthLoading, router]);

  // Render nothing while auth is resolving (avoids flash of wrong content)
  if (isAuthLoading || !isAuthenticated || !user) {
    return null;
  }

  return (
    <ProfileProvider userId={user.id}>
      {children}
    </ProfileProvider>
  );
}
