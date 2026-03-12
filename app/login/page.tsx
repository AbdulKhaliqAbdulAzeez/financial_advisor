import type { Metadata } from 'next';
import LoginClient from './LoginClient';

export const metadata: Metadata = {
  title: 'Log In — Wealthwise AI',
};

export default function Page() {
  return <LoginClient />;
}
