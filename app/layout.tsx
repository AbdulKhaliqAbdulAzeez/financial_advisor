import type { Metadata } from 'next';
import { Providers } from './providers';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3002'),
  title: 'Wealthwise AI — Your Personal Financial Roadmap',
  description:
    'Wealthwise AI builds your personalised financial roadmap in minutes. Answer 31 smart questions, get Monte Carlo retirement projections, a debt payoff plan, and a 24/7 AI advisor.',
  openGraph: {
    type: 'website',
    title: 'Wealthwise AI — Your Personal Financial Roadmap',
    description:
      'Build your complete financial profile in minutes. Get AI-powered retirement projections, debt payoff timelines, and a personal AI advisor — all private in your browser.',
    images: ['/og-preview.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Wealthwise AI — Your Personal Financial Roadmap',
    description:
      '31 questions. Monte Carlo projections. AI advisor. All free, all private.',
    images: ['/og-preview.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/logo-192.webp', type: 'image/webp' },
    ],
    apple: '/logo.png',
  },
  other: {
    'theme-color': '#07080f',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main id="main-content">
          <Providers>{children}</Providers>
        </main>
      </body>
    </html>
  );
}
