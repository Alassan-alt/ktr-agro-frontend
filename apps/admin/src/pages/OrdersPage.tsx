import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi } from '@ktr/app-core';
import { ORDER_STATUSES, ORDER_STATUS_LABELS, formatDateFr, formatXof, type OrderStatus } from '@ktr/shared';
import {
  DataTable,
  DeliveryBadge,
  ErrorBox,
  Input,
  PageHeader,
  PaymentBadge,
  Select,
  Spinner,
} from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function OrdersPage() {
  useDocumentTitle('Commandes');
  return (
    <SectionGuard section="orders">
      <Orders />
    </SectionGuard>
  );
}

function Orders() {
  const api = useApi();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const list = useQuery({
    queryKey: ['admin', 'orders', page, status, q],
    queryFn: () =>
      api.admin.orders({ page, pageSize: 10, q, ...(status ? { status: status as OrderStatus } : {}) }),
  });
  const update = useMutation({
    mutationFn: (v: { id: string; status: OrderStatus }) => api.admin.updateOrderStatus(v.id, v.status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
  });
  return (
    <>
      <PageHeader
        title="Commandes"
        subtitle="Statuts commande, paiement et livraison indépendants (CDC §9)"
      />
      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-60">
          <Input
            type="search"
            placeholder="Référence ou client"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-60">
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tous les statuts</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {ORDER_STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
        </div>
      </div>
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
            { header: 'Référence', cell: (o) => <b>{o.reference}</b> },
            { header: 'Client', cell: (o) => o.customerName },
            { header: 'Date', cell: (o) => formatDateFr(o.createdAt) },
            { header: 'Total', cell: (o) => formatXof(o.total), className: 'tabular-nums' },
            { header: 'Solde', cell: (o) => formatXof(o.balance), className: 'tabular-nums' },
            {
              header: 'Paiement',
              cell: (o) => (o.paymentStatus ? <PaymentBadge status={o.paymentStatus} /> : '—'),
            },
            { header: 'Livraison', cell: (o) => <DeliveryBadge status={o.deliveryStatus} /> },
            {
              header: 'Statut',
              cell: (o) => (
                <Select
                  aria-label={`Statut ${o.reference}`}
                  value={o.status}
                  onChange={(e) => update.mutate({ id: o.id, status: e.target.value as OrderStatus })}
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABELS[s]}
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
