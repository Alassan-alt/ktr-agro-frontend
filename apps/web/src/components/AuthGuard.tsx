'use client';

import { useRouter, usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@ktr/app-core';
import { Spinner } from './ui';

/** Redirige vers /connexion si l'utilisateur n'est pas connecté (UI seulement : le serveur protège les données). */
export function AuthGuard({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (status === 'anonymous') router.replace(`/connexion?redirect=${encodeURIComponent(pathname)}`);
  }, [status, router, pathname]);
  if (status !== 'authenticated') return <Spinner />;
  return <>{children}</>;
}
