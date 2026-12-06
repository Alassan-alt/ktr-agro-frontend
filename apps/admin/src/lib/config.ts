import type { AppConfig } from '@ktr/app-core';

/** Variables Vite : seules celles préfixées VITE_ sont injectées dans le bundle (voir .env.example). */
export const appConfig: AppConfig = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  useMocks: (import.meta.env.VITE_USE_MOCKS ?? 'true') === 'true',
  mockLatencyMs: 250,
};
