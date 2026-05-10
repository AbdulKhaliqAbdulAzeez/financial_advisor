'use client';

import { useEffect } from 'react';
import { useProfile } from '@/contexts/ProfileContext';
import { PostIntakeChat } from '@/components/PostIntakeChat';
import { DEFAULT_PROFILE } from '@/lib/types';

export default function ChatClient() {
  const { profile, setProfile } = useProfile();

  useEffect(() => {
    if (!profile) {
      setProfile(DEFAULT_PROFILE);
    }
  }, [profile, setProfile]);

  if (!profile) return null;

  return <PostIntakeChat />;
}
