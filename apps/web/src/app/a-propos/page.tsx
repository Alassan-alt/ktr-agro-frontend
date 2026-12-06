import { PageTitle } from '@/components/ui';

export const metadata = { title: 'À propos' };

export default function AboutPage() {
  return (
    <>
      <PageTitle title="À propos de KTR AGRO" />
      <div className="max-w-2xl space-y-3 text-neutral-700">
        <p>
          KTR AGRO commercialise des produits sous sa propre marque et des kits de produits de consommation
          courante, avec livraison à Abidjan.
        </p>
        <p className="text-sm text-neutral-500">
          Texte de présentation, valeurs et photos : à fournir par KTR AGRO (identité visuelle en cours de
          définition).
        </p>
      </div>
    </>
  );
}
