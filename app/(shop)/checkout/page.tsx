import type { Metadata } from 'next';
import { contractDays, minLeadDays } from '@/lib/db';
import { addDays, todayWIB } from '@/lib/format';
import CheckoutForm from './CheckoutForm';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };

export default function CheckoutPage() {
  return <CheckoutForm minDate={addDays(todayWIB(), minLeadDays())} contractDays={contractDays()} />;
}
