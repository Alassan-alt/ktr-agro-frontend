import { Outlet, ScrollRestoration } from 'react-router';
import { Header, Footer, DemoBanner } from '@/components/Chrome';

/** Gabarit commun du site (équivalent de app/layout.tsx de Next) : bandeau démo, en-tête, contenu, pied de page. */
export default function RootLayout() {
  return (
    <>
      <DemoBanner />
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <Footer />
      <ScrollRestoration />
    </>
  );
}
