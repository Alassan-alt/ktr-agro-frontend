'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth, useCart } from '@ktr/app-core';
import { appConfig } from '@/lib/config';

export function DemoBanner() {
  if (!appConfig.useMocks) return null;
  return (
    <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900">
      Mode démo : données simulées en mémoire (aucun backend). Compte client : <b>awa@example.ci</b> /{' '}
      <b>demo1234</b>
    </div>
  );
}

const NAV = [
  { href: '/catalogue', label: 'Catalogue' },
  { href: '/constructeur-de-kit', label: 'Composer mon kit' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
];

export function Header() {
  const { user, status, logout } = useAuth();
  const cart = useCart();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 border-b border-black/5 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-brand-700">
          KTR <span className="text-amber-600">AGRO</span>
        </Link>
        <nav aria-label="Navigation principale" className="hidden flex-1 gap-5 text-sm font-medium md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-brand-700">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm md:ml-0">
          {status === 'authenticated' && user ? (
            <>
              <Link href="/compte" className="hidden font-medium hover:text-brand-700 sm:inline">
                {user.name.split(' ')[0]}
              </Link>
              <button onClick={() => void logout()} className="text-neutral-600 hover:text-brand-700">
                Déconnexion
              </button>
            </>
          ) : (
            <Link href="/connexion" className="font-medium hover:text-brand-700">
              Connexion
            </Link>
          )}
          <Link
            href="/panier"
            className="relative rounded-lg bg-brand-600 px-3 py-2 font-semibold text-white hover:bg-brand-700"
          >
            Panier
            {cart.count > 0 && (
              <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-xs font-bold text-brand-700">
                {cart.count}
              </span>
            )}
          </Link>
          <button
            className="rounded-lg p-2 md:hidden"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t px-4 py-2 md:hidden" aria-label="Menu mobile">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="block py-2 font-medium"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

const LEGAL = [
  ['mentions-legales', 'Mentions légales'],
  ['confidentialite', 'Confidentialité'],
  ['cgu', 'CGU'],
  ['cgv', 'CGV'],
  ['livraison', 'Livraison'],
  ['cookies', 'Cookies'],
] as const;

export function Footer() {
  return (
    <footer className="mt-12 border-t border-black/5 bg-brand-900 text-brand-100">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div>
          <p className="text-lg font-bold text-white">KTR AGRO</p>
          <p className="mt-2 text-brand-200">Produits de marque et kits du quotidien. Livraison à Abidjan.</p>
        </div>
        <div>
          <p className="font-semibold text-white">Informations</p>
          <ul className="mt-2 space-y-1">
            <li>
              <Link href="/a-propos" className="hover:underline">
                À propos
              </Link>
            </li>
            <li>
              <Link href="/faq" className="hover:underline">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:underline">
                Contact
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-white">Légal</p>
          <ul className="mt-2 space-y-1">
            {LEGAL.map(([slug, label]) => (
              <li key={slug}>
                <Link href={`/legal/${slug}`} className="hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="border-t border-white/10 py-3 text-center text-xs text-brand-200">
        © KTR AGRO — Côte d’Ivoire. Prix en francs CFA (XOF).
      </p>
    </footer>
  );
}
