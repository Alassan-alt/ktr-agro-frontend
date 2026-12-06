import { useState } from 'react';
import { useCreateTicket, useOrders, useTickets } from '@ktr/app-core';
import {
  TICKET_REASONS,
  TICKET_REASON_LABELS,
  TICKET_STATUS_LABELS,
  createTicketRequestSchema,
  formatDateFr,
} from '@ktr/shared';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Field,
  PageTitle,
  Select,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function TicketsPage() {
  useDocumentTitle('Mes réclamations');
  const tickets = useTickets();
  const orders = useOrders({ pageSize: 50 });
  const create = useCreateTicket();
  const [orderId, setOrderId] = useState('');
  const [reason, setReason] = useState<(typeof TICKET_REASONS)[number]>('ORDER_DELAY');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async () => {
    const parsed = createTicketRequestSchema.safeParse({ orderId: orderId || null, reason, description });
    if (!parsed.success)
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message])));
    setErrors({});
    await create.mutateAsync(parsed.data);
    setDescription('');
  };

  return (
    <>
      <PageTitle title="Réclamations" subtitle="Un souci avec une commande ? Écrivez-nous." />
      <Card className="mb-6 space-y-3">
        <Field label="Commande concernée (facultatif)">
          <Select value={orderId} onChange={(e) => setOrderId(e.target.value)}>
            <option value="">Aucune</option>
            {orders.data?.items.map((o) => (
              <option key={o.id} value={o.id}>
                {o.reference}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Motif">
          <Select value={reason} onChange={(e) => setReason(e.target.value as typeof reason)}>
            {TICKET_REASONS.map((r) => (
              <option key={r} value={r}>
                {TICKET_REASON_LABELS[r]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Description" error={errors['description']}>
          <textarea
            className="block min-h-28 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
          />
        </Field>
        {create.error && <ErrorState error={create.error} />}
        <Button onClick={() => void submit()} disabled={create.isPending}>
          Envoyer
        </Button>
        <p className="text-xs text-neutral-500">
          Pièces jointes (photos) : à prévoir avec le backend (upload) — voir docs/points-a-valider.md.
        </p>
      </Card>
      {tickets.isLoading ? (
        <Spinner />
      ) : tickets.data && tickets.data.items.length > 0 ? (
        <ul className="space-y-3">
          {tickets.data.items.map((t) => (
            <li key={t.id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {t.reference} · {TICKET_REASON_LABELS[t.reason]}
                </p>
                <Badge color={t.status === 'RESOLVED' || t.status === 'CLOSED' ? 'green' : 'amber'}>
                  {TICKET_STATUS_LABELS[t.status]}
                </Badge>
              </div>
              <p className="text-xs text-neutral-500">
                {formatDateFr(t.createdAt)}
                {t.orderReference ? ` · ${t.orderReference}` : ''}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {t.messages.map((m) => (
                  <li key={m.id}>
                    <b>{m.author === 'STAFF' ? 'KTR AGRO' : 'Vous'} :</b> {m.body}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucune réclamation" />
      )}
    </>
  );
}
