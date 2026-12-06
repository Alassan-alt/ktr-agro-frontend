import { useMemo, useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './auth';
import { CartProvider } from './cart';
import { RuntimeContext } from './provider-context';
import { createAppRuntime, type AppConfig } from './runtime';
import { createStorageTokenStore, type KeyValueStorage } from './storage';

export interface AppProviderProps {
  config: AppConfig;
  storage: KeyValueStorage;
  /** false pour le back-office (pas de panier). */
  withCart?: boolean;
  children: ReactNode;
}

export function AppProvider({ config, storage, withCart = true, children }: AppProviderProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
      }),
  );
  const runtime = useMemo(
    () => ({ ...createAppRuntime(config, createStorageTokenStore(storage)), storage }),
    // la configuration est figée au démarrage de l'application
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <RuntimeContext.Provider value={runtime}>
        <AuthProvider>{withCart ? <CartProvider>{children}</CartProvider> : children}</AuthProvider>
      </RuntimeContext.Provider>
    </QueryClientProvider>
  );
}
