import { Suspense } from 'react';
import { CatalogueView } from './CatalogueView';
import { Spinner } from '@/components/ui';

export const metadata = { title: 'Catalogue' };

export default function CataloguePage() {
  return (
    <Suspense fallback={<Spinner />}>
      <CatalogueView />
    </Suspense>
  );
}
