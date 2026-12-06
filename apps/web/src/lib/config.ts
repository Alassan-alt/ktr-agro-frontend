import type { AppConfig } from '@ktr/app-core';

/** Les variables NEXT_PUBLIC_* doivent être lues littéralement pour être injectées dans le bundle. */
export const appConfig: AppConfig = {
  apiBaseUrl: process.env.NEXT_PUBLIC_API_URL || '/api/v1',
  useMocks: (process.env.NEXT_PUBLIC_USE_MOCKS ?? 'true') === 'true',
  mockLatencyMs: 250,
};
