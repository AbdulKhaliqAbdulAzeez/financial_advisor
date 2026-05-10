import type { Metadata } from 'next';
import { Suspense } from 'react';
import ChatClient from './ChatClient';
import Loading from '../../loading';

export const metadata: Metadata = {
  title: 'Chat — Wealthwise AI',
};

export default function ChatPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ChatClient />
    </Suspense>
  );
}
