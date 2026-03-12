'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '@/contexts/ProfileContext';
import { PostIntakeChat } from '@/components/PostIntakeChat';

export default function ChatClient() {
  const { profile } = useProfile();
  const router = useRouter();

  useEffect(() => {
    if (!profile) {
      router.replace('/intake');
    }
  }, [profile, router]);

  if (!profile) return null;

  return <PostIntakeChat />;
}
