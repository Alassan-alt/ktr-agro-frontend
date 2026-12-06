import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi } from '@ktr/app-core';
import { formatXof } from '@ktr/shared';
import { Badge, Button, DataTable, ErrorBox, PageHeader, Spinner } from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function KitsPage() {
  useDocumentTitle('Kits');
  return (
    <SectionGuard section="kits">
      <Kits />
    </SectionGuard>
  );
}

function Kits() {
  const api = useApi();
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'kits', page],
    queryFn: () => api.admin.kits({ page, pageSize: 10 }),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.admin.deleteKit(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'kits'] }),
  });
  return (
    <>
      <PageHeader
        title="Kits"
        subtitle="Kits prédéfinis et kit personnalisable (éditeur de composition : à construire)"
        actions={
          <Button disabled title="À construire">
            + Nouveau kit
          </Button>
        }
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
            { header: 'Nom', cell: (k) => <b>{k.name}</b> },
            {
              header: 'Type',
              cell: (k) =>
                k.type === 'CUSTOM' ? <Badge color="blue">Personnalisable</Badge> : <Badge>Prédéfini</Badge>,
            },
            {
              header: 'Prix',
              cell: (k) =>
                `${k.type === 'CUSTOM' ? 'dès ' : ''}${formatXof(k.price)} (${k.pricingMode === 'FIXED' ? 'fixe' : 'calculé'})`,
            },
            {
              header: 'Composants',
              cell: (k) => (k.type === 'CUSTOM' ? 'riz + huile obligatoires' : k.components.length),
            },
            {
              header: 'Dispo',
              cell: (k) => (k.available ? <Badge color="green">Oui</Badge> : <Badge color="red">Non</Badge>),
            },
            {
              header: 'Actions',
              cell: (k) => (
                <Button
                  variant="danger"
                  onClick={() => {
                    if (confirm(`Supprimer « ${k.name} » ?`)) remove.mutate(k.id);
                  }}
                >
                  Supprimer
                </Button>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
