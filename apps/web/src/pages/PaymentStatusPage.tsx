import { Link, useParams } from 'react-router';
import { usePayment } from '@ktr/app-core';
import { PAYMENT_PROVIDER_LABELS, PAYMENT_STATUS_LABELS } from '@ktr/shared';
import { AuthGuard } from '@/components/AuthGuard';
import { ButtonLink, Card, ErrorState, PageTitle, PaymentBadge, Price, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function PaymentStatusPage() {
  useDocumentTitle('Suivi du paiement');
  return (
    <AuthGuard>
      <Inner />
    </AuthGuard>
  );
}

function Inner() {
  const { id = '' } = useParams();
  const { data: p, error, isLoading } = usePayment(id);
  if (isLoading) return <Spinner />;
  if (error || !p) return <ErrorState error={error} />;

  const waiting = p.status === 'CREATED' || p.status === 'PENDING';
  const verifying = p.status === 'VERIFYING';
  const ok = p.status === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-xl">
      <PageTitle
        title={
          ok
            ? 'Paiement confirmé'
            : waiting
              ? 'En attente de votre validation'
              : verifying
                ? 'Paiement en cours de vérification'
                : 'Paiement non abouti'
        }
      />
      <Card className="space-y-4 text-center">
        <p className="text-5xl" aria-hidden>
          {ok ? '✅' : waiting ? '📱' : verifying ? '🔎' : '⚠️'}
        </p>
        <div className="flex items-center justify-center gap-2">
          <PaymentBadge status={p.status} />
          <span className="text-sm text-neutral-600">{PAYMENT_PROVIDER_LABELS[p.provider]}</span>
        </div>
        <Price amount={p.amount} className="text-3xl" />
        {waiting && (
          <p className="text-sm text-neutral-700" aria-live="polite">
            Validez le paiement sur votre téléphone ({PAYMENT_PROVIDER_LABELS[p.provider]}). Cette page se met
            à jour automatiquement.
          </p>
        )}
        {verifying && (
          <p className="text-sm text-neutral-700">
            Le résultat n’est pas encore confirmé par l’opérateur. <b>Ne relancez pas de paiement</b> : vous
            serez notifié et pourrez consulter le résultat dans votre compte.
          </p>
        )}
        {ok && (
          <p className="text-sm text-neutral-700">
            Merci ! Retrouvez le détail et le suivi dans votre commande.
          </p>
        )}
        {(p.status === 'FAILED' || p.status === 'EXPIRED' || p.status === 'CANCELLED') && (
          <p className="text-sm text-red-700">
            {p.failureReason ?? 'Le paiement n’a pas abouti.'} Aucun montant n’est compté tant que le serveur
            n’a pas confirmé la transaction.
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <ButtonLink href={`/compte/commandes/${p.orderId}`}>Voir ma commande</ButtonLink>
          {(p.status === 'FAILED' || p.status === 'EXPIRED' || p.status === 'CANCELLED') && (
            <ButtonLink variant="secondary" href={`/paiement?commande=${p.orderId}`}>
              Réessayer
            </ButtonLink>
          )}
          <ButtonLink variant="ghost" href="/compte/paiements">
            Mes paiements
          </ButtonLink>
        </div>
        <p className="text-xs text-neutral-500">
          Page interrompue ? Le résultat reste disponible dans{' '}
          <Link className="underline" to="/compte/paiements">
            Compte → Paiements
          </Link>
          .
        </p>
        {p.status === 'VERIFYING' && (
          <p className="text-xs text-neutral-400">{PAYMENT_STATUS_LABELS.VERIFYING}…</p>
        )}
      </Card>
    </div>
  );
}
