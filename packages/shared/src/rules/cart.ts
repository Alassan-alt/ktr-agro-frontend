import type { CartItemInput, CartLine, KitCompositionItem } from '../schemas';

/** Clé stable d'une composition (ordre indifférent). */
export function compositionKey(items: readonly KitCompositionItem[]): string {
  return [...items]
    .map((i) => `${i.productId}:${i.variantId ?? ''}x${i.quantity}`)
    .sort()
    .join('|');
}

/** Clé d'identité d'une ligne : deux ajouts identiques se cumulent. */
export function cartLineKey(
  item: Pick<CartItemInput, 'type' | 'productId' | 'variantId' | 'kitId' | 'composition'>,
): string {
  if (item.type === 'PRODUCT') return `p:${item.productId ?? ''}:${item.variantId ?? ''}`;
  if (item.composition && item.composition.length > 0) return `c:${compositionKey(item.composition)}`;
  return `k:${item.kitId ?? ''}`;
}

export interface LineMeta {
  label: string;
  variantLabel?: string | null;
  unitPrice: number;
  maxQuantity?: number | null;
}

function clamp(q: number, max?: number | null): number {
  const n = Math.max(1, Math.floor(q));
  return max != null ? Math.min(n, max) : n;
}

/** Ajoute une ligne au panier visiteur (immuable). `unitPrice` est un prix d'affichage uniquement. */
export function addToLocalCart(lines: readonly CartLine[], input: CartItemInput, meta: LineMeta): CartLine[] {
  const key = cartLineKey(input);
  const existing = lines.find((l) => l.id === key);
  if (existing) {
    return lines.map((l) => {
      if (l.id !== key) return l;
      const quantity = clamp(l.quantity + input.quantity, meta.maxQuantity);
      return { ...l, quantity, lineTotal: quantity * l.unitPrice };
    });
  }
  const quantity = clamp(input.quantity, meta.maxQuantity);
  return [
    ...lines,
    {
      id: key,
      type: input.type,
      productId: input.productId ?? null,
      variantId: input.variantId ?? null,
      kitId: input.kitId ?? null,
      composition: input.composition ?? null,
      label: meta.label,
      variantLabel: meta.variantLabel ?? null,
      quantity,
      unitPrice: meta.unitPrice,
      lineTotal: quantity * meta.unitPrice,
      available: true,
      issue: null,
    },
  ];
}

export function setLocalLineQuantity(lines: readonly CartLine[], id: string, quantity: number): CartLine[] {
  if (quantity <= 0) return lines.filter((l) => l.id !== id);
  return lines.map((l) =>
    l.id === id ? { ...l, quantity: Math.floor(quantity), lineTotal: Math.floor(quantity) * l.unitPrice } : l,
  );
}

export function removeLocalLine(lines: readonly CartLine[], id: string): CartLine[] {
  return lines.filter((l) => l.id !== id);
}

/** Total d'AFFICHAGE du panier visiteur ; le vrai total est calculé par le serveur. */
export function displaySubtotal(lines: readonly CartLine[]): number {
  return lines.reduce((s, l) => s + l.lineTotal, 0);
}

export function countItems(lines: readonly CartLine[]): number {
  return lines.reduce((s, l) => s + l.quantity, 0);
}

export type MergeStrategy = 'SUM' | 'MAX' | 'SERVER_WINS';

export interface CartMergePlan {
  /** Lignes du panier visiteur absentes du panier serveur : POST /cart/items. */
  toAdd: CartItemInput[];
  /** Lignes présentes des deux côtés dont la quantité change : PATCH /cart/items/{id}. */
  toUpdate: { id: string; quantity: number }[];
}

/**
 * Plan de fusion panier visiteur → panier serveur après connexion (CDC §5.3 : « règle de fusion définie »).
 * Règle par défaut proposée (À VALIDER) : on cumule les quantités (SUM), plafonnées à `maxQuantityPerLine`.
 * Retourne des opérations à envoyer au serveur ; le serveur revalide prix et stock.
 */
export function planCartMerge(
  guest: readonly CartLine[],
  server: readonly CartLine[],
  options: { strategy?: MergeStrategy; maxQuantityPerLine?: number } = {},
): CartMergePlan {
  const strategy = options.strategy ?? 'SUM';
  const max = options.maxQuantityPerLine ?? 99;
  const serverByKey = new Map<string, CartLine>();
  for (const l of server) serverByKey.set(cartLineKey(l), l);

  const plan: CartMergePlan = { toAdd: [], toUpdate: [] };
  for (const g of guest) {
    const key = cartLineKey(g);
    const s = serverByKey.get(key);
    if (!s) {
      plan.toAdd.push({
        type: g.type,
        productId: g.productId ?? null,
        variantId: g.variantId ?? null,
        kitId: g.kitId ?? null,
        composition: g.composition ?? null,
        quantity: Math.min(g.quantity, max),
      });
      continue;
    }
    if (strategy === 'SERVER_WINS') continue;
    const target = strategy === 'SUM' ? s.quantity + g.quantity : Math.max(s.quantity, g.quantity);
    const quantity = Math.min(target, max);
    if (quantity !== s.quantity) plan.toUpdate.push({ id: s.id, quantity });
  }
  return plan;
}
