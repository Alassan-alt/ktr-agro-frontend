import { z } from 'zod';
import { ApiError } from './errors';
import { needsIdempotencyKey, newIdempotencyKey } from './idempotency';
import type { TokenStore } from './tokens';
import {
  authTokensSchema,
  envelopeSchema,
  type AuthTokens,
  type Envelope,
  type Pagination,
} from '../schemas';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ApiClientOptions {
  /** Ex. « /api/v1 » (web, via proxy) ou « http://192.168.1.10:8000/api/v1 » (mobile). */
  baseUrl: string;
  fetch?: FetchLike;
  tokenStore?: TokenStore;
  /** Appelé quand la session ne peut plus être rafraîchie (déconnecter l'utilisateur dans l'UI). */
  onAuthLost?: () => void;
  /** Valide les réponses avec Zod (détecte les écarts de contrat). Défaut : true. */
  validateResponses?: boolean;
  idempotencyKeyFactory?: () => string;
}

export type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

export interface RequestOptions {
  query?: Query;
  body?: unknown;
  schema?: z.ZodType;
  /** false = pas d'en-tête Authorization (login, register…). Défaut : true si un jeton existe. */
  auth?: boolean;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export interface ApiResult<T> {
  code: string;
  message: string;
  data: T;
  pagination: Pagination | null;
}

export interface ApiClient {
  readonly baseUrl: string;
  /** Requête brute ; `options.schema` valide `data` (Zod). Les groupes d'endpoints typés sont dans endpoints.ts. */
  request<T = unknown>(method: string, path: string, options?: RequestOptions): Promise<ApiResult<T>>;
}

export function buildQueryString(query?: Query): string {
  if (!query) return '';
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null || v === '') continue;
    params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export function createApiClient(options: ApiClientOptions): ApiClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const doFetch: FetchLike = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const validate = options.validateResponses ?? true;
  const keyFactory = options.idempotencyKeyFactory ?? newIdempotencyKey;
  let refreshing: Promise<AuthTokens | null> | null = null;

  async function parseEnvelope(res: Response): Promise<Envelope<unknown>> {
    const text = await res.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        throw new ApiError(res.status, 'INVALID_RESPONSE', 'Réponse du serveur illisible.');
      }
    }
    const env = envelopeSchema.safeParse(json);
    if (!env.success) {
      if (res.ok)
        throw new ApiError(res.status, 'INVALID_RESPONSE', 'Format de réponse inattendu (enveloppe).');
      throw new ApiError(res.status, 'HTTP_' + res.status, res.statusText || 'Erreur serveur');
    }
    return { ...env.data, data: env.data.data ?? null };
  }

  async function refreshTokens(): Promise<AuthTokens | null> {
    const store = options.tokenStore;
    if (!store) return null;
    const current = await store.get();
    if (!current?.refreshToken) return null;
    try {
      const res = await doFetch(`${baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) throw new Error('refresh refused');
      const env = await parseEnvelope(res);
      const tokens = authTokensSchema.parse(env.data);
      await store.set(tokens);
      return tokens;
    } catch {
      await store.set(null);
      options.onAuthLost?.();
      return null;
    }
  }

  async function execute(
    method: string,
    path: string,
    opts: RequestOptions,
    retried: boolean,
  ): Promise<ApiResult<unknown>> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const hasBody = opts.body !== undefined && method !== 'GET';
    if (hasBody) headers['Content-Type'] = 'application/json';

    if (opts.auth !== false && options.tokenStore) {
      const tokens = await options.tokenStore.get();
      if (tokens?.accessToken)
        headers['Authorization'] = `${tokens.tokenType ?? 'Bearer'} ${tokens.accessToken}`;
    }
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
    else if (needsIdempotencyKey(method, path)) headers['Idempotency-Key'] = keyFactory();

    let res: Response;
    try {
      const init: RequestInit = { method, headers };
      if (hasBody) init.body = JSON.stringify(opts.body);
      if (opts.signal) init.signal = opts.signal;
      res = await doFetch(`${baseUrl}${path}${buildQueryString(opts.query)}`, init);
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') throw e;
      throw new ApiError(0, 'NETWORK_ERROR', 'Connexion impossible. Vérifiez votre réseau et réessayez.');
    }

    if (res.status === 401 && !retried && opts.auth !== false && options.tokenStore) {
      refreshing ??= refreshTokens().finally(() => {
        refreshing = null;
      });
      const tokens = await refreshing;
      if (tokens) return execute(method, path, opts, true);
    }

    const env = await parseEnvelope(res);
    if (!res.ok) throw new ApiError(res.status, env.code, env.message, env.errors ?? []);

    let data: unknown = env.data;
    if (opts.schema && validate) {
      const parsed = opts.schema.safeParse(env.data);
      if (!parsed.success) {
        throw new ApiError(
          res.status,
          'INVALID_RESPONSE',
          `Réponse non conforme au contrat pour ${method} ${path} : ${parsed.error.issues[0]?.path.join('.') ?? ''} ${parsed.error.issues[0]?.message ?? ''}`.trim(),
        );
      }
      data = parsed.data;
    }
    return { code: env.code, message: env.message, data, pagination: env.pagination ?? null };
  }

  return {
    baseUrl,
    request: (method, path, o = {}) => execute(method, path, o, false) as Promise<ApiResult<never>>,
  };
}
