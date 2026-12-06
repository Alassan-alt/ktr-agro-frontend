import { Link } from 'react-router';
import { useState } from 'react';
import { useOrders } from '@ktr/app-core';
import { formatDateFr, formatXof } from '@ktr/shared';
import {
  DeliveryBadge,
  EmptyState,
  ErrorState,
  OrderBadge,
  PageTitle,
  Pager,
  Spinner,
} from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function OrdersPage() {
  useDocumentTitle('Mes commandes');
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useOrders({ page, pageSize: 10 });
  if (isLoading) return <Spinner />;
  if (error) return <ErrorState error={error} onRetry={() => void refetch()} />;
  return (
    <>
      <PageTitle title="Mes commandes" />
      {data && data.items.length > 0 ? (
        <>
          <ul className="space-y-3">
            {data.items.map((o) => (
              <li key={o.id}>
                <Link
                  to={`/compte/commandes/${o.id}`}
                  className="block rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 hover:ring-brand-500"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">{o.reference}</p>
                    <div className="flex gap-2">
                      <OrderBadge status={o.status} />
                      <DeliveryBadge status={o.deliveryStatus} />
                    </div>
                  </div>
                  <p className="mt-1 text-sm text-neutral-600">
                    {formatDateFr(o.createdAt)} · {o.lines.length} ligne(s) · {formatXof(o.total)}
                    {o.balance > 0 && o.status !== 'CANCELLED' ? ` · solde ${formatXof(o.balance)}` : ''}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <Pager pagination={data.pagination} onPage={setPage} />
        </>
      ) : (
        <EmptyState
          title="Aucune commande"
          message="Vos commandes apparaîtront ici."
          action={
            <Link className="font-semibold text-brand-700 underline" to="/catalogue">
              Découvrir le catalogue
            </Link>
          }
        />
      )}
    </>
  );
}
