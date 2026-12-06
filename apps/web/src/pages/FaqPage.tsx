import { PageTitle } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const FAQ: [string, string][] = [
  [
    'Comment composer mon kit ?',
    'Dans « Composer mon kit », choisissez au moins un produit de la catégorie riz et un de la catégorie huile, puis ajoutez les produits de votre choix. Le prix est recalculé par le serveur à chaque modification.',
  ],
  [
    'Comment puis-je payer ?',
    'Par Mobile Money (Orange Money, Wave), en une fois ou en plusieurs fois selon les conditions en vigueur. Les opérateurs disponibles dépendent du prestataire de paiement retenu.',
  ],
  [
    'Quand ma commande est-elle préparée ?',
    'Par défaut, la préparation commence une fois le paiement intégral confirmé. Cette règle (et l’éventuel paiement à la livraison) est en cours d’arbitrage.',
  ],
  [
    'Où livrez-vous ?',
    'À Abidjan pour le lancement. La liste exacte des communes couvertes et les frais de livraison seront précisés.',
  ],
  [
    'Mon paiement est « en cours de vérification », que faire ?',
    'Ne payez pas une seconde fois. Le résultat est confirmé par l’opérateur ; vous serez notifié et vous le retrouverez dans Compte → Paiements.',
  ],
  [
    'Puis-je annuler ma commande ?',
    'Vous pouvez envoyer une demande d’annulation depuis le détail de la commande. L’administration l’examine selon l’état de la préparation et des paiements.',
  ],
];

export default function FaqPage() {
  useDocumentTitle('FAQ');
  return (
    <>
      <PageTitle title="Questions fréquentes" />
      <div className="space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
            <summary className="cursor-pointer font-semibold">{q}</summary>
            <p className="mt-2 text-sm text-neutral-700">{a}</p>
          </details>
        ))}
      </div>
      <p className="mt-6 text-xs text-neutral-500">
        Contenu provisoire : à relire et compléter par KTR AGRO.
      </p>
    </>
  );
}
