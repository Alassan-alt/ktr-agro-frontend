import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import { Providers } from '@/components/Providers';
import { Header, Footer, DemoBanner } from '@/components/Chrome';

export const metadata: Metadata = {
  title: { default: 'KTR AGRO — Produits et kits du quotidien', template: '%s · KTR AGRO' },
  description:
    'Commandez vos produits de consommation courante et composez vos kits (riz, huile…) avec livraison à Abidjan.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#3b7d20' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <Providers>
          <DemoBanner />
          <Header />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
