'use client';

import { useProfile } from '@/contexts/ProfileContext';
import { ChatLandingPage } from '@/components/ChatLandingPage';
import Loading from '../../loading';

export default function ChatClient() {
  const { hasLoaded } = useProfile();

  if (!hasLoaded) return <Loading />;

  return <ChatLandingPage />;
}
