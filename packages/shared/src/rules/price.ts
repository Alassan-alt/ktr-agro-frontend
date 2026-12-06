import type { Product } from '../schemas';

/** Prix unitaire d'affichage d'un produit (variante > promo > prix de base). Le serveur reste l'autorité. */
export function unitPriceOf(product: Product, variantId?: string | null): number {
  const variant = variantId ? product.variants.find((v) => v.id === variantId) : undefined;
  if (variant) return variant.price;
  return product.promoPrice ?? product.price;
}

/** Plus petit prix proposé (pour « à partir de »). */
export function priceFrom(product: Product): number {
  const prices = product.variants.filter((v) => v.available).map((v) => v.price);
  return prices.length ? Math.min(...prices) : (product.promoPrice ?? product.price);
}

export function hasVariants(product: Product): boolean {
  return product.variants.length > 0;
}
