import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Wealthwise AI',
  description: 'Open the Wealthwise AI chat-first financial planning experience.',
};

export default function HomePage() {
  redirect('/chat');
}
