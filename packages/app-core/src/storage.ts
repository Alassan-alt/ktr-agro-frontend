import type { AuthTokens, TokenStore } from '@ktr/shared';
import { authTokensSchema } from '@ktr/shared';

/** Stockage clé/valeur minimal : localStorage (web), AsyncStorage / SecureStore (mobile), Map (tests). */
export interface KeyValueStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem(key: string): void | Promise<void>;
}

export function createMemoryStorage(): KeyValueStorage {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

/** Stockage navigateur ; silencieux si localStorage est indisponible (SSR, mode privé). */
export function createBrowserStorage(): KeyValueStorage {
  const ls = (): Storage | null => {
    try {
      return typeof window !== 'undefined' ? window.localStorage : null;
    } catch {
      return null;
    }
  };
  return {
    getItem: (k) => ls()?.getItem(k) ?? null,
    setItem: (k, v) => ls()?.setItem(k, v),
    removeItem: (k) => ls()?.removeItem(k),
  };
}

export function createStorageTokenStore(storage: KeyValueStorage, key = 'ktr.tokens'): TokenStore {
  let cache: AuthTokens | null | undefined;
  return {
    async get() {
      if (cache !== undefined) return cache;
      const raw = await storage.getItem(key);
      if (!raw) return (cache = null);
      try {
        const parsed = authTokensSchema.safeParse(JSON.parse(raw));
        return (cache = parsed.success ? parsed.data : null);
      } catch {
        return (cache = null);
      }
    },
    async set(tokens) {
      cache = tokens;
      if (tokens) await storage.setItem(key, JSON.stringify(tokens));
      else await storage.removeItem(key);
    },
  };
}
