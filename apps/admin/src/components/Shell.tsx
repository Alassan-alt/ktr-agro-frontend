'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useAuth } from '@ktr/app-core';
import {
  ADMIN_SECTION_LABELS,
  ROLE_LABELS,
  canAccessSection,
  isStaff,
  sectionsForRole,
  type AdminSection,
} from '@ktr/shared';
import { Spinner } from './ui';
import { appConfig } from '@/lib/config';

export const SECTION_HREF: Record<AdminSection, string> = {
  dashboard: '/',
  products: '/produits',
  kits: '/kits',
  orders: '/commandes',
  stocks: '/stocks',
  deliveries: '/livraisons',
  payments: '/paiements',
  tickets: '/reclamations',
  users: '/utilisateurs',
};

/**
 * Coquille du back-office : garde de session + navigation filtrée par rôle.
 * ATTENTION : masquer un menu n'est PAS une protection — chaque endpoint /admin/* doit vérifier les droits côté serveur (CDC §13.5).
 */
export function Shell({ children }: { children: ReactNode }) {
  const { user, status, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isLogin = pathname === '/login';

  useEffect(() => {
    if (status === 'anonymous' && !isLogin) router.replace('/login');
  }, [status, isLogin, router]);

  if (isLogin) return <>{children}</>;
  if (status !== 'authenticated' || !user)
    return (
      <div className="p-8">
        <Spinner />
      </div>
    );

  if (!isStaff(user.role)) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <p className="text-lg font-semibold">Accès réservé au personnel KTR AGRO</p>
        <button className="mt-4 underline" onClick={() => void logout()}>
          Se déconnecter
        </button>
      </div>
    );
  }

  const sections = sectionsForRole(user.role);
  return (
    <div className="grid min-h-screen md:grid-cols-[15rem_1fr]">
      <aside className="bg-slate-900 p-4 text-slate-100">
        <p className="text-lg font-bold">
          KTR AGRO <span className="text-xs font-normal text-slate-400">back-office</span>
        </p>
        {appConfig.useMocks && (
          <p className="mt-1 rounded bg-amber-200 px-2 py-0.5 text-xs text-amber-900">Mode démo (mocks)</p>
        )}
        <nav aria-label="Administration" className="mt-6 space-y-1">
          {sections.map((s) => {
            const href = SECTION_HREF[s];
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={s}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`block rounded-md px-3 py-2 text-sm ${active ? 'bg-slate-700 font-semibold' : 'hover:bg-slate-800'}`}
              >
                {ADMIN_SECTION_LABELS[s]}
              </Link>
            );
          })}
        </nav>
        <div className="mt-8 border-t border-slate-700 pt-4 text-sm">
          <p className="font-medium">{user.name}</p>
          <p className="text-xs text-slate-400">{ROLE_LABELS[user.role]}</p>
          <button className="mt-2 text-xs underline" onClick={() => void logout()}>
            Déconnexion
          </button>
        </div>
      </aside>
      <main className="p-6">{children}</main>
    </div>
  );
}

/** Affiche « accès refusé » si le rôle n'a pas la section (masquage d'interface uniquement). */
export function SectionGuard({ section, children }: { section: AdminSection; children: ReactNode }) {
  const { user } = useAuth();
  if (!canAccessSection(user?.role, section)) {
    return (
      <div className="rounded-lg bg-white p-6 ring-1 ring-slate-200">
        <p className="font-semibold">Accès refusé</p>
        <p className="text-sm text-slate-600">
          Votre rôle ne donne pas accès à « {ADMIN_SECTION_LABELS[section]} ». Le serveur applique aussi cette
          règle.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
