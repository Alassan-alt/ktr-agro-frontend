import { useEffect, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth } from '@ktr/app-core';
import { Spinner } from './ui';

/** Redirige vers /connexion si l'utilisateur n'est pas connecté (UI seulement : le serveur protège les données). */
export function AuthGuard({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (status === 'anonymous')
      void navigate(`/connexion?redirect=${encodeURIComponent(pathname)}`, { replace: true });
  }, [status, navigate, pathname]);
  if (status !== 'authenticated') return <Spinner />;
  return <>{children}</>;
}
