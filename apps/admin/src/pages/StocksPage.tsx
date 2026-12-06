import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi } from '@ktr/app-core';
import { Badge, Button, DataTable, ErrorBox, Input, PageHeader, Spinner } from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function StocksPage() {
  useDocumentTitle('Stocks');
  return (
    <SectionGuard section="stocks">
      <Stocks />
    </SectionGuard>
  );
}

function Stocks() {
  const api = useApi();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [qty, setQty] = useState<Record<string, string>>({});
  const list = useQuery({
    queryKey: ['admin', 'stocks', page],
    queryFn: () => api.admin.stocks({ page, pageSize: 12 }),
  });
  const move = useMutation({
    mutationFn: (v: { productId: string; type: 'IN' | 'OUT'; quantity: number }) =>
      api.admin.createStockMovement({
        ...v,
        reason: v.type === 'IN' ? 'Entrée de stock' : 'Sortie de stock',
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'stocks'] }),
  });
  return (
    <>
      <PageHeader
        title="Stocks"
        subtitle="Entrées, sorties, seuils d’alerte (inventaires et historique des mouvements : à construire)"
      />
      {move.error && <ErrorBox error={move.error} />}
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
            { header: 'SKU', cell: (s) => s.sku },
            { header: 'Produit', cell: (s) => <b>{s.name}</b> },
            { header: 'Quantité', cell: (s) => s.quantity, className: 'tabular-nums' },
            { header: 'Réservé', cell: (s) => s.reserved, className: 'tabular-nums' },
            {
              header: 'Alerte',
              cell: (s) =>
                s.quantity <= s.alertThreshold ? (
                  <Badge color="red">Stock bas (≤ {s.alertThreshold})</Badge>
                ) : (
                  <Badge color="green">OK</Badge>
                ),
            },
            {
              header: 'Mouvement',
              cell: (s) => (
                <span className="flex items-center gap-2">
                  <Input
                    aria-label={`Quantité ${s.name}`}
                    type="number"
                    min={1}
                    className="w-20"
                    value={qty[s.productId] ?? ''}
                    onChange={(e) => setQty({ ...qty, [s.productId]: e.target.value })}
                  />
                  <Button
                    variant="secondary"
                    disabled={!Number(qty[s.productId])}
                    onClick={() =>
                      move.mutate({ productId: s.productId, type: 'IN', quantity: Number(qty[s.productId]) })
                    }
                  >
                    + Entrée
                  </Button>
                  <Button
                    variant="secondary"
                    disabled={!Number(qty[s.productId])}
                    onClick={() =>
                      move.mutate({ productId: s.productId, type: 'OUT', quantity: Number(qty[s.productId]) })
                    }
                  >
                    − Sortie
                  </Button>
                </span>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
