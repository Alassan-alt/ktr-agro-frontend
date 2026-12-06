import { Link } from 'react-router';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

/** Page 404 du back-office (remplace la page « not found » intégrée de Next). */
export default function NotFoundPage() {
  useDocumentTitle('Page introuvable');
  return (
    <div className="rounded-lg bg-white p-6 ring-1 ring-slate-200">
      <p className="font-semibold">Page introuvable</p>
      <Link to="/" className="mt-2 inline-block text-sm underline">
        Retour au tableau de bord
      </Link>
    </div>
  );
}
