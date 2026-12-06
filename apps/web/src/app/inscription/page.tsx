import { Suspense } from 'react';
import { RegisterForm } from './RegisterForm';
import { Spinner } from '@/components/ui';

export const metadata = { title: 'Créer un compte' };

export default function RegisterPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RegisterForm />
    </Suspense>
  );
}
