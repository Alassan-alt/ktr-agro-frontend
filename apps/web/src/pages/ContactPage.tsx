import { Link } from 'react-router';
import { Card, PageTitle } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function ContactPage() {
  useDocumentTitle('Contact');
  return (
    <>
      <PageTitle title="Nous contacter" subtitle="Service client KTR AGRO" />
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Coordonnées</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              📞 Téléphone : <i>[à fournir par KTR AGRO]</i>
            </li>
            <li>
              ✉️ E-mail : <i>[à fournir par KTR AGRO]</i>
            </li>
            <li>
              🕒 Horaires : <i>[à fournir par KTR AGRO]</i>
            </li>
            <li>📍 Zone de livraison : Abidjan (communes à confirmer)</li>
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">Une question sur une commande ?</h2>
          <p className="mt-2 text-sm text-neutral-700">
            Connectez-vous et ouvrez une réclamation : elle sera liée à votre commande et suivie par notre
            équipe.
          </p>
          <Link
            to="/compte/reclamations"
            className="mt-3 inline-block font-semibold text-brand-700 underline"
          >
            Ouvrir une réclamation →
          </Link>
          <p className="mt-4 text-xs text-neutral-500">
            Formulaire de contact public (visiteurs) : endpoint à définir avec le backend (POST /contact).
          </p>
        </Card>
      </div>
    </>
  );
}
