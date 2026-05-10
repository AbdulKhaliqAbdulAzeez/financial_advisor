import type { Metadata } from 'next';
import { Suspense } from 'react';
import IntakeClient from './IntakeClient';
import Loading from '../../loading';

export const metadata: Metadata = {
  title: 'Financial Profile Intake — Wealthwise AI',
};

export default function IntakePage() {
  return (
    <Suspense fallback={<Loading />}>
      <IntakeClient />
    </Suspense>
  );
}
