import { Suspense } from 'react';
import { PaymentInitiate } from './PaymentInitiate';
import { Spinner } from '@/components/ui';

export const metadata = { title: 'Paiement' };

export default function PaymentPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <PaymentInitiate />
    </Suspense>
  );
}
