import { describe, expect, it } from 'vitest';
import {
  addToLocalCart,
  cartLineKey,
  compositionKey,
  countItems,
  displaySubtotal,
  planCartMerge,
  setLocalLineQuantity,
  type CartLine,
} from '../src';

const meta = (unitPrice: number, max?: number) => ({ label: 'X', unitPrice, maxQuantity: max ?? null });

describe('panier visiteur', () => {
  it('cumule deux ajouts identiques et plafonne à maxQuantity', () => {
    let lines: CartLine[] = [];
    lines = addToLocalCart(lines, { type: 'PRODUCT', productId: 'p1', quantity: 2 }, meta(1000, 5));
    lines = addToLocalCart(lines, { type: 'PRODUCT', productId: 'p1', quantity: 4 }, meta(1000, 5));
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(5);
    expect(lines[0]?.lineTotal).toBe(5000);
  });

  it('distingue les variantes', () => {
    let lines: CartLine[] = [];
    lines = addToLocalCart(
      lines,
      { type: 'PRODUCT', productId: 'p1', variantId: 'a', quantity: 1 },
      meta(100),
    );
    lines = addToLocalCart(
      lines,
      { type: 'PRODUCT', productId: 'p1', variantId: 'b', quantity: 1 },
      meta(100),
    );
    expect(lines).toHaveLength(2);
    expect(countItems(lines)).toBe(2);
    expect(displaySubtotal(lines)).toBe(200);
  });

  it("la clé d'une composition ne dépend pas de l'ordre", () => {
    const a = compositionKey([
      { productId: 'riz', quantity: 1 },
      { productId: 'huile', quantity: 2 },
    ]);
    const b = compositionKey([
      { productId: 'huile', quantity: 2 },
      { productId: 'riz', quantity: 1 },
    ]);
    expect(a).toBe(b);
    expect(cartLineKey({ type: 'KIT', composition: [{ productId: 'riz', quantity: 1 }] })).toMatch(/^c:/);
    expect(cartLineKey({ type: 'KIT', kitId: 'k1' })).toBe('k:k1');
  });

  it('quantité 0 retire la ligne', () => {
    const lines = addToLocalCart([], { type: 'PRODUCT', productId: 'p1', quantity: 2 }, meta(10));
    expect(setLocalLineQuantity(lines, lines[0]!.id, 0)).toEqual([]);
  });
});

describe('fusion panier visiteur → panier serveur après connexion', () => {
  const line = (over: Partial<CartLine>): CartLine => ({
    id: 'srv-1',
    type: 'PRODUCT',
    productId: 'p1',
    variantId: null,
    label: 'X',
    quantity: 1,
    unitPrice: 100,
    lineTotal: 100,
    available: true,
    ...over,
  });

  it('ajoute les lignes absentes côté serveur et cumule celles qui existent (SUM)', () => {
    const guest = [line({ id: 'p:p1:', quantity: 2 }), line({ id: 'p:p2:', productId: 'p2', quantity: 1 })];
    const server = [line({ id: 'srv-1', productId: 'p1', quantity: 3 })];
    const plan = planCartMerge(guest, server);
    expect(plan.toUpdate).toEqual([{ id: 'srv-1', quantity: 5 }]);
    expect(plan.toAdd).toHaveLength(1);
    expect(plan.toAdd[0]).toMatchObject({ productId: 'p2', quantity: 1 });
  });

  it('stratégie MAX et SERVER_WINS', () => {
    const guest = [line({ id: 'p:p1:', quantity: 2 })];
    const server = [line({ id: 'srv-1', quantity: 3 })];
    expect(planCartMerge(guest, server, { strategy: 'MAX' }).toUpdate).toEqual([]);
    expect(planCartMerge(guest, server, { strategy: 'SERVER_WINS' })).toEqual({ toAdd: [], toUpdate: [] });
  });

  it('plafonne par ligne', () => {
    const guest = [line({ id: 'p:p1:', quantity: 90 })];
    const server = [line({ id: 'srv-1', quantity: 50 })];
    expect(planCartMerge(guest, server, { maxQuantityPerLine: 99 }).toUpdate).toEqual([
      { id: 'srv-1', quantity: 99 },
    ]);
  });

  it('fusionne un kit personnalisé identique quel que soit l’ordre de composition', () => {
    const comp = [
      { productId: 'riz', quantity: 1 },
      { productId: 'huile', quantity: 1 },
    ];
    const guest = [line({ id: 'x', type: 'KIT', productId: null, composition: comp, quantity: 1 })];
    const server = [
      line({ id: 'srv-9', type: 'KIT', productId: null, composition: [...comp].reverse(), quantity: 1 }),
    ];
    expect(planCartMerge(guest, server).toUpdate).toEqual([{ id: 'srv-9', quantity: 2 }]);
  });
});
