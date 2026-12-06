import { describe, expect, it } from 'vitest';
import { createAppRuntime, createMemoryStorage, createStorageTokenStore, envFlag } from '../src';

describe('app-core runtime', () => {
  it('envFlag lit les booléens d’environnement', () => {
    expect(envFlag('true')).toBe(true);
    expect(envFlag('1')).toBe(true);
    expect(envFlag('false')).toBe(false);
    expect(envFlag(undefined, true)).toBe(true);
  });

  it('persiste les jetons dans le stockage et les relit', async () => {
    const storage = createMemoryStorage();
    const store = createStorageTokenStore(storage);
    await store.set({ accessToken: 'a', refreshToken: 'r', tokenType: 'Bearer', expiresIn: 900 });
    const again = createStorageTokenStore(storage);
    expect((await again.get())?.refreshToken).toBe('r');
    await store.set(null);
    expect(await createStorageTokenStore(storage).get()).toBeNull();
  });

  it('en mode mock, le client typé parle au faux backend sans réseau', async () => {
    const storage = createMemoryStorage();
    const rt = createAppRuntime(
      { apiBaseUrl: '/api/v1', useMocks: true, mockLatencyMs: 0 },
      createStorageTokenStore(storage),
    );
    const page = await rt.api.catalog.products({ pageSize: 3 });
    expect(page.items).toHaveLength(3);
    const r = await rt.api.auth.login({ identifier: 'awa@example.ci', password: 'demo1234' });
    await rt.tokenStore.set(r.tokens);
    expect((await rt.api.me.get()).name).toBe('Awa Koné');
  });
});
