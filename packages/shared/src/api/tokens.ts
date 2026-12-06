import type { AuthTokens } from '../schemas';

/**
 * Stockage des jetons, fourni par chaque application :
 * - web : mémoire + localStorage (ou, mieux, cookie httpOnly posé par l'API — À VALIDER),
 * - mobile : expo-secure-store.
 */
export interface TokenStore {
  get(): AuthTokens | null | Promise<AuthTokens | null>;
  set(tokens: AuthTokens | null): void | Promise<void>;
}

export function createMemoryTokenStore(initial: AuthTokens | null = null): TokenStore {
  let tokens = initial;
  return {
    get: () => tokens,
    set: (t) => {
      tokens = t;
    },
  };
}
