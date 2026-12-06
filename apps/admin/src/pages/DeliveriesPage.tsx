import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi } from '@ktr/app-core';
import {
  DELIVERY_STATUSES,
  DELIVERY_STATUS_LABELS,
  formatDateFr,
  formatXof,
  type DeliveryStatus,
} from '@ktr/shared';
import { DataTable, ErrorBox, PageHeader, Select, Spinner } from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function DeliveriesPage() {
  useDocumentTitle('Livraisons');
  return (
    <SectionGuard section="deliveries">
      <Deliveries />
    </SectionGuard>
  );
}

function Deliveries() {
  const api = useApi();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'deliveries', page],
    queryFn: () => api.admin.deliveries({ page, pageSize: 10 }),
  });
  const update = useMutation({
    mutationFn: (v: { id: string; status: DeliveryStatus }) =>
      api.admin.updateDelivery(v.id, { status: v.status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'deliveries'] }),
  });
  return (
    <>
      <PageHeader
        title="Livraisons"
        subtitle="Affectation d’agents, preuve de livraison et échecs : à construire"
      />
      {update.error && <ErrorBox error={update.error} />}
      {list.isLoading ? (
        <Spinner />
      ) : list.error ? (
        <ErrorBox error={list.error} />
      ) : (
        <DataTable
          rows={list.data?.items ?? []}
          pagination={list.data?.pagination}
          onPage={setPage}
          columns={[
            { header: 'Commande', cell: (d) => <b>{d.orderReference}</b> },
            { header: 'Commune', cell: (d) => d.commune },
            { header: 'Agent', cell: (d) => d.agentName ?? '—' },
            { header: 'Frais', cell: (d) => formatXof(d.fee) },
            { header: 'Planifiée', cell: (d) => (d.scheduledAt ? formatDateFr(d.scheduledAt) : '—') },
            {
              header: 'Statut',
              cell: (d) => (
                <Select
                  aria-label={`Statut ${d.orderReference}`}
                  value={d.status}
                  onChange={(e) => update.mutate({ id: d.id, status: e.target.value as DeliveryStatus })}
                >
                  {DELIVERY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {DELIVERY_STATUS_LABELS[s]}
                    </option>
                  ))}
                </Select>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
