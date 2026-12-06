import { render } from '@testing-library/react';
import { RouterProvider } from 'react-router';
import { Providers } from '@/components/Providers';
import { createTestRouter } from '@/routes';

/** Rend l'application complète (providers + vraies routes) sur une URL donnée, en mémoire. */
export function renderRoute(url: string) {
  const router = createTestRouter([url]);
  const utils = render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, ...utils };
}
