'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/AuthGuard';

const LINKS = [
  ['/compte', 'Profil'],
  ['/compte/adresses', 'Adresses'],
  ['/compte/commandes', 'Commandes'],
  ['/compte/paiements', 'Paiements & soldes'],
  ['/compte/notifications', 'Notifications'],
  ['/compte/reclamations', 'Réclamations'],
] as const;

export default function AccountLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <AuthGuard>
      <div className="grid gap-6 md:grid-cols-[14rem_1fr]">
        <nav aria-label="Compte" className="flex gap-2 overflow-x-auto md:flex-col">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? 'page' : undefined}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${pathname === href ? 'bg-brand-600 text-white' : 'bg-white ring-1 ring-black/10 hover:bg-brand-50'}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </AuthGuard>
  );
}
