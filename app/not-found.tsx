import type { Metadata } from 'next';
import { NotFoundPage } from '@/components/NotFoundPage';

export const metadata: Metadata = {
  title: 'Page Not Found — Wealthwise AI',
};

export default function NotFound() {
  return <NotFoundPage />;
}
