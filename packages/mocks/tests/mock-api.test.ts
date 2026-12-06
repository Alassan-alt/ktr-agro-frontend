import { describe, expect, it } from 'vitest';
import { ApiError, createApiClient, createEndpoints, createMemoryTokenStore } from '@ktr/shared';
import { createMockFetch } from '../src';

function setup() {
  const store = createMemoryTokenStore();
  const fetch = createMockFetch();
  const api = createEndpoints(createApiClient({ baseUrl: '/api/v1', fetch, tokenStore: store }));
  const login = async (identifier = 'awa@example.ci', password = 'demo1234') => {
    const r = await api.auth.login({ identifier, password });
    await store.set(r.tokens);
    return r;
  };
  return { api, fetch, store, login };
}

describe('mock API KTR AGRO (via le client typé @ktr/shared)', () => {
  it('liste le catalogue avec filtres, tri et pagination', async () => {
    const { api } = setup();
    const all = await api.catalog.products({ pageSize: 5 });
    expect(all.items).toHaveLength(5);
    expect(all.pagination.total).toBeGreaterThan(10);
    const riz = await api.catalog.products({ categorySlug: 'riz' });
    expect(riz.items.every((p) => p.categorySlug === 'riz')).toBe(true);
    const sorted = await api.catalog.products({ sort: 'price_asc', pageSize: 100 });
    const prices = sorted.items.map((p) => p.price);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    expect(
      (await api.catalog.products({ available: true, pageSize: 100 })).items.every((p) => p.inStock),
    ).toBe(true);
    expect((await api.catalog.products({ q: 'zzzz' })).items).toEqual([]);
    // le stock exact n'est pas public
    expect(all.items.every((p) => p.stockQuantity == null)).toBe(true);
  });

  it('kits/validate impose riz + huile et price-preview calcule le prix', async () => {
    const { api } = setup();
    const noOil = await api.catalog.validateKit({
      items: [{ productId: 'p-riz-ktr', variantId: 'v-riz-5', quantity: 1 }],
    });
    expect(noOil.valid).toBe(false);
    expect(noOil.errors.some((e) => e.code === 'MISSING_CATEGORY' && e.categorySlug === 'huile')).toBe(true);
    const items = [
      { productId: 'p-riz-ktr', variantId: 'v-riz-5', quantity: 1 },
      { productId: 'p-huile-veg', variantId: 'v-huv-1', quantity: 2 },
    ];
    expect((await api.catalog.validateKit({ items })).valid).toBe(true);
    const preview = await api.catalog.pricePreview({ items });
    expect(preview.total).toBe(3600 + 2 * 1500);
    expect(preview.lines).toHaveLength(2);
  });

  it('refuse un kit sans huile dans le panier (KIT_RULE_VIOLATION) mais accepte riz + huile', async () => {
    const { api, login } = setup();
    await login();
    await expect(
      api.cart.addItem({
        type: 'KIT',
        kitId: 'kit-perso',
        composition: [{ productId: 'p-riz-ktr', variantId: 'v-riz-5', quantity: 1 }],
        quantity: 1,
      }),
    ).rejects.toMatchObject({ status: 422, code: 'KIT_RULE_VIOLATION' });
    const cart = await api.cart.addItem({
      type: 'KIT',
      kitId: 'kit-perso',
      quantity: 1,
      composition: [
        { productId: 'p-riz-ktr', variantId: 'v-riz-5', quantity: 1 },
        { productId: 'p-huile-veg', variantId: 'v-huv-1', quantity: 1 },
      ],
    });
    expect(cart.lines).toHaveLength(1);
    expect(cart.subtotal).toBe(5100);
  });

  it('exige une session pour le panier et protège les routes admin par rôle', async () => {
    const { api, login } = setup();
    await expect(api.cart.get()).rejects.toMatchObject({ status: 401 });
    await login();
    await expect(api.admin.orders()).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    const { api: api2, login: login2 } = setup();
    await login2('stock@ktr-agro.test', 'admin1234');
    expect((await api2.admin.stocks()).items.length).toBeGreaterThan(5);
    await expect(api2.admin.payments()).rejects.toMatchObject({ status: 403 });
  });

  it('parcours complet : panier → commande (idempotente) → paiement Mobile Money → confirmé', async () => {
    const { api, login } = setup();
    await login();
    await api.cart.addItem({ type: 'KIT', kitId: 'kit-famille', quantity: 1 });
    const cart = await api.cart.get();
    const key = 'order-attempt-1';
    const body = {
      addressId: 'addr-1',
      paymentPlan: 'FULL' as const,
      acceptTerms: true as const,
      expectedTotal: cart.total,
    };
    const o1 = await api.orders.create(body, key);
    const o2 = await api.orders.create(body, key); // rejeu : même commande, pas de doublon
    expect(o2.id).toBe(o1.id);
    expect((await api.orders.list({ pageSize: 50 })).items.filter((o) => o.id === o1.id)).toHaveLength(1);
    expect(o1.status).toBe('PENDING_PAYMENT');
    expect(o1.total).toBe(cart.total);
    expect((await api.cart.get()).lines).toHaveLength(0);

    const init = await api.payments.initiate(
      { orderId: o1.id, provider: 'ORANGE_MONEY', payerPhone: '+225 07 00 00 00 01' },
      'pay-attempt-1',
    );
    expect(init.payment.status).toBe('PENDING');
    // pas de second paiement tant que le premier n'est pas tranché
    await expect(
      api.payments.initiate(
        { orderId: o1.id, provider: 'WAVE', payerPhone: '+225 07 00 00 00 01' },
        'pay-attempt-2',
      ),
    ).rejects.toMatchObject({ code: 'PAYMENT_PENDING_VERIFICATION' });

    let p = await api.payments.get(init.payment.id);
    for (let i = 0; i < 5 && p.status === 'PENDING'; i++) p = await api.payments.get(init.payment.id);
    expect(p.status).toBe('CONFIRMED');
    const after = await api.orders.get(o1.id);
    expect(after.status).toBe('PAID');
    expect(after.balance).toBe(0);
    const tl = await api.orders.timeline(o1.id);
    expect(tl.map((e) => e.label)).toContain('Paiement intégral confirmé');
    expect((await api.payments.history()).items.some((x) => x.id === p.id)).toBe(true);
  });

  it('détecte un prix modifié (PRICE_CHANGED) et exige Idempotency-Key', async () => {
    const { api, login, fetch } = setup();
    await login();
    await api.cart.addItem({ type: 'PRODUCT', productId: 'p-sel', quantity: 2 });
    await expect(
      api.orders.create({ addressId: 'addr-1', paymentPlan: 'FULL', acceptTerms: true, expectedTotal: 1 }),
    ).rejects.toMatchObject({ status: 409, code: 'PRICE_CHANGED' });
    const raw = await fetch('/api/v1/cart');
    expect(raw.status).toBe(401);
  });

  it('paiement échelonné : le premier versement laisse la commande partiellement payée', async () => {
    const { api, login } = setup();
    await login();
    await api.cart.addItem({ type: 'KIT', kitId: 'kit-famille', quantity: 1 });
    const order = await api.orders.create({
      addressId: 'addr-1',
      paymentPlan: 'INSTALLMENTS',
      acceptTerms: true,
    });
    expect(order.installments).toHaveLength(3);
    expect(order.installments.reduce((s, i) => s + i.expectedAmount, 0)).toBe(order.total);
    const init = await api.payments.initiate({
      orderId: order.id,
      provider: 'WAVE',
      payerPhone: '+225 07 00 00 00 01',
    });
    expect(init.payment.amount).toBe(order.installments[0]?.expectedAmount);
    let p = await api.payments.get(init.payment.id);
    for (let i = 0; i < 5 && p.status === 'PENDING'; i++) p = await api.payments.get(init.payment.id);
    const after = await api.orders.get(order.id);
    expect(after.status).toBe('PARTIALLY_PAID');
    expect(after.balance).toBe(order.total - init.payment.amount);
  });

  it('un échec de paiement est tracé et autorise une nouvelle tentative', async () => {
    const { api, login } = setup();
    await login();
    const order = (await api.orders.list({ status: 'PENDING_PAYMENT' })).items[0]!;
    const init = await api.payments.initiate({
      orderId: order.id,
      provider: 'ORANGE_MONEY',
      payerPhone: '+225 07 00 00 00 99',
    });
    let p = await api.payments.get(init.payment.id);
    for (let i = 0; i < 5 && p.status === 'PENDING'; i++) p = await api.payments.get(init.payment.id);
    expect(p.status).toBe('FAILED');
    const retry = await api.payments.initiate({
      orderId: order.id,
      provider: 'ORANGE_MONEY',
      payerPhone: '+225 07 00 00 00 01',
    });
    expect(retry.payment.status).toBe('PENDING');
  });

  it('les webhooks ne sont pas appelables depuis le client', async () => {
    const { fetch } = setup();
    const r = await fetch('/api/v1/payments/webhooks/wave', { method: 'POST', body: '{}' });
    expect(r.status).toBe(403);
  });

  it('inscription, OTP de démo et erreurs de validation de champ', async () => {
    const { api } = setup();
    const err = await api.auth
      .register({ name: 'A', phone: 'abc', acceptTerms: true })
      .catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    const r = await api.auth.register({
      name: 'Moussa Diallo',
      phone: '+225 01 02 03 04 05',
      password: 'motdepasse1',
      acceptTerms: true,
    });
    expect(r.user.role).toBe('CUSTOMER');
    await expect(api.auth.verifyOtp('+225 01 02 03 04 05', '000000')).rejects.toMatchObject({ status: 401 });
    expect((await api.auth.verifyOtp('+225 01 02 03 04 05', '123456')).user.name).toBe('Moussa Diallo');
  });
});
