'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '@/contexts/ProfileContext';
import { ChatIntake } from '@/components/ChatIntake';

export default function IntakeClient() {
  const { profile, isDone } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (isDone && profile) {
      router.replace('/dashboard');
    }
  }, [isDone, profile, router]);

  if (isDone && profile) return null;

  return <ChatIntake />;
}
