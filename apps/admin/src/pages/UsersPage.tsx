import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useApi, useAuth } from '@ktr/app-core';
import { Badge, DataTable, ErrorBox, PageHeader, Select, Spinner, Button } from '@/components/ui';
import { ROLES, ROLE_LABELS, type Role } from '@ktr/shared';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function UsersPage() {
  useDocumentTitle('Utilisateurs');
  return (
    <SectionGuard section="users">
      <Users />
    </SectionGuard>
  );
}

function Users() {
  const api = useApi();
  const qc = useQueryClient();
  const { user: me } = useAuth();
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'users', page],
    queryFn: () => api.admin.users({ page, pageSize: 10 }),
  });
  const update = useMutation({
    mutationFn: (v: { id: string; role?: Role; status?: 'ACTIVE' | 'DISABLED' }) =>
      api.admin.updateUser(v.id, {
        ...(v.role ? { role: v.role } : {}),
        ...(v.status ? { status: v.status } : {}),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin', 'users'] }),
  });
  return (
    <>
      <PageHeader
        title="Utilisateurs & rôles"
        subtitle="Création de comptes du personnel, révocation de sessions et journal d’audit : à construire"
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
            { header: 'Nom', cell: (u) => <b>{u.name}</b> },
            { header: 'Contact', cell: (u) => u.email ?? u.phone ?? '—' },
            {
              header: 'Rôle',
              cell: (u) => (
                <Select
                  aria-label={`Rôle ${u.name}`}
                  value={u.role}
                  disabled={u.id === me?.id}
                  onChange={(e) => update.mutate({ id: u.id, role: e.target.value as Role })}
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </Select>
              ),
            },
            {
              header: 'Statut',
              cell: (u) =>
                u.status === 'ACTIVE' ? (
                  <Badge color="green">Actif</Badge>
                ) : (
                  <Badge color="red">Désactivé</Badge>
                ),
            },
            {
              header: 'Actions',
              cell: (u) => (
                <Button
                  variant="secondary"
                  disabled={u.id === me?.id}
                  onClick={() =>
                    update.mutate({ id: u.id, status: u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })
                  }
                >
                  {u.status === 'ACTIVE' ? 'Désactiver' : 'Réactiver'}
                </Button>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
