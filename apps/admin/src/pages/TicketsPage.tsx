import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi } from '@ktr/app-core';
import {
  TICKET_REASON_LABELS,
  TICKET_STATUSES,
  TICKET_STATUS_LABELS,
  formatDateFr,
  type TicketStatus,
} from '@ktr/shared';
import { Button, Card, ErrorBox, Input, PageHeader, Select, Spinner } from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function TicketsPage() {
  useDocumentTitle('Réclamations');
  return (
    <SectionGuard section="tickets">
      <Tickets />
    </SectionGuard>
  );
}

function Tickets() {
  const api = useApi();
  const qc = useQueryClient();
  const [reply, setReply] = useState<Record<string, string>>({});
  const list = useQuery({
    queryKey: ['admin', 'tickets'],
    queryFn: () => api.admin.tickets({ pageSize: 50 }),
  });
  const update = useMutation({
    mutationFn: (v: { id: string; status?: TicketStatus; reply?: string }) =>
      api.admin.updateTicket(v.id, {
        ...(v.status ? { status: v.status } : {}),
        ...(v.reply ? { reply: v.reply } : {}),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'tickets'] }),
  });
  return (
    <>
      <PageHeader title="Réclamations" subtitle="Réponses, demandes d’informations et clôture" />
      {update.error && <ErrorBox error={update.error} />}
      {list.isLoading ? (
        <Spinner />
      ) : list.error ? (
        <ErrorBox error={list.error} />
      ) : (
        <div className="space-y-3">
          {list.data?.items.map((t) => (
            <Card key={t.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {t.reference} · {TICKET_REASON_LABELS[t.reason]} · {t.customerName}
                </p>
                <Select
                  aria-label={`Statut ${t.reference}`}
                  className="w-52"
                  value={t.status}
                  onChange={(e) => update.mutate({ id: t.id, status: e.target.value as TicketStatus })}
                >
                  {TICKET_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {TICKET_STATUS_LABELS[s]}
                    </option>
                  ))}
                </Select>
              </div>
              <p className="text-xs text-slate-500">
                {formatDateFr(t.createdAt)}
                {t.orderReference ? ` · ${t.orderReference}` : ''}
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                {t.messages.map((m) => (
                  <li key={m.id}>
                    <b>{m.author === 'STAFF' ? 'Équipe' : 'Client'} :</b> {m.body}
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex gap-2">
                <Input
                  placeholder="Répondre au client…"
                  value={reply[t.id] ?? ''}
                  onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })}
                />
                <Button
                  disabled={!reply[t.id]}
                  onClick={() => {
                    update.mutate({ id: t.id, reply: reply[t.id] ?? '' });
                    setReply({ ...reply, [t.id]: '' });
                  }}
                >
                  Répondre
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
