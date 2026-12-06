import { buildRoutes, type Ctx } from './handlers';
import { createMockDb, type MockDb } from './db';
import { HttpError, type HandlerResult } from './http';

export { createMockDb } from './db';
export { buildRoutes } from './handlers';
export type { MockDb } from './db';
export { CATEGORIES, PRODUCTS, KITS } from './data';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface MockFetchOptions {
  /** Latence artificielle en ms (défaut 0). */
  latencyMs?: number;
  /** Base de données en mémoire à réutiliser (sinon une neuve est créée). */
  db?: MockDb;
}

/** Comptes de démonstration (affichés sur les pages de connexion en mode mock). */
export const DEMO_ACCOUNTS = {
  customer: {
    identifier: '+225 07 00 00 00 00',
    email: 'awa@example.ci',
    password: 'demo1234',
    otp: '123456',
  },
  staff: [
    { role: 'SUPER_ADMIN', email: 'admin@ktr-agro.test', password: 'admin1234' },
    { role: 'CATALOG_MANAGER', email: 'catalogue@ktr-agro.test', password: 'admin1234' },
    { role: 'STOCK_MANAGER', email: 'stock@ktr-agro.test', password: 'admin1234' },
    { role: 'ORDER_MANAGER', email: 'commandes@ktr-agro.test', password: 'admin1234' },
    { role: 'FINANCE_MANAGER', email: 'finance@ktr-agro.test', password: 'admin1234' },
    { role: 'DELIVERY_AGENT', email: 'livreur@ktr-agro.test', password: 'admin1234' },
    { role: 'CUSTOMER_SERVICE', email: 'support@ktr-agro.test', password: 'admin1234' },
  ],
} as const;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

/**
 * Faux `fetch` qui implémente l'API KTR AGRO /api/v1 en mémoire (voir docs/openapi-draft.yaml).
 * Utilisable partout (navigateur, React Native, Node, tests) sans service worker ni réseau.
 */
export function createMockFetch(options: MockFetchOptions = {}): FetchLike & { db: MockDb } {
  const db = options.db ?? createMockDb();
  const routes = buildRoutes();

  const mockFetch: FetchLike = async (input, init) => {
    const method = (init?.method ?? 'GET').toUpperCase();
    const url = new URL(input, 'http://mock.local');
    const idx = url.pathname.indexOf('/api/v1');
    const path = idx >= 0 ? url.pathname.slice(idx + '/api/v1'.length) || '/' : url.pathname;
    const headers = new Headers(init?.headers);
    let body: unknown = null;
    if (typeof init?.body === 'string' && init.body.length > 0) {
      try {
        body = JSON.parse(init.body);
      } catch {
        return json(400, { code: 'VALIDATION_ERROR', message: 'Corps JSON invalide.', data: null });
      }
    }
    if (options.latencyMs) await new Promise((r) => setTimeout(r, options.latencyMs));

    if (method === 'OPTIONS') return new Response(null, { status: 204 });
    // Les webhooks sont réservés au prestataire : jamais appelables depuis un navigateur / une app.
    if (path.startsWith('/payments/webhooks')) {
      return json(403, {
        code: 'FORBIDDEN',
        message: 'Webhook réservé au prestataire de paiement.',
        data: null,
      });
    }

    for (const r of routes) {
      if (r.method !== method) continue;
      const m = r.regex.exec(path);
      if (!m) continue;
      const params: Record<string, string> = {};
      r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1] ?? '')));
      const ctx: Ctx & { params: Record<string, string> } = {
        db,
        query: url.searchParams,
        body,
        headers,
        params,
      };
      try {
        const res: HandlerResult = await r.handler(ctx);
        return json(res.status ?? 200, {
          code: 'OK',
          message: res.message ?? 'OK',
          data: res.data,
          pagination: res.pagination ?? null,
        });
      } catch (e) {
        if (e instanceof HttpError) {
          return json(e.status, { code: e.code, message: e.message, data: null, errors: e.errors });
        }
        return json(500, {
          code: 'INTERNAL_ERROR',
          message: e instanceof Error ? e.message : 'Erreur interne',
          data: null,
        });
      }
    }
    return json(404, { code: 'NOT_FOUND', message: `Route inconnue : ${method} ${path}`, data: null });
  };
  return Object.assign(mockFetch, { db });
}

let shared: (FetchLike & { db: MockDb }) | null = null;
/** Instance unique par processus/onglet : l'état (panier, commandes) survit à la navigation. */
export function getSharedMockFetch(latencyMs = 250): FetchLike & { db: MockDb } {
  shared ??= createMockFetch({ latencyMs });
  return shared;
}
