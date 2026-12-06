import { z } from 'zod';
import {
  addressInputSchema,
  cartItemInputSchema,
  cartLineKey,
  canAccessSection,
  createOrderRequestSchema,
  createTicketRequestSchema,
  initiatePaymentRequestSchema,
  kitCompositionSchema,
  loginRequestSchema,
  notificationPreferencesSchema,
  otpVerifySchema,
  productUpsertSchema,
  registerRequestSchema,
  stockMovementInputSchema,
  validateKitLocally,
  ORDER_STATUSES,
  DELIVERY_STATUSES,
  TICKET_STATUSES,
  type AdminSection,
  type Cart,
  type CartLine,
  type KitComposition,
  type KitPricePreview,
  type KitValidationError,
  type KitValidationResult,
  type Product,
  type StockItem,
  type User,
} from '@ktr/shared';
import { unitPriceOf } from './data';
import {
  buildOrderLines,
  deliveryFeeFor,
  installmentsFor,
  unitPriceForInput,
  type MockDb,
  type MockOrder,
  type MockPayment,
  type MockUser,
} from './db';
import { HttpError, compilePattern, paginate, type HandlerResult, type Route } from './http';

export interface Ctx {
  db: MockDb;
  query: URLSearchParams;
  body: unknown;
  headers: Headers;
}

type Handler = Route<Ctx>['handler'];
type RouteCtx = Parameters<Handler>[0];

/* ---------------------------- aides ---------------------------- */

function parseBody<S extends z.ZodType>(schema: S, body: unknown): z.output<S> {
  const r = schema.safeParse(body ?? {});
  if (!r.success) {
    throw new HttpError(
      422,
      'VALIDATION_ERROR',
      'Certaines informations sont invalides.',
      r.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    );
  }
  return r.data;
}

function normalizePhone(raw: string): string {
  const d = raw.replace(/[\s.-]/g, '');
  if (d.startsWith('+')) return d;
  if (d.startsWith('00')) return `+${d.slice(2)}`;
  return `+225${d}`;
}

const publicUser = (u: MockUser): User => {
  const { password: _p, prefs: _pr, addresses: _a, ...rest } = u;
  return rest;
};

function issueTokens(u: MockUser) {
  return {
    accessToken: `mock-at.${u.id}.${Date.now() + 60 * 60_000}`,
    refreshToken: `mock-rt.${u.id}`,
    tokenType: 'Bearer',
    expiresIn: 3600,
  };
}

function userFromToken(db: MockDb, ctx: Pick<Ctx, 'headers'>): MockUser | null {
  const auth = ctx.headers.get('authorization');
  if (!auth) return null;
  const m = /^Bearer mock-at\.([^.]+)\.(\d+)$/.exec(auth);
  if (!m) return null;
  if (Number(m[2]) < Date.now()) return null;
  return db.users.find((u) => u.id === m[1] && u.status === 'ACTIVE') ?? null;
}

function requireUser(c: RouteCtx): MockUser {
  const u = userFromToken(c.db, c);
  if (!u) throw new HttpError(401, 'UNAUTHENTICATED', 'Connexion requise.');
  return u;
}

function requireSection(c: RouteCtx, section: AdminSection): MockUser {
  const u = requireUser(c);
  if (!canAccessSection(u.role, section)) {
    throw new HttpError(403, 'FORBIDDEN', "Vous n'avez pas les droits pour cette action.");
  }
  return u;
}

const num = (v: string | null, d: number) => (v && !Number.isNaN(Number(v)) ? Number(v) : d);
const str = (v: string | null) => (v ?? '').trim().toLowerCase();
const page = (c: RouteCtx) => ({
  page: num(c.query.get('page'), 1),
  pageSize: num(c.query.get('pageSize'), 12),
});

function listResult<T>(items: T[], c: RouteCtx): HandlerResult {
  const { page: p, pageSize } = page(c);
  const r = paginate(items, p, pageSize);
  return { data: r.items, pagination: r.pagination };
}

const ok = (data: unknown, message = 'OK', status = 200): HandlerResult => ({ status, message, data });
const notFound = (what: string) => new HttpError(404, 'NOT_FOUND', `${what} introuvable.`);

function publicProduct(p: Product, admin = false): Product {
  return admin ? p : { ...p, stockQuantity: null };
}

function kitAvailable(db: MockDb, kitId: string): boolean {
  const kit = db.kits.find((k) => k.id === kitId);
  if (!kit?.active) return false;
  if (kit.type === 'CUSTOM') return true;
  return kit.components.every((comp) => {
    const p = db.products.find((x) => x.id === comp.productId);
    return !!p && p.active && p.inStock && (p.stockQuantity ?? 0) >= comp.quantity;
  });
}

const kitView = (db: MockDb, id: string) => {
  const k = db.kits.find((x) => x.id === id || x.slug === id);
  if (!k) throw notFound('Kit');
  return { ...k, available: kitAvailable(db, k.id) };
};

function validateComposition(db: MockDb, body: KitComposition): KitValidationResult {
  const kit = body.kitId
    ? db.kits.find((k) => k.id === body.kitId)
    : db.kits.find((k) => k.type === 'CUSTOM');
  const rules = kit?.customization;
  const lookup = (id: string) => {
    const p = db.products.find((x) => x.id === id);
    return p ? { categorySlug: p.categorySlug } : undefined;
  };
  const errors: KitValidationError[] = [];
  for (const item of body.items) {
    const p = db.products.find((x) => x.id === item.productId);
    if (!p || !p.active) {
      errors.push({
        code: 'NOT_ALLOWED',
        message: 'Un produit sélectionné est indisponible.',
        productId: item.productId,
      });
      continue;
    }
    const variant = item.variantId ? p.variants.find((x) => x.id === item.variantId) : undefined;
    if (!p.inStock || (variant && !variant.available) || (p.stockQuantity ?? 0) < item.quantity) {
      errors.push({
        code: 'OUT_OF_STOCK',
        message: `« ${p.name} » n'est pas disponible dans cette quantité.`,
        productId: p.id,
      });
    }
    if (p.maxQuantity && item.quantity > p.maxQuantity) {
      errors.push({
        code: 'QUANTITY_LIMIT',
        message: `Maximum ${p.maxQuantity} pour « ${p.name} ».`,
        productId: p.id,
      });
    }
  }
  const local = validateKitLocally(body.items, lookup, {
    requiredCategorySlugs: rules?.requiredCategorySlugs ?? ['riz', 'huile'],
    minItems: rules?.minItems ?? null,
    maxItems: rules?.maxItems ?? null,
  });
  errors.push(...local.errors);
  return { valid: errors.length === 0, errors };
}

function pricePreview(db: MockDb, body: KitComposition): KitPricePreview {
  const lines = body.items.map((i) => {
    const p = db.products.find((x) => x.id === i.productId);
    if (!p)
      throw new HttpError(422, 'VALIDATION_ERROR', 'Produit inconnu.', [
        { field: 'items', message: i.productId },
      ]);
    const variant = p.variants.find((x) => x.id === i.variantId);
    const unitPrice = unitPriceOf(p, i.variantId);
    return {
      productId: p.id,
      variantId: i.variantId ?? null,
      label: variant ? `${p.name} — ${variant.label}` : p.name,
      quantity: i.quantity,
      unitPrice,
      lineTotal: unitPrice * i.quantity,
    };
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  return { currency: 'XOF', lines, subtotal, discount: 0, total: subtotal };
}

/* ------------------------------ panier ------------------------------ */

function cartView(db: MockDb, userId: string): Cart {
  const items = db.carts.get(userId) ?? [];
  const lines: CartLine[] = items.map(({ id, input }) => {
    let label = 'Article';
    let variantLabel: string | null = null;
    let available = true;
    let issue: string | null = null;
    if (input.type === 'PRODUCT') {
      const p = db.products.find((x) => x.id === input.productId);
      const v = p?.variants.find((x) => x.id === input.variantId);
      label = p?.name ?? label;
      variantLabel = v?.label ?? null;
      available = !!p && p.inStock && (v ? v.available : true) && (p.stockQuantity ?? 0) >= input.quantity;
      if (!available) issue = 'Stock insuffisant pour cette quantité.';
    } else {
      const k = db.kits.find((x) => x.id === input.kitId);
      label = input.composition?.length ? 'Kit personnalisé' : (k?.name ?? 'Kit');
      available = input.composition?.length
        ? validateComposition(db, { items: input.composition }).valid
        : kitAvailable(db, input.kitId ?? '');
      if (!available) issue = 'Un composant du kit est indisponible.';
    }
    const unitPrice = unitPriceForInput(db, input);
    return {
      id,
      type: input.type,
      productId: input.productId ?? null,
      variantId: input.variantId ?? null,
      kitId: input.kitId ?? null,
      composition: input.composition ?? null,
      label,
      variantLabel,
      quantity: input.quantity,
      unitPrice,
      lineTotal: unitPrice * input.quantity,
      available,
      issue,
    };
  });
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const deliveryFee = deliveryFeeFor(subtotal);
  return {
    id: `cart-${userId}`,
    lines,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    currency: 'XOF',
  };
}

/* ------------------------------ paiements ------------------------------ */

function pushNotification(
  db: MockDb,
  userId: string,
  event: string,
  title: string,
  body: string,
  orderId: string | null,
) {
  db.notifications.unshift({
    id: db.nextId('n'),
    userId,
    event,
    title,
    body,
    orderId,
    readAt: null,
    createdAt: new Date().toISOString(),
  });
}

function addTimeline(
  db: MockDb,
  orderId: string,
  e: {
    domain: 'ORDER' | 'PAYMENT' | 'DELIVERY';
    actor: 'CUSTOMER' | 'ADMIN' | 'DELIVERY' | 'SYSTEM';
    from?: string | null;
    to: string;
    label: string;
    reason?: string | null;
  },
) {
  const list = db.timelines.get(orderId) ?? [];
  list.push({
    id: db.nextId('tl'),
    at: new Date().toISOString(),
    domain: e.domain,
    actor: e.actor,
    fromStatus: e.from ?? null,
    toStatus: e.to,
    label: e.label,
    reason: e.reason ?? null,
  });
  db.timelines.set(orderId, list);
}

function settlePayment(db: MockDb, pay: MockPayment) {
  if (pay.status !== 'PENDING' && pay.status !== 'CREATED') return;
  pay.polls += 1;
  if (pay.polls < 3) return;
  const order = db.orders.find((o) => o.id === pay.orderId);
  if (!order) return;
  if (pay.payerPhone.replace(/\D/g, '').endsWith('98')) {
    pay.status = 'VERIFYING'; // démo : résultat incertain, aucune nouvelle tentative possible
    order.paymentStatus = 'VERIFYING';
    return;
  }
  if (pay.payerPhone.replace(/\D/g, '').endsWith('99')) {
    pay.status = 'FAILED';
    pay.failureReason = 'Solde insuffisant (simulation).';
    order.paymentStatus = 'FAILED';
    addTimeline(db, order.id, {
      domain: 'PAYMENT',
      actor: 'SYSTEM',
      from: 'PENDING',
      to: 'FAILED',
      label: 'Paiement échoué',
      reason: pay.failureReason,
    });
    pushNotification(
      db,
      order.userId,
      'PAYMENT_FAILED',
      'Paiement échoué',
      `Le paiement pour ${order.reference} a échoué. Vous pouvez réessayer.`,
      order.id,
    );
    return;
  }
  pay.status = 'CONFIRMED';
  pay.externalReference = `EXT-${pay.id.toUpperCase()}`;
  order.paidAmount += pay.amount;
  order.balance = Math.max(0, order.total - order.paidAmount);
  order.paymentStatus = 'CONFIRMED';
  if (order.paymentPlan === 'INSTALLMENTS')
    order.installments = installmentsFor(order.total, order.createdAt, order.paidAmount);
  const full = order.balance === 0;
  const from = order.status;
  order.status = full ? 'PAID' : 'PARTIALLY_PAID';
  addTimeline(db, order.id, {
    domain: 'PAYMENT',
    actor: 'SYSTEM',
    from: 'PENDING',
    to: 'CONFIRMED',
    label: full ? 'Paiement intégral confirmé' : 'Versement confirmé',
  });
  addTimeline(db, order.id, {
    domain: 'ORDER',
    actor: 'SYSTEM',
    from,
    to: order.status,
    label: full ? 'Commande payée' : 'Commande partiellement payée',
  });
  pushNotification(
    db,
    order.userId,
    full ? 'PAYMENT_FULL' : 'PAYMENT_PARTIAL',
    full ? 'Paiement intégral confirmé' : 'Versement confirmé',
    full
      ? `Merci ! ${order.reference} est payée, nous préparons votre commande.`
      : `Solde restant sur ${order.reference} : ${order.balance} F CFA.`,
    order.id,
  );
}

function publicOrder(o: MockOrder) {
  const { userId: _u, ...rest } = o;
  return rest;
}

function ownOrder(c: RouteCtx, user: MockUser, id: string): MockOrder {
  const o = c.db.orders.find((x) => x.id === id);
  if (!o || (o.userId !== user.id && user.role === 'CUSTOMER')) throw notFound('Commande');
  return o;
}

function idempotent(c: RouteCtx, user: MockUser, scope: string, run: () => HandlerResult): HandlerResult {
  const key = c.headers.get('idempotency-key');
  if (!key) throw new HttpError(400, 'VALIDATION_ERROR', 'En-tête Idempotency-Key requis.');
  const k = `${user.id}:${scope}:${key}`;
  const hit = c.db.idempotency.get(k);
  if (hit) return { status: hit.status, message: 'Requête déjà traitée (idempotence).', data: hit.body };
  const res = run();
  c.db.idempotency.set(k, { status: res.status ?? 200, body: res.data });
  return res;
}

/* ------------------------------ routes ------------------------------ */

export function buildRoutes(): Route<Ctx>[] {
  const routes: Route<Ctx>[] = [];
  const on = (method: string, pattern: string, handler: Handler) => {
    routes.push({ method, pattern, ...compilePattern(pattern), handler });
  };

  /* --- auth --- */
  on('POST', '/auth/register', (c) => {
    const b = parseBody(registerRequestSchema, c.body);
    const phone = normalizePhone(b.phone);
    if (c.db.users.some((u) => u.phone === phone))
      throw new HttpError(409, 'CONFLICT', 'Ce numéro est déjà utilisé.', [
        { field: 'phone', message: 'Numéro déjà utilisé' },
      ]);
    if (!b.password)
      throw new HttpError(422, 'VALIDATION_ERROR', 'Mot de passe requis (démo).', [
        { field: 'password', message: 'Mot de passe requis' },
      ]);
    const u: MockUser = {
      id: c.db.nextId('u'),
      name: b.name,
      phone,
      email: b.email || null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      password: b.password,
      prefs: { sms: true, email: false, push: false },
      addresses: [],
    };
    c.db.users.push(u);
    return ok({ user: publicUser(u), tokens: issueTokens(u) }, 'Compte créé.', 201);
  });
  on('POST', '/auth/login', (c) => {
    const b = parseBody(loginRequestSchema, c.body);
    const id = b.identifier.trim().toLowerCase();
    const u = c.db.users.find(
      (x) => x.email?.toLowerCase() === id || x.phone === normalizePhone(b.identifier),
    );
    if (!u || u.password !== b.password)
      throw new HttpError(401, 'UNAUTHENTICATED', 'Identifiants incorrects.');
    if (u.status !== 'ACTIVE') throw new HttpError(403, 'FORBIDDEN', 'Compte désactivé.');
    return ok({ user: publicUser(u), tokens: issueTokens(u) }, 'Connecté.');
  });
  on('POST', '/auth/otp/request', () => ok(null, 'Code envoyé (démo : utilisez 123456).'));
  on('POST', '/auth/otp/verify', (c) => {
    const b = parseBody(otpVerifySchema, c.body);
    if (b.code !== '123456') throw new HttpError(401, 'UNAUTHENTICATED', 'Code invalide.');
    const id = b.identifier.trim().toLowerCase();
    const u = c.db.users.find(
      (x) => x.email?.toLowerCase() === id || x.phone === normalizePhone(b.identifier),
    );
    if (!u) throw new HttpError(404, 'NOT_FOUND', 'Aucun compte pour cet identifiant.');
    return ok({ user: publicUser(u), tokens: issueTokens(u) });
  });
  on('POST', '/auth/refresh', (c) => {
    const rt = (c.body as { refreshToken?: string } | null)?.refreshToken ?? '';
    const m = /^mock-rt\.(.+)$/.exec(rt);
    const u = m && c.db.users.find((x) => x.id === m[1] && x.status === 'ACTIVE');
    if (!u) throw new HttpError(401, 'UNAUTHENTICATED', 'Session expirée.');
    return ok(issueTokens(u));
  });
  on('POST', '/auth/logout', () => ok(null, 'Déconnecté.'));

  /* --- compte --- */
  on('GET', '/me', (c) => ok(publicUser(requireUser(c))));
  on('PATCH', '/me', (c) => {
    const u = requireUser(c);
    const b = parseBody(
      z.object({
        name: z.string().min(2).optional(),
        email: z.string().email().nullable().optional(),
        phone: z.string().optional(),
      }),
      c.body,
    );
    if (b.name) u.name = b.name;
    if (b.email !== undefined) u.email = b.email;
    if (b.phone) u.phone = normalizePhone(b.phone);
    return ok(publicUser(u), 'Profil mis à jour.');
  });
  on('GET', '/me/addresses', (c) => ok(requireUser(c).addresses));
  on('POST', '/me/addresses', (c) => {
    const u = requireUser(c);
    const b = parseBody(addressInputSchema, c.body);
    const a = { ...b, phone: normalizePhone(b.phone), details: b.details ?? null, id: c.db.nextId('addr') };
    if (a.isDefault || u.addresses.length === 0) {
      u.addresses.forEach((x) => (x.isDefault = false));
      a.isDefault = true;
    }
    u.addresses.push(a);
    return ok(a, 'Adresse ajoutée.', 201);
  });
  on('PATCH', '/me/addresses/:id', (c) => {
    const u = requireUser(c);
    const a = u.addresses.find((x) => x.id === c.params['id']);
    if (!a) throw notFound('Adresse');
    const b = parseBody(addressInputSchema.partial(), c.body);
    Object.assign(a, b);
    if (b.isDefault) u.addresses.forEach((x) => (x.isDefault = x.id === a.id));
    return ok(a, 'Adresse mise à jour.');
  });
  on('DELETE', '/me/addresses/:id', (c) => {
    const u = requireUser(c);
    u.addresses = u.addresses.filter((x) => x.id !== c.params['id']);
    return ok(null, 'Adresse supprimée.');
  });
  on('GET', '/me/notifications', (c) => {
    const u = requireUser(c);
    return listResult(
      c.db.notifications.filter((n) => n.userId === u.id).map(({ userId: _u, ...n }) => n),
      c,
    );
  });
  on('PATCH', '/me/notifications/:id', (c) => {
    const u = requireUser(c);
    const n = c.db.notifications.find((x) => x.id === c.params['id'] && x.userId === u.id);
    if (!n) throw notFound('Notification');
    n.readAt = new Date().toISOString();
    const { userId: _u, ...rest } = n;
    return ok(rest);
  });
  on('GET', '/me/notification-preferences', (c) => ok(requireUser(c).prefs));
  on('PATCH', '/me/notification-preferences', (c) => {
    const u = requireUser(c);
    u.prefs = { ...u.prefs, ...parseBody(notificationPreferencesSchema.partial(), c.body) };
    return ok(u.prefs, 'Préférences enregistrées.');
  });

  /* --- catalogue --- */
  on('GET', '/categories', (c) =>
    listResult(
      c.db.categories.filter((x) => x.active),
      { ...c, query: new URLSearchParams({ pageSize: '100' }) },
    ),
  );
  on('GET', '/products', (c) => {
    const q = str(c.query.get('q'));
    const cat = c.query.get('categorySlug');
    const min = c.query.get('minPrice');
    const max = c.query.get('maxPrice');
    let items = c.db.products.filter((p) => p.active);
    if (q) items = items.filter((p) => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
    if (cat) items = items.filter((p) => p.categorySlug === cat);
    if (c.query.get('available') === 'true') items = items.filter((p) => p.inStock);
    if (c.query.get('featured') === 'true') items = items.filter((p) => p.featured);
    if (min) items = items.filter((p) => p.price >= Number(min));
    if (max) items = items.filter((p) => p.price <= Number(max));
    const sort = c.query.get('sort');
    items = [...items];
    if (sort === 'price_asc') items.sort((a, b) => a.price - b.price);
    else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price);
    else if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return listResult(
      items.map((p) => publicProduct(p)),
      c,
    );
  });
  on('GET', '/products/:id', (c) => {
    const p = c.db.products.find((x) => (x.id === c.params['id'] || x.slug === c.params['id']) && x.active);
    if (!p) throw notFound('Produit');
    return ok(publicProduct(p));
  });
  on('GET', '/kits', (c) =>
    listResult(
      c.db.kits.filter((k) => k.active).map((k) => kitView(c.db, k.id)),
      c,
    ),
  );
  on('GET', '/kits/:id', (c) => ok(kitView(c.db, c.params['id'] ?? '')));
  on('POST', '/kits/validate', (c) => ok(validateComposition(c.db, parseBody(kitCompositionSchema, c.body))));
  on('POST', '/kits/price-preview', (c) => ok(pricePreview(c.db, parseBody(kitCompositionSchema, c.body))));

  /* --- panier --- */
  on('GET', '/cart', (c) => ok(cartView(c.db, requireUser(c).id)));
  on('POST', '/cart/items', (c) => {
    const u = requireUser(c);
    const input = parseBody(cartItemInputSchema, c.body);
    if (input.type === 'PRODUCT') {
      const p = c.db.products.find((x) => x.id === input.productId && x.active);
      if (!p) throw notFound('Produit');
      if (!p.inStock) throw new HttpError(409, 'OUT_OF_STOCK', `« ${p.name} » est en rupture de stock.`);
    } else if (input.composition?.length) {
      const v = validateComposition(c.db, { items: input.composition });
      if (!v.valid)
        throw new HttpError(
          422,
          'KIT_RULE_VIOLATION',
          v.errors[0]?.message ?? 'Kit invalide.',
          v.errors.map((e) => ({ field: 'composition', code: e.code, message: e.message })),
        );
    } else if (!kitAvailable(c.db, input.kitId ?? '')) {
      throw new HttpError(409, 'OUT_OF_STOCK', "Ce kit n'est pas disponible actuellement.");
    }
    const items = c.db.carts.get(u.id) ?? [];
    const key = cartLineKey(input);
    const existing = items.find((i) => cartLineKey(i.input) === key);
    if (existing) existing.input.quantity += input.quantity;
    else items.push({ id: c.db.nextId('ci'), input });
    c.db.carts.set(u.id, items);
    return ok(cartView(c.db, u.id), 'Article ajouté.', 201);
  });
  on('PATCH', '/cart/items/:id', (c) => {
    const u = requireUser(c);
    const items = c.db.carts.get(u.id) ?? [];
    const item = items.find((i) => i.id === c.params['id']);
    if (!item) throw notFound('Ligne de panier');
    const { quantity } = parseBody(z.object({ quantity: z.number().int().min(0) }), c.body);
    if (quantity === 0)
      c.db.carts.set(
        u.id,
        items.filter((i) => i.id !== item.id),
      );
    else item.input.quantity = quantity;
    return ok(cartView(c.db, u.id));
  });
  on('DELETE', '/cart/items/:id', (c) => {
    const u = requireUser(c);
    c.db.carts.set(
      u.id,
      (c.db.carts.get(u.id) ?? []).filter((i) => i.id !== c.params['id']),
    );
    return ok(cartView(c.db, u.id));
  });

  /* --- commandes --- */
  on('POST', '/orders', (c) =>
    idempotent(c, requireUser(c), 'orders', () => {
      const u = requireUser(c);
      const b = parseBody(createOrderRequestSchema, c.body);
      const cart = cartView(c.db, u.id);
      if (cart.lines.length === 0) throw new HttpError(422, 'VALIDATION_ERROR', 'Votre panier est vide.');
      const bad = cart.lines.find((l) => !l.available);
      if (bad)
        throw new HttpError(
          409,
          'OUT_OF_STOCK',
          `« ${bad.label} » n'est plus disponible dans cette quantité.`,
        );
      const addr = u.addresses.find((a) => a.id === b.addressId);
      if (!addr)
        throw new HttpError(422, 'VALIDATION_ERROR', 'Adresse de livraison invalide ou incomplète.', [
          { field: 'addressId', message: 'Adresse requise' },
        ]);
      if (b.expectedTotal !== undefined && b.expectedTotal !== cart.total) {
        throw new HttpError(
          409,
          'PRICE_CHANGED',
          `Le total a changé (${cart.total} F CFA). Vérifiez votre panier.`,
        );
      }
      const inputs = (c.db.carts.get(u.id) ?? []).map((i) => i.input);
      const lines = buildOrderLines(c.db, inputs);
      const id = c.db.nextId('o');
      const createdAt = new Date().toISOString();
      const n = c.db.orders.length + 1;
      const { id: _id, isDefault: _d, ...snapshot } = addr;
      const order: MockOrder = {
        id,
        userId: u.id,
        reference: `KTR-${createdAt.slice(2, 4)}${createdAt.slice(5, 7)}-${String(n).padStart(4, '0')}`,
        status: 'PENDING_PAYMENT',
        paymentStatus: null,
        deliveryStatus: 'NOT_PLANNED',
        paymentPlan: b.paymentPlan,
        lines,
        address: snapshot,
        subtotal: cart.subtotal,
        deliveryFee: cart.deliveryFee,
        total: cart.total,
        paidAmount: 0,
        balance: cart.total,
        installments: b.paymentPlan === 'INSTALLMENTS' ? installmentsFor(cart.total, createdAt, 0) : [],
        note: b.note ?? null,
        cancellationRequested: false,
        createdAt,
        customerName: u.name,
      };
      c.db.orders.unshift(order);
      addTimeline(c.db, id, {
        domain: 'ORDER',
        actor: 'CUSTOMER',
        to: 'PENDING_PAYMENT',
        label: 'Commande reçue',
      });
      pushNotification(
        c.db,
        u.id,
        'ORDER_RECEIVED',
        'Commande reçue',
        `Votre commande ${order.reference} a bien été reçue. Réglez-la pour lancer la préparation.`,
        id,
      );
      c.db.carts.set(u.id, []);
      return ok(publicOrder(order), 'Commande créée.', 201);
    }),
  );
  on('GET', '/orders', (c) => {
    const u = requireUser(c);
    const status = c.query.get('status');
    const items = c.db.orders
      .filter((o) => o.userId === u.id && (!status || o.status === status))
      .map(publicOrder);
    return listResult(items, c);
  });
  on('GET', '/orders/:id', (c) => ok(publicOrder(ownOrder(c, requireUser(c), c.params['id'] ?? ''))));
  on('GET', '/orders/:id/timeline', (c) => {
    const o = ownOrder(c, requireUser(c), c.params['id'] ?? '');
    return ok([...(c.db.timelines.get(o.id) ?? [])].sort((a, b) => a.at.localeCompare(b.at)));
  });
  on('POST', '/orders/:id/cancel-request', (c) => {
    const o = ownOrder(c, requireUser(c), c.params['id'] ?? '');
    const reason = (c.body as { reason?: string } | null)?.reason ?? null;
    o.cancellationRequested = true;
    addTimeline(c.db, o.id, {
      domain: 'ORDER',
      actor: 'CUSTOMER',
      from: o.status,
      to: o.status,
      label: "Demande d'annulation envoyée",
      reason,
    });
    return ok(publicOrder(o), "Demande d'annulation enregistrée : l'administration va l'examiner.");
  });

  /* --- paiements --- */
  on('POST', '/payments/initiate', (c) =>
    idempotent(c, requireUser(c), 'payments', () => {
      const u = requireUser(c);
      const b = parseBody(initiatePaymentRequestSchema, c.body);
      const order = ownOrder(c, u, b.orderId);
      if (!['PENDING_PAYMENT', 'PARTIALLY_PAID'].includes(order.status))
        throw new HttpError(409, 'CONFLICT', "Cette commande n'attend pas de paiement.");
      if (
        c.db.payments.some(
          (p) => p.orderId === order.id && ['PENDING', 'VERIFYING', 'CREATED'].includes(p.status),
        )
      ) {
        throw new HttpError(
          409,
          'PAYMENT_PENDING_VERIFICATION',
          'Un paiement est déjà en cours pour cette commande. Patientez avant de réessayer.',
        );
      }
      const nextInst = order.installments.find((i) => i.receivedAmount < i.expectedAmount);
      const amount =
        b.amount ?? (nextInst ? nextInst.expectedAmount - nextInst.receivedAmount : order.balance);
      if (amount <= 0 || amount > order.balance)
        throw new HttpError(422, 'VALIDATION_ERROR', 'Montant invalide.', [
          { field: 'amount', message: `Maximum ${order.balance} F CFA` },
        ]);
      const payment: MockPayment = {
        id: c.db.nextId('pay'),
        orderId: order.id,
        orderReference: order.reference,
        userId: u.id,
        provider: b.provider,
        amount,
        status: 'PENDING',
        installmentId: nextInst?.id ?? null,
        externalReference: null,
        failureReason: null,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 10 * 60_000).toISOString(),
        payerPhone: normalizePhone(b.payerPhone),
        polls: 0,
      };
      c.db.payments.unshift(payment);
      order.paymentStatus = 'PENDING';
      addTimeline(c.db, order.id, {
        domain: 'PAYMENT',
        actor: 'CUSTOMER',
        to: 'PENDING',
        label: `Paiement ${b.provider === 'WAVE' ? 'Wave' : 'Orange Money'} initié`,
      });
      const { userId: _u, payerPhone: _p, polls: _n, ...pub } = payment;
      return ok(
        {
          payment: pub,
          nextAction:
            b.provider === 'WAVE'
              ? {
                  type: 'REDIRECT',
                  url: `https://pay.example.invalid/wave/${payment.id}`,
                  message: 'Confirmez le paiement dans l’application Wave.',
                }
              : {
                  type: 'USSD_PUSH',
                  url: null,
                  message: 'Validez le paiement sur votre téléphone Orange Money.',
                },
        },
        'Paiement initié.',
        201,
      );
    }),
  );
  on('GET', '/payments/:id', (c) => {
    const u = requireUser(c);
    const p = c.db.payments.find((x) => x.id === c.params['id']);
    if (!p || (p.userId !== u.id && u.role === 'CUSTOMER')) throw notFound('Paiement');
    settlePayment(c.db, p);
    const { userId: _u, payerPhone: _p, polls: _n, ...pub } = p;
    return ok(pub);
  });
  on('GET', '/payments', (c) => {
    const u = requireUser(c);
    return listResult(
      c.db.payments
        .filter((p) => p.userId === u.id)
        .map(({ userId: _u, payerPhone: _p, polls: _n, ...pub }) => pub),
      c,
    );
  });

  /* --- réclamations --- */
  on('GET', '/tickets', (c) => {
    const u = requireUser(c);
    return listResult(
      c.db.tickets.filter((t) => t.userId === u.id).map(({ userId: _u, ...t }) => t),
      c,
    );
  });
  on('GET', '/tickets/:id', (c) => {
    const u = requireUser(c);
    const t = c.db.tickets.find((x) => x.id === c.params['id'] && x.userId === u.id);
    if (!t) throw notFound('Réclamation');
    const { userId: _u, ...rest } = t;
    return ok(rest);
  });
  on('POST', '/tickets', (c) => {
    const u = requireUser(c);
    const b = parseBody(createTicketRequestSchema, c.body);
    const order = b.orderId ? c.db.orders.find((o) => o.id === b.orderId && o.userId === u.id) : undefined;
    const createdAt = new Date().toISOString();
    const t = {
      id: c.db.nextId('t'),
      userId: u.id,
      reference: `REC-${String(c.db.tickets.length + 1).padStart(4, '0')}`,
      orderId: order?.id ?? null,
      orderReference: order?.reference ?? null,
      reason: b.reason,
      description: b.description,
      status: 'OPEN' as const,
      customerName: u.name,
      messages: [{ id: c.db.nextId('m'), author: 'CUSTOMER' as const, body: b.description, createdAt }],
      createdAt,
    };
    c.db.tickets.unshift(t);
    const { userId: _u, ...rest } = t;
    return ok(rest, 'Réclamation enregistrée.', 201);
  });

  /* --- administration (droits vérifiés côté « serveur » mock) --- */
  on('GET', '/admin/reports/dashboard', (c) => {
    requireSection(c, 'dashboard');
    const ordersByStatus: Record<string, number> = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
    for (const o of c.db.orders) ordersByStatus[o.status] = (ordersByStatus[o.status] ?? 0) + 1;
    const live = c.db.orders.filter((o) => o.status !== 'CANCELLED');
    const qty = new Map<string, number>();
    for (const o of live) for (const l of o.lines) qty.set(l.label, (qty.get(l.label) ?? 0) + l.quantity);
    return ok({
      ordersByStatus,
      revenueConfirmed: c.db.payments
        .filter((p) => p.status === 'CONFIRMED')
        .reduce((s, p) => s + p.amount, 0),
      outstandingBalance: live.reduce((s, o) => s + o.balance, 0),
      lowStockCount: c.db.products.filter((p) => (p.stockQuantity ?? 0) <= 20).length,
      openTickets: c.db.tickets.filter((t) => t.status === 'OPEN' || t.status === 'IN_PROGRESS').length,
      topProducts: [...qty.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([name, quantity]) => ({ name, quantity })),
    });
  });
  on('GET', '/admin/products', (c) => {
    requireSection(c, 'products');
    const q = str(c.query.get('q'));
    return listResult(
      c.db.products.filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)),
      c,
    );
  });
  on('POST', '/admin/products', (c) => {
    requireSection(c, 'products');
    const b = parseBody(productUpsertSchema, c.body);
    const cat = c.db.categories.find((x) => x.id === b.categoryId);
    if (!cat)
      throw new HttpError(422, 'VALIDATION_ERROR', 'Catégorie inconnue.', [
        { field: 'categoryId', message: 'Catégorie inconnue' },
      ]);
    const p: Product = {
      id: c.db.nextId('p'),
      sku: b.sku,
      slug: b.sku.toLowerCase(),
      name: b.name,
      brand: 'KTR AGRO',
      shortDescription: '',
      description: b.description ?? '',
      categoryId: cat.id,
      categorySlug: cat.slug,
      categoryName: cat.name,
      images: [],
      price: b.price,
      promoPrice: null,
      promoEndsAt: null,
      unit: 'unité',
      minQuantity: 1,
      maxQuantity: null,
      variants: [],
      inStock: (b.stockQuantity ?? 0) > 0,
      stockQuantity: b.stockQuantity ?? 0,
      active: b.active ?? true,
      featured: false,
      details: null,
    };
    c.db.products.unshift(p);
    return ok(p, 'Produit créé.', 201);
  });
  on('PATCH', '/admin/products/:id', (c) => {
    requireSection(c, 'products');
    const p = c.db.products.find((x) => x.id === c.params['id']);
    if (!p) throw notFound('Produit');
    const b = parseBody(productUpsertSchema.partial(), c.body);
    Object.assign(p, b);
    if (b.stockQuantity !== undefined) p.inStock = b.stockQuantity > 0;
    return ok(p, 'Produit mis à jour.');
  });
  on('DELETE', '/admin/products/:id', (c) => {
    requireSection(c, 'products');
    c.db.products = c.db.products.filter((x) => x.id !== c.params['id']);
    return ok(null, 'Produit supprimé.');
  });
  on('GET', '/admin/kits', (c) => {
    requireSection(c, 'kits');
    return listResult(
      c.db.kits.map((k) => kitView(c.db, k.id)),
      c,
    );
  });
  on('POST', '/admin/kits', (c) => {
    requireSection(c, 'kits');
    const b = (c.body ?? {}) as Partial<(typeof c.db.kits)[number]>;
    if (!b.name)
      throw new HttpError(422, 'VALIDATION_ERROR', 'Nom requis.', [{ field: 'name', message: 'Nom requis' }]);
    const k = {
      id: c.db.nextId('kit'),
      slug: b.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      type: 'PREDEFINED' as const,
      name: b.name,
      description: b.description ?? '',
      images: [],
      pricingMode: 'FIXED' as const,
      price: b.price ?? 0,
      components: b.components ?? [],
      available: true,
      active: true,
      customization: null,
    };
    c.db.kits.push(k);
    return ok(k, 'Kit créé.', 201);
  });
  on('PATCH', '/admin/kits/:id', (c) => {
    requireSection(c, 'kits');
    const k = c.db.kits.find((x) => x.id === c.params['id']);
    if (!k) throw notFound('Kit');
    Object.assign(k, c.body ?? {});
    return ok(k, 'Kit mis à jour.');
  });
  on('DELETE', '/admin/kits/:id', (c) => {
    requireSection(c, 'kits');
    c.db.kits = c.db.kits.filter((x) => x.id !== c.params['id']);
    return ok(null, 'Kit supprimé.');
  });
  on('GET', '/admin/orders', (c) => {
    requireSection(c, 'orders');
    const status = c.query.get('status');
    const q = str(c.query.get('q'));
    return listResult(
      c.db.orders
        .filter(
          (o) =>
            (!status || o.status === status) &&
            (!q || o.reference.toLowerCase().includes(q) || (o.customerName ?? '').toLowerCase().includes(q)),
        )
        .map(publicOrder),
      c,
    );
  });
  on('GET', '/admin/orders/:id', (c) => {
    requireSection(c, 'orders');
    const o = c.db.orders.find((x) => x.id === c.params['id']);
    if (!o) throw notFound('Commande');
    return ok(publicOrder(o));
  });
  on('PATCH', '/admin/orders/:id', (c) => {
    requireSection(c, 'orders');
    const o = c.db.orders.find((x) => x.id === c.params['id']);
    if (!o) throw notFound('Commande');
    const b = parseBody(z.object({ status: z.enum(ORDER_STATUSES), reason: z.string().optional() }), c.body);
    if (['PREPARING', 'READY_TO_SHIP'].includes(b.status) && o.balance > 0) {
      throw new HttpError(
        409,
        'CONFLICT',
        'Préparation impossible : paiement intégral non confirmé (règle CDC par défaut).',
      );
    }
    addTimeline(c.db, o.id, {
      domain: 'ORDER',
      actor: 'ADMIN',
      from: o.status,
      to: b.status,
      label: `Statut : ${b.status}`,
      reason: b.reason ?? null,
    });
    o.status = b.status;
    return ok(publicOrder(o), 'Statut mis à jour.');
  });
  on('GET', '/admin/stocks', (c) => {
    requireSection(c, 'stocks');
    const items: StockItem[] = c.db.products.map((p) => ({
      productId: p.id,
      sku: p.sku,
      name: p.name,
      quantity: p.stockQuantity ?? 0,
      reserved: Math.min(p.stockQuantity ?? 0, 5),
      alertThreshold: 20,
    }));
    return listResult(items, c);
  });
  on('POST', '/admin/stock-movements', (c) => {
    requireSection(c, 'stocks');
    const b = parseBody(stockMovementInputSchema, c.body);
    const p = c.db.products.find((x) => x.id === b.productId);
    if (!p) throw notFound('Produit');
    const delta =
      b.type === 'OUT' ? -Math.abs(b.quantity) : b.type === 'IN' ? Math.abs(b.quantity) : b.quantity;
    p.stockQuantity = Math.max(0, (p.stockQuantity ?? 0) + delta);
    p.inStock = p.stockQuantity > 0;
    const item: StockItem = {
      productId: p.id,
      sku: p.sku,
      name: p.name,
      quantity: p.stockQuantity,
      reserved: 0,
      alertThreshold: 20,
    };
    return ok(item, 'Mouvement enregistré.', 201);
  });
  on('GET', '/admin/deliveries', (c) => {
    const u = requireSection(c, 'deliveries');
    const items = c.db.deliveries.filter((d) => u.role !== 'DELIVERY_AGENT' || d.agentName === u.name);
    const status = c.query.get('status');
    return listResult(
      items.filter((d) => !status || d.status === status),
      c,
    );
  });
  on('PATCH', '/admin/deliveries/:id', (c) => {
    requireSection(c, 'deliveries');
    const d = c.db.deliveries.find((x) => x.id === c.params['id']);
    if (!d) throw notFound('Livraison');
    const b = parseBody(
      z.object({
        status: z.enum(DELIVERY_STATUSES).optional(),
        agentName: z.string().optional(),
        scheduledAt: z.string().optional(),
      }),
      c.body,
    );
    if (b.status && b.status !== d.status) {
      addTimeline(c.db, d.orderId, {
        domain: 'DELIVERY',
        actor: 'ADMIN',
        from: d.status,
        to: b.status,
        label: `Livraison : ${b.status}`,
      });
      const o = c.db.orders.find((x) => x.id === d.orderId);
      if (o) {
        o.deliveryStatus = b.status;
        if (b.status === 'DELIVERED') o.status = 'COMPLETED';
      }
    }
    Object.assign(d, b);
    return ok(d, 'Livraison mise à jour.');
  });
  on('GET', '/admin/payments', (c) => {
    requireSection(c, 'payments');
    return listResult(
      c.db.payments.map(({ userId: _u, payerPhone: _p, polls: _n, ...pub }) => pub),
      c,
    );
  });
  on('GET', '/admin/tickets', (c) => {
    requireSection(c, 'tickets');
    const status = c.query.get('status');
    return listResult(
      c.db.tickets.filter((t) => !status || t.status === status).map(({ userId: _u, ...t }) => t),
      c,
    );
  });
  on('PATCH', '/admin/tickets/:id', (c) => {
    requireSection(c, 'tickets');
    const t = c.db.tickets.find((x) => x.id === c.params['id']);
    if (!t) throw notFound('Réclamation');
    const b = parseBody(
      z.object({ status: z.enum(TICKET_STATUSES).optional(), reply: z.string().min(1).optional() }),
      c.body,
    );
    if (b.status) t.status = b.status;
    if (b.reply)
      t.messages.push({
        id: c.db.nextId('m'),
        author: 'STAFF',
        body: b.reply,
        createdAt: new Date().toISOString(),
      });
    const { userId: _u, ...rest } = t;
    return ok(rest, 'Réclamation mise à jour.');
  });
  on('GET', '/admin/users', (c) => {
    requireSection(c, 'users');
    return listResult(c.db.users.map(publicUser), c);
  });
  on('PATCH', '/admin/users/:id', (c) => {
    requireSection(c, 'users');
    const u = c.db.users.find((x) => x.id === c.params['id']);
    if (!u) throw notFound('Utilisateur');
    const b = parseBody(
      z.object({ role: z.string().optional(), status: z.enum(['ACTIVE', 'DISABLED']).optional() }),
      c.body,
    );
    if (b.role) u.role = b.role as MockUser['role'];
    if (b.status) u.status = b.status;
    return ok(publicUser(u), 'Utilisateur mis à jour.');
  });

  return routes;
}
