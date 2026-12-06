/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** « true » = données simulées en mémoire (défaut) ; « false » = API FastAPI réelle. */
  readonly VITE_USE_MOCKS?: string;
  /** Base de l'API vue par le navigateur (défaut : /api/v1, relayée par le proxy Vite en dev). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
