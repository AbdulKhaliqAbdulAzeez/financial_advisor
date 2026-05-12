'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '@/contexts/ProfileContext';
import { ChatIntake } from '@/components/ChatIntake';
import Loading from '../../loading';

export default function IntakeClient() {
  const { profile, isDone, hasLoaded } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (hasLoaded && isDone && profile) {
      router.replace('/chat');
    }
  }, [hasLoaded, isDone, profile, router]);

  if (!hasLoaded || (isDone && profile)) return <Loading />;

  return <ChatIntake />;
}
