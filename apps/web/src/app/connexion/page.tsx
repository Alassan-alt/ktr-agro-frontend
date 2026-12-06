import { Suspense } from 'react';
import { LoginForm } from './LoginForm';
import { Spinner } from '@/components/ui';

export const metadata = { title: 'Connexion' };

export default function LoginPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <LoginForm />
    </Suspense>
  );
}
