import { createContext, useContext } from 'react';
import type { AppRuntime } from './runtime';
import type { KeyValueStorage } from './storage';

export interface RuntimeContextValue extends AppRuntime {
  storage: KeyValueStorage;
}

export const RuntimeContext = createContext<RuntimeContextValue | null>(null);

export function useRuntime(): RuntimeContextValue {
  const v = useContext(RuntimeContext);
  if (!v) throw new Error('Hook utilisé hors de <AppProvider>.');
  return v;
}

/** Client API typé. */
export function useApi() {
  return useRuntime().api;
}
