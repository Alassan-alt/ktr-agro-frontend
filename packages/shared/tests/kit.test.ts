import { describe, expect, it } from 'vitest';
import { missingKitCategories, setCompositionQuantity, validateKitLocally } from '../src';

const catalog: Record<string, string> = { riz5: 'riz', riz25: 'riz', huile1: 'huile', sucre: 'sucre' };
const lookup = (id: string) => (catalog[id] ? { categorySlug: catalog[id] } : undefined);

describe('règle kit personnalisable : riz ET huile obligatoires', () => {
  it('refuse un kit vide', () => {
    const r = validateKitLocally([], lookup);
    expect(r.valid).toBe(false);
    expect(r.errors[0]?.code).toBe('EMPTY');
  });

  it("signale l'huile manquante", () => {
    const r = validateKitLocally([{ productId: 'riz5', quantity: 1 }], lookup);
    expect(r.valid).toBe(false);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatchObject({ code: 'MISSING_CATEGORY', categorySlug: 'huile' });
  });

  it('signale le riz manquant', () => {
    const r = validateKitLocally(
      [
        { productId: 'huile1', quantity: 2 },
        { productId: 'sucre', quantity: 1 },
      ],
      lookup,
    );
    expect(r.errors.map((e) => e.categorySlug)).toEqual(['riz']);
  });

  it('signale riz ET huile quand seul le sucre est choisi', () => {
    expect(missingKitCategories([{ productId: 'sucre', quantity: 3 }], lookup)).toEqual(['riz', 'huile']);
  });

  it('accepte riz + huile', () => {
    const r = validateKitLocally(
      [
        { productId: 'riz25', quantity: 1 },
        { productId: 'huile1', quantity: 1 },
      ],
      lookup,
    );
    expect(r).toEqual({ valid: true, errors: [] });
  });

  it('ignore les lignes de quantité 0', () => {
    expect(
      missingKitCategories(
        [
          { productId: 'huile1', quantity: 0 },
          { productId: 'riz5', quantity: 1 },
        ],
        lookup,
      ),
    ).toEqual(['huile']);
  });

  it('applique min/max items si fournis', () => {
    const items = [
      { productId: 'riz5', quantity: 1 },
      { productId: 'huile1', quantity: 1 },
    ];
    expect(validateKitLocally(items, lookup, { minItems: 3 }).errors[0]?.code).toBe('QUANTITY_LIMIT');
    expect(validateKitLocally(items, lookup, { maxItems: 1 }).valid).toBe(false);
    expect(validateKitLocally(items, lookup, { minItems: 2, maxItems: 2 }).valid).toBe(true);
  });

  it('setCompositionQuantity ajoute, remplace et retire', () => {
    let items = setCompositionQuantity([], 'riz5', null, 2);
    items = setCompositionQuantity(items, 'riz5', null, 3);
    expect(items).toEqual([{ productId: 'riz5', variantId: null, quantity: 3 }]);
    expect(setCompositionQuantity(items, 'riz5', null, 0)).toEqual([]);
  });
});
