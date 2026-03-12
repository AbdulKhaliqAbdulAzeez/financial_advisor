import type { Metadata } from 'next';
import DashboardClient from './DashboardClient';

export const metadata: Metadata = {
  title: 'Your Financial Dashboard — Wealthwise AI',
};

export default function DashboardPage() {
  return <DashboardClient />;
}
