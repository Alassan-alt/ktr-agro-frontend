import {
  createApiClient,
  createEndpoints,
  type ApiEndpoints,
  type FetchLike,
  type TokenStore,
} from '@ktr/shared';

export interface AppConfig {
  /** Ex. « /api/v1 » (web) ou « http://IP:8000/api/v1 » (mobile). */
  apiBaseUrl: string;
  /** true = faux backend en mémoire (@ktr/mocks), aucune requête réseau. */
  useMocks: boolean;
  mockLatencyMs?: number;
}

export interface AppRuntime {
  api: ApiEndpoints;
  config: AppConfig;
  tokenStore: TokenStore;
  /** Renseigné par AuthProvider : appelé quand la session ne peut plus être rafraîchie. */
  hooks: { onAuthLost: () => void; setAuthLostHandler: (fn: () => void) => void };
}

/** Lit un booléen d'environnement (« true »/« 1 »). Les apps passent leur propre variable (NEXT_PUBLIC_… / EXPO_PUBLIC_…). */
export function envFlag(value: string | undefined, fallback = false): boolean {
  if (value === undefined || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

/**
 * Crée l'API typée. En mode mock, le faux backend est importé dynamiquement :
 * il n'est donc pas inclus dans le bundle tant que `useMocks` est faux (tree-shaking par import dynamique).
 */
export function createAppRuntime(config: AppConfig, tokenStore: TokenStore): AppRuntime {
  let authLostHandler: () => void = () => {};
  const hooks = {
    onAuthLost: () => authLostHandler(),
    setAuthLostHandler: (fn: () => void) => {
      authLostHandler = fn;
    },
  };
  let mockFetchPromise: Promise<FetchLike> | null = null;
  const fetchImpl: FetchLike | undefined = config.useMocks
    ? async (input, init) => {
        mockFetchPromise ??= import('@ktr/mocks').then((m) =>
          m.getSharedMockFetch(config.mockLatencyMs ?? 250),
        );
        return (await mockFetchPromise)(input, init);
      }
    : undefined;

  const client = createApiClient({
    baseUrl: config.apiBaseUrl,
    tokenStore,
    onAuthLost: () => hooks.onAuthLost(),
    ...(fetchImpl ? { fetch: fetchImpl } : {}),
  });
  return { api: createEndpoints(client), config, tokenStore, hooks };
}
