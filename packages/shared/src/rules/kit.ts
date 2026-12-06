import { KIT_REQUIRED_CATEGORY_SLUGS } from '../constants';
import type { KitCompositionItem, KitValidationError, KitValidationResult } from '../schemas';

export type ProductCategoryLookup = (
  productId: string,
) => { categorySlug: string; name?: string } | undefined;

export interface KitRuleOptions {
  /** Catégories obligatoires (défaut : riz + huile, CDC §3.4). */
  requiredCategorySlugs?: readonly string[];
  minItems?: number | null;
  maxItems?: number | null;
}

const CATEGORY_NAMES: Record<string, string> = { riz: 'riz', huile: 'huile' };

/** Catégories obligatoires absentes de la composition. */
export function missingKitCategories(
  items: readonly KitCompositionItem[],
  lookup: ProductCategoryLookup,
  required: readonly string[] = KIT_REQUIRED_CATEGORY_SLUGS,
): string[] {
  const present = new Set<string>();
  for (const item of items) {
    if (item.quantity <= 0) continue;
    const p = lookup(item.productId);
    if (p) present.add(p.categorySlug);
  }
  return required.filter((slug) => !present.has(slug));
}

/**
 * Pré-contrôle LOCAL d'un kit personnalisable, uniquement pour guider l'interface (désactiver un bouton,
 * afficher « il manque une huile »). Le serveur reste l'autorité : toujours appeler POST /kits/validate
 * avant l'ajout au panier / la commande (CDC §3.4, §16.3).
 */
export function validateKitLocally(
  items: readonly KitCompositionItem[],
  lookup: ProductCategoryLookup,
  options: KitRuleOptions = {},
): KitValidationResult {
  const errors: KitValidationError[] = [];
  const required = options.requiredCategorySlugs ?? KIT_REQUIRED_CATEGORY_SLUGS;
  const active = items.filter((i) => i.quantity > 0);

  if (active.length === 0) {
    return { valid: false, errors: [{ code: 'EMPTY', message: 'Votre kit est vide.' }] };
  }
  for (const slug of missingKitCategories(active, lookup, required)) {
    const name = CATEGORY_NAMES[slug] ?? slug;
    errors.push({
      code: 'MISSING_CATEGORY',
      categorySlug: slug,
      message: `Votre kit doit contenir au moins un produit de la catégorie « ${name} ».`,
    });
  }
  const totalQty = active.reduce((n, i) => n + i.quantity, 0);
  if (options.minItems != null && totalQty < options.minItems) {
    errors.push({ code: 'QUANTITY_LIMIT', message: `Minimum ${options.minItems} articles dans le kit.` });
  }
  if (options.maxItems != null && totalQty > options.maxItems) {
    errors.push({ code: 'QUANTITY_LIMIT', message: `Maximum ${options.maxItems} articles dans le kit.` });
  }
  return { valid: errors.length === 0, errors };
}

/** Ajoute/retire une quantité sur une composition (immuable). Quantité <= 0 retire la ligne. */
export function setCompositionQuantity(
  items: readonly KitCompositionItem[],
  productId: string,
  variantId: string | null | undefined,
  quantity: number,
): KitCompositionItem[] {
  const rest = items.filter(
    (i) => !(i.productId === productId && (i.variantId ?? null) === (variantId ?? null)),
  );
  if (quantity <= 0) return rest;
  return [...rest, { productId, variantId: variantId ?? null, quantity: Math.floor(quantity) }];
}
