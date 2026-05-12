import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Financial Profile Intake — Wealthwise AI',
};

export default function IntakePage() {
  redirect('/chat');
}
