import { useQuery } from '@tanstack/react-query';
import { useApi } from '@ktr/app-core';
import { ORDER_STATUSES, ORDER_STATUS_LABELS, formatXof } from '@ktr/shared';
import { Card, ErrorBox, PageHeader, Spinner } from '@/components/ui';
import { SectionGuard } from '@/components/Shell';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function DashboardPage() {
  useDocumentTitle('Tableau de bord');
  return (
    <SectionGuard section="dashboard">
      <Dashboard />
    </SectionGuard>
  );
}

function Dashboard() {
  const api = useApi();
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: () => api.admin.dashboard(),
  });
  if (isLoading) return <Spinner />;
  if (error || !data) return <ErrorBox error={error} />;
  const kpis: [string, string][] = [
    ['Encaissements confirmés', formatXof(data.revenueConfirmed)],
    ['Soldes à recouvrer', formatXof(data.outstandingBalance)],
    ['Produits en stock bas', String(data.lowStockCount)],
    ['Réclamations ouvertes', String(data.openTickets)],
  ];
  return (
    <>
      <PageHeader
        title="Tableau de bord"
        subtitle="Indicateurs calculés par le serveur (périodes et filtres à ajouter)"
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(([k, v]) => (
          <Card key={k}>
            <p className="text-xs uppercase text-slate-500">{k}</p>
            <p className="mt-1 text-2xl font-bold">{v}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 font-semibold">Commandes par statut</h2>
          <ul className="space-y-1 text-sm">
            {ORDER_STATUSES.map((s) => (
              <li key={s} className="flex justify-between">
                <span>{ORDER_STATUS_LABELS[s]}</span>
                <b>{data.ordersByStatus[s] ?? 0}</b>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">Articles les plus vendus</h2>
          <ol className="space-y-1 text-sm">
            {data.topProducts.map((p) => (
              <li key={p.name} className="flex justify-between">
                <span>{p.name}</span>
                <b>{p.quantity}</b>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}
