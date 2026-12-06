import { ButtonLink, PageTitle } from '@/components/ui';
import { useDocumentTitle } from '@/lib/useDocumentTitle';

/** Page 404 (remplace la page « not found » intégrée de Next). */
export default function NotFoundPage() {
  useDocumentTitle('Page introuvable');
  return (
    <div className="mx-auto max-w-md text-center">
      <PageTitle title="Page introuvable" subtitle="Cette adresse n’existe pas ou a été déplacée." />
      <ButtonLink href="/">Retour à l’accueil</ButtonLink>
    </div>
  );
}
