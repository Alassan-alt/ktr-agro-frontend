import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi } from '@ktr/app-core';
import { PAYMENT_PROVIDER_LABELS, formatDateFr, formatXof } from '@ktr/shared';
import { DataTable, ErrorBox, PageHeader, PaymentBadge, Spinner } from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function PaymentsPage() {
  useDocumentTitle('Paiements');
  return (
    <SectionGuard section="payments">
      <Payments />
    </SectionGuard>
  );
}

function Payments() {
  const api = useApi();
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'payments', page],
    queryFn: () => api.admin.payments({ page, pageSize: 10 }),
  });
  return (
    <>
      <PageHeader
        title="Paiements"
        subtitle="Lecture seule. Rapprochement, écarts, remboursements et exports CSV/XLSX : à construire (validation manuelle auditée)"
      />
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
            { header: 'Date', cell: (p) => formatDateFr(p.createdAt, true) },
            { header: 'Commande', cell: (p) => <b>{p.orderReference ?? p.orderId}</b> },
            { header: 'Opérateur', cell: (p) => PAYMENT_PROVIDER_LABELS[p.provider] },
            { header: 'Montant', cell: (p) => formatXof(p.amount), className: 'tabular-nums' },
            { header: 'Réf. externe', cell: (p) => p.externalReference ?? '—' },
            { header: 'Statut', cell: (p) => <PaymentBadge status={p.status} /> },
          ]}
        />
      )}
    </>
  );
}
