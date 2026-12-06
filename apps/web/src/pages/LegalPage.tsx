import { useParams } from 'react-router';
import { PageTitle } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';
import NotFoundPage from './NotFoundPage';

const PAGES: Record<string, { title: string; intro: string }> = {
  'mentions-legales': {
    title: 'Mentions légales',
    intro: 'Éditeur du site, hébergeur, directeur de la publication, contact.',
  },
  confidentialite: {
    title: 'Politique de confidentialité',
    intro:
      'Données collectées, finalités, durées de conservation, droits des personnes, contact du responsable.',
  },
  cgu: {
    title: "Conditions générales d'utilisation",
    intro: 'Règles d’utilisation du site et de l’application, compte client, responsabilités.',
  },
  cgv: {
    title: 'Conditions générales de vente',
    intro:
      'Prix, commande, paiement comptant et par tranches, livraison, annulation, remboursement, réclamations.',
  },
  livraison: {
    title: 'Livraison',
    intro: 'Zone (Abidjan), délais, frais, preuve de livraison, échec de livraison et nouvelle tentative.',
  },
  cookies: { title: 'Cookies', intro: 'Cookies et traceurs utilisés, finalités, gestion du consentement.' },
};

export default function LegalPage() {
  const { slug = '' } = useParams();
  const page = PAGES[slug];
  useDocumentTitle(page?.title);
  if (!page) return <NotFoundPage />;
  return (
    <>
      <PageTitle title={page.title} />
      <div className="max-w-2xl space-y-3">
        <p className="text-neutral-700">{page.intro}</p>
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          Texte juridique à rédiger / faire valider par KTR AGRO et, si nécessaire, par un professionnel en
          Côte d’Ivoire (cahier des charges §19.3).
        </p>
      </div>
    </>
  );
}
