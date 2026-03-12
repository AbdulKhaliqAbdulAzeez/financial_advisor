import type { Metadata } from 'next';
import ChatClient from './ChatClient';

export const metadata: Metadata = {
  title: 'AI Advisor Chat — Wealthwise AI',
};

export default function ChatPage() {
  return <ChatClient />;
}
