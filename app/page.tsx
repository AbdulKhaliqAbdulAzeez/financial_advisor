// ============================================================
//  app/page.tsx — Landing page (Server wrapper)
//  Metadata lives here for SEO; the full interactive landing
//  page is a client component with Framer Motion animations.
// ============================================================

import type { Metadata } from 'next';
import LandingPage from '@/components/LandingPage';

export const metadata: Metadata = {
  title: 'Wealthwise AI — Your Personal Financial Roadmap',
  description:
    'Build your complete financial profile in minutes. Get AI-powered retirement projections, debt payoff timelines, and a personal AI advisor — all private in your browser.',
};

export default function Page() {
  return <LandingPage />;
}
