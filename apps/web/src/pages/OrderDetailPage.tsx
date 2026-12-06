import { Link, useParams } from 'react-router';
import { useState } from 'react';
import { useApi, useOrder, useOrderTimeline } from '@ktr/app-core';
import { useQueryClient } from '@tanstack/react-query';
import { PAYMENT_PLAN_LABELS, formatDateFr, formatXof, type TimelineEvent } from '@ktr/shared';
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  DeliveryBadge,
  ErrorState,
  OrderBadge,
  PageTitle,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

const ACTOR: Record<TimelineEvent['actor'], string> = {
  CUSTOMER: 'Vous',
  ADMIN: 'KTR AGRO',
  DELIVERY: 'Livreur',
  SYSTEM: 'Système',
};

export default function OrderDetailPage() {
  useDocumentTitle('Détail de la commande');
  const { id = '' } = useParams();
  const order = useOrder(id);
  const timeline = useOrderTimeline(id);
  const api = useApi();
  const qc = useQueryClient();
  const [msg, setMsg] = useState<string | null>(null);

  if (order.isLoading) return <Spinner />;
  if (order.error || !order.data) return <ErrorState error={order.error} />;
  const o = order.data;
  const payable = (o.status === 'PENDING_PAYMENT' || o.status === 'PARTIALLY_PAID') && o.balance > 0;

  const cancel = async () => {
    const res = await api.orders.requestCancellation(o.id, 'Demande du client');
    void qc.invalidateQueries({ queryKey: ['order', o.id] });
    void qc.invalidateQueries({ queryKey: ['order', o.id, 'timeline'] });
    setMsg(
      res.cancellationRequested ? "Demande d'annulation envoyée. L'administration va l'examiner." : null,
    );
  };

  return (
    <>
      <PageTitle
        title={`Commande ${o.reference}`}
        subtitle={`Passée le ${formatDateFr(o.createdAt, true)} · ${PAYMENT_PLAN_LABELS[o.paymentPlan]}`}
        actions={
          <div className="flex gap-2">
            <OrderBadge status={o.status} />
            <DeliveryBadge status={o.deliveryStatus} />
            {o.cancellationRequested && <Badge color="amber">Annulation demandée</Badge>}
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-semibold">Articles</h2>
          <ul className="divide-y text-sm">
            {o.lines.map((l) => (
              <li key={l.id} className="py-2">
                <div className="flex justify-between">
                  <span>
                    {l.quantity} × {l.label}
                  </span>
                  <span className="tabular-nums">{formatXof(l.lineTotal)}</span>
                </div>
                {l.composition && l.composition.length > 0 && (
                  <ul className="mt-1 list-inside list-disc text-xs text-neutral-500">
                    {l.composition.map((c, k) => (
                      <li key={k}>
                        {c.quantity} × {c.productName}
                        {c.variantLabel ? ` (${c.variantLabel})` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between">
              <dt>Sous-total</dt>
              <dd>{formatXof(o.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Livraison</dt>
              <dd>{o.deliveryFee ? formatXof(o.deliveryFee) : 'Offerte'}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Total</dt>
              <dd>{formatXof(o.total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Payé</dt>
              <dd>{formatXof(o.paidAmount)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt>Solde restant</dt>
              <dd>{formatXof(o.balance)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-neutral-500">
            Livraison : {o.address.recipientName}, {o.address.street}, {o.address.quarter},{' '}
            {o.address.commune}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {payable && (
              <ButtonLink href={`/paiement?commande=${o.id}`}>
                Payer{' '}
                {formatXof(
                  o.installments.find((i) => i.receivedAmount < i.expectedAmount)?.expectedAmount ??
                    o.balance,
                )}
              </ButtonLink>
            )}
            {o.status !== 'CANCELLED' && o.status !== 'COMPLETED' && !o.cancellationRequested && (
              <Button variant="secondary" onClick={() => void cancel()}>
                Demander l’annulation
              </Button>
            )}
            <ButtonLink variant="ghost" href="/compte/reclamations">
              Contacter le service client
            </ButtonLink>
          </div>
          {msg && (
            <p role="status" className="mt-2 text-sm text-green-700">
              {msg}
            </p>
          )}
        </Card>

        <div className="space-y-6">
          {o.installments.length > 0 && (
            <Card>
              <h2 className="mb-3 font-semibold">Échéancier</h2>
              <ul className="space-y-2 text-sm">
                {o.installments.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span>
                      Versement {i.number}
                      {i.dueDate ? ` · avant le ${formatDateFr(i.dueDate)}` : ''}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="tabular-nums">
                        {formatXof(i.receivedAmount)} / {formatXof(i.expectedAmount)}
                      </span>
                      <Badge color={i.status === 'PAID' ? 'green' : i.status === 'OVERDUE' ? 'red' : 'amber'}>
                        {i.status === 'PAID'
                          ? 'Payé'
                          : i.status === 'PARTIAL'
                            ? 'Partiel'
                            : i.status === 'OVERDUE'
                              ? 'En retard'
                              : 'À payer'}
                      </Badge>
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <h2 className="mb-3 font-semibold">Suivi</h2>
            {timeline.isLoading ? (
              <Spinner />
            ) : timeline.error ? (
              <ErrorState error={timeline.error} />
            ) : (
              <ol className="relative space-y-4 border-l-2 border-brand-200 pl-5">
                {timeline.data?.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[1.7rem] top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white" />
                    <p className="text-sm font-medium">{e.label}</p>
                    <p className="text-xs text-neutral-500">
                      {formatDateFr(e.at, true)} · {ACTOR[e.actor]}
                      {e.reason ? ` · ${e.reason}` : ''}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
      <p className="mt-6 text-sm">
        <Link to="/compte/commandes" className="text-brand-700 underline">
          ← Toutes mes commandes
        </Link>
      </p>
    </>
  );
}
