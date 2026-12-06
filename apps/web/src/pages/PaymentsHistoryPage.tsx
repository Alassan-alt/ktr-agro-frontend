import { Link } from 'react-router';
import { useOrders, usePaymentHistory } from '@ktr/app-core';
import { PAYMENT_PROVIDER_LABELS, formatDateFr, formatXof } from '@ktr/shared';
import { Card, EmptyState, ErrorState, PageTitle, PaymentBadge, Price, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function PaymentsHistoryPage() {
  useDocumentTitle('Mes paiements et soldes');
  const payments = usePaymentHistory();
  const orders = useOrders({ pageSize: 50 });
  if (payments.isLoading || orders.isLoading) return <Spinner />;
  if (payments.error) return <ErrorState error={payments.error} />;

  const due = (orders.data?.items ?? []).filter(
    (o) => o.balance > 0 && !['CANCELLED', 'DRAFT'].includes(o.status),
  );
  const totalDue = due.reduce((s, o) => s + o.balance, 0);

  return (
    <>
      <PageTitle title="Paiements & soldes" />
      <Card className="mb-6">
        <h2 className="font-semibold">Solde restant à régler</h2>
        <p className="mt-1 text-2xl">
          <Price amount={totalDue} />
        </p>
        {due.length > 0 && (
          <ul className="mt-3 space-y-1 text-sm">
            {due.map((o) => (
              <li key={o.id} className="flex justify-between">
                <Link className="text-brand-700 underline" to={`/compte/commandes/${o.id}`}>
                  {o.reference}
                </Link>
                <span>{formatXof(o.balance)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <h2 className="mb-2 font-semibold">Historique</h2>
      {payments.data && payments.data.items.length > 0 ? (
        <ul className="space-y-2">
          {payments.data.items.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-sm shadow-sm ring-1 ring-black/5"
            >
              <div>
                <p className="font-medium">
                  {PAYMENT_PROVIDER_LABELS[p.provider]} · {formatXof(p.amount)}
                </p>
                <p className="text-xs text-neutral-500">
                  {formatDateFr(p.createdAt, true)} · {p.orderReference ?? p.orderId}
                  {p.externalReference ? ` · réf. ${p.externalReference}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <PaymentBadge status={p.status} />
                <Link className="text-brand-700 underline" to={`/paiement/${p.id}`}>
                  Détail
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucun paiement" />
      )}
    </>
  );
}
