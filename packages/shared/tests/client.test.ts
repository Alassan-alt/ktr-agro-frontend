import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  createApiClient,
  createEndpoints,
  createMemoryTokenStore,
  buildQueryString,
  type FetchLike,
} from '../src';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const ok = (data: unknown, extra: Record<string, unknown> = {}) =>
  json(200, { code: 'OK', message: 'ok', data, ...extra });

describe('buildQueryString', () => {
  it('ignore les valeurs vides', () => {
    expect(buildQueryString({ a: 1, b: '', c: undefined, d: null, e: 'x y' })).toBe('?a=1&e=x+y');
    expect(buildQueryString({})).toBe('');
  });
});

describe('client API', () => {
  it("préfixe /api/v1, ajoute le jeton et lit l'enveloppe {code,message,data,pagination}", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchStub: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return ok([], { pagination: { page: 1, pageSize: 12, total: 0, totalPages: 0 } });
    };
    const store = createMemoryTokenStore({
      accessToken: 'AT',
      refreshToken: 'RT',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
    const api = createEndpoints(
      createApiClient({ baseUrl: '/api/v1/', fetch: fetchStub, tokenStore: store }),
    );
    const page = await api.catalog.products({ q: 'riz', page: 1 });
    expect(page.items).toEqual([]);
    expect(page.pagination.pageSize).toBe(12);
    expect(calls[0]?.url).toBe('/api/v1/products?q=riz&page=1');
    expect((calls[0]?.init?.headers as Record<string, string>)['Authorization']).toBe('Bearer AT');
  });

  it('ajoute Idempotency-Key sur POST /orders et /payments/initiate, pas sur GET ni sur les autres POST', async () => {
    const seen: Record<string, string | undefined> = {};
    const fetchStub: FetchLike = async (url, init) => {
      seen[`${init?.method} ${url}`] = (init?.headers as Record<string, string>)['Idempotency-Key'];
      return json(422, { code: 'VALIDATION_ERROR', message: 'x' });
    };
    const api = createEndpoints(
      createApiClient({ baseUrl: '/api/v1', fetch: fetchStub, idempotencyKeyFactory: () => 'generated-key' }),
    );
    await api.orders
      .create({ addressId: 'a', paymentPlan: 'FULL', acceptTerms: true })
      .catch(() => undefined);
    await api.orders
      .create({ addressId: 'a', paymentPlan: 'FULL', acceptTerms: true }, 'my-key')
      .catch(() => undefined);
    await api.payments
      .initiate({ orderId: 'o', provider: 'WAVE', payerPhone: '+2250700000000' })
      .catch(() => undefined);
    await api.catalog.validateKit({ items: [] }).catch(() => undefined);
    await api.orders.get('o').catch(() => undefined);
    expect(seen['POST /api/v1/orders']).toBe('my-key'); // dernière écriture
    expect(seen['POST /api/v1/payments/initiate']).toBe('generated-key');
    expect(seen['POST /api/v1/kits/validate']).toBeUndefined();
    expect(seen['GET /api/v1/orders/o']).toBeUndefined();
  });

  it('transforme une erreur API en ApiError avec erreurs de champ', async () => {
    const fetchStub: FetchLike = async () =>
      json(422, {
        code: 'VALIDATION_ERROR',
        message: 'Invalide',
        errors: [{ field: 'phone', message: 'Téléphone invalide' }],
      });
    const api = createEndpoints(createApiClient({ baseUrl: '/api/v1', fetch: fetchStub }));
    const err = await api.me.get().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(422);
    expect((err as ApiError).fieldErrors()).toEqual({ phone: 'Téléphone invalide' });
  });

  it('rafraîchit le jeton une seule fois sur 401 puis rejoue la requête', async () => {
    const store = createMemoryTokenStore({
      accessToken: 'old',
      refreshToken: 'RT',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
    const fetchStub = vi.fn<FetchLike>(async (url, init) => {
      const auth = (init?.headers as Record<string, string>)['Authorization'];
      if (url.endsWith('/auth/refresh')) {
        return ok({ accessToken: 'new', refreshToken: 'RT2', tokenType: 'Bearer', expiresIn: 900 });
      }
      if (auth === 'Bearer old') return json(401, { code: 'UNAUTHENTICATED', message: 'expiré' });
      return ok({ id: 'u1', name: 'Awa', role: 'CUSTOMER', status: 'ACTIVE' });
    });
    const api = createEndpoints(createApiClient({ baseUrl: '/api/v1', fetch: fetchStub, tokenStore: store }));
    const [a, b] = await Promise.all([api.me.get(), api.me.get()]);
    expect(a.name).toBe('Awa');
    expect(b.id).toBe('u1');
    const refreshCalls = fetchStub.mock.calls.filter(([u]) => u.endsWith('/auth/refresh')).length;
    expect(refreshCalls).toBe(1);
    expect((await store.get())?.accessToken).toBe('new');
  });

  it('vide la session et notifie quand le rafraîchissement échoue', async () => {
    const store = createMemoryTokenStore({
      accessToken: 'old',
      refreshToken: 'bad',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
    const onAuthLost = vi.fn();
    const fetchStub: FetchLike = async () => json(401, { code: 'UNAUTHENTICATED', message: 'non' });
    const api = createEndpoints(
      createApiClient({ baseUrl: '/api/v1', fetch: fetchStub, tokenStore: store, onAuthLost }),
    );
    await expect(api.me.get()).rejects.toMatchObject({ status: 401 });
    expect(onAuthLost).toHaveBeenCalledTimes(1);
    expect(await store.get()).toBeNull();
  });

  it('signale une réponse non conforme au contrat', async () => {
    const fetchStub: FetchLike = async () => ok({ id: 'u1' });
    const api = createEndpoints(createApiClient({ baseUrl: '/api/v1', fetch: fetchStub }));
    await expect(api.me.get()).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('erreur réseau → ApiError status 0', async () => {
    const fetchStub: FetchLike = async () => {
      throw new TypeError('Failed to fetch');
    };
    const api = createEndpoints(createApiClient({ baseUrl: '/api/v1', fetch: fetchStub }));
    await expect(api.me.get()).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });

  it("n'expose aucun appel aux webhooks de paiement", () => {
    const api = createEndpoints(createApiClient({ baseUrl: '/api/v1', fetch: async () => ok(null) }));
    expect(JSON.stringify(Object.keys(api.payments))).not.toMatch(/webhook/i);
  });
});
