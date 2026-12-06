import type { AppConfig } from '@ktr/app-core';

/** EXPO_PUBLIC_* est injecté au build ; lire les variables littéralement. */
export const appConfig: AppConfig = {
  apiBaseUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/v1',
  useMocks: (process.env.EXPO_PUBLIC_USE_MOCKS ?? 'true') === 'true',
  mockLatencyMs: 250,
};
