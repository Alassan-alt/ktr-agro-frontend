import { Link } from 'react-router';
import { useMarkNotificationRead, useNotifications } from '@ktr/app-core';
import { formatDateFr } from '@ktr/shared';
import { EmptyState, ErrorState, PageTitle, Spinner } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { data, isLoading, error } = useNotifications();
  const mark = useMarkNotificationRead();
  if (isLoading) return <Spinner />;
  if (error) return <ErrorState error={error} />;
  return (
    <>
      <PageTitle title="Notifications" />
      {data && data.items.length > 0 ? (
        <ul className="space-y-2">
          {data.items.map((n) => (
            <li
              key={n.id}
              className={`rounded-xl p-4 shadow-sm ring-1 ring-black/5 ${n.readAt ? 'bg-white' : 'bg-brand-50'}`}
            >
              <div className="flex justify-between gap-2">
                <p className="font-semibold">{n.title}</p>
                <span className="text-xs text-neutral-500">{formatDateFr(n.createdAt, true)}</span>
              </div>
              <p className="mt-1 text-sm text-neutral-700">{n.body}</p>
              <div className="mt-2 flex gap-3 text-sm">
                {n.orderId && (
                  <Link className="text-brand-700 underline" to={`/compte/commandes/${n.orderId}`}>
                    Voir la commande
                  </Link>
                )}
                {!n.readAt && (
                  <button className="text-neutral-600 underline" onClick={() => mark.mutate(n.id)}>
                    Marquer comme lue
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Aucune notification" />
      )}
    </>
  );
}
