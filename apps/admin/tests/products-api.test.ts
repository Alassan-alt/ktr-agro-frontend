import { assert, describe, expect, it, vi } from 'vitest';
import { NOT_WIRED_MESSAGE, createHttpProductsApi } from '@/api/products';

describe('API produits réelle (volontairement non branchée)', () => {
  it("chaque méthode échoue avec le message « non branché : en attente de l'OpenAPI FastAPI »", async () => {
    const api = createHttpProductsApi();
    expect(NOT_WIRED_MESSAGE).toBe("non branché : en attente de l'OpenAPI FastAPI");
    const calls = [
      api.listCategories(),
      api.list({ page: 1, pageSize: 10 }),
      api.get('x'),
      api.create({ sku: 'AB', name: 'AB', categoryId: 'c', price: 1, images: [] }),
      api.update('x', {}),
      api.remove('x'),
    ];
    for (const c of calls) await expect(c).rejects.toThrow(NOT_WIRED_MESSAGE);
  });
});

describe('sélection de l’implémentation selon VITE_USE_MOCKS', () => {
  it('VITE_USE_MOCKS=false → implémentation réelle (non branchée), aucun appel au faux backend', async () => {
    vi.resetModules();
    vi.doMock('@/lib/config', () => ({ appConfig: { useMocks: false, apiBaseUrl: '/api/v1' } }));
    const mod = await import('@/api/products');
    const fakeClient = new Proxy({}, { get: () => assert.fail('le client mock ne doit pas être utilisé') });
    const api = mod.createProductsApi(fakeClient as never);
    await expect(api.list({ page: 1, pageSize: 10 })).rejects.toThrow(mod.NOT_WIRED_MESSAGE);
    vi.doUnmock('@/lib/config');
  });
});
