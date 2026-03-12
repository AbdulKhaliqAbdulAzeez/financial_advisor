'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useProfile } from '@/contexts/ProfileContext';

/**
 * Lazy-load DashboardV2Root with SSR disabled.
 * The V2 dashboard depends entirely on client-side state (AuthContext reads
 * localStorage, ProfileContext derives from it). Disabling SSR prevents a
 * hydration mismatch where the server renders `null` (no auth) while the
 * client renders the full V2 shell.
 */
const DashboardV2Root = dynamic(
  () =>
    import('@/components/dashboard-v2/DashboardV2Root').then((m) => ({
      default: m.DashboardV2Root,
    })),
  { ssr: false },
);

export default function DashboardClient() {
  const { profile } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (!profile) {
      router.replace('/intake');
    }
  }, [profile, router]);

  if (!profile) return null;

  return <DashboardV2Root />;
}
