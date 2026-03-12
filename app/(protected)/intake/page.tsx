import type { Metadata } from 'next';
import IntakeClient from './IntakeClient';

export const metadata: Metadata = {
  title: 'Financial Profile Setup — Wealthwise AI',
};

export default function IntakePage() {
  return <IntakeClient />;
}
