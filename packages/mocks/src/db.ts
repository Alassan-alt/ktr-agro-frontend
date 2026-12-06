import {
  type Address,
  type CartItemInput,
  type Delivery,
  type Kit,
  type Notification,
  type NotificationPreferences,
  type Order,
  type Payment,
  type Product,
  type Role,
  type Ticket,
  type TimelineEvent,
  type User,
} from '@ktr/shared';
import { CATEGORIES, KITS, PRODUCTS, unitPriceOf } from './data';

export interface MockUser extends User {
  password: string;
  prefs: NotificationPreferences;
  addresses: Address[];
}
export type MockOrder = Order & { userId: string };
export type MockPayment = Payment & { userId: string; payerPhone: string; polls: number };
export type MockNotification = Notification & { userId: string };
export type MockTicket = Ticket & { userId: string };
export interface ServerCartItem {
  id: string;
  input: CartItemInput;
}

export const DELIVERY_FEE = 1500;
export const FREE_DELIVERY_FROM = 30000;

const DAY = 86_400_000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3_600_000).toISOString();
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export interface MockDb {
  categories: typeof CATEGORIES;
  products: Product[];
  kits: Kit[];
  users: MockUser[];
  orders: MockOrder[];
  timelines: Map<string, TimelineEvent[]>;
  payments: MockPayment[];
  deliveries: Delivery[];
  notifications: MockNotification[];
  tickets: MockTicket[];
  carts: Map<string, ServerCartItem[]>;
  idempotency: Map<string, { status: number; body: unknown }>;
  seq: { n: number };
  nextId(prefix: string): string;
}

export function unitPriceForInput(db: MockDb, input: CartItemInput): number {
  if (input.type === 'PRODUCT') {
    const p = db.products.find((x) => x.id === input.productId);
    return p ? unitPriceOf(p, input.variantId) : 0;
  }
  if (input.composition?.length) {
    return input.composition.reduce((s, c) => {
      const p = db.products.find((x) => x.id === c.productId);
      return s + (p ? unitPriceOf(p, c.variantId) * c.quantity : 0);
    }, 0);
  }
  return db.kits.find((k) => k.id === input.kitId)?.price ?? 0;
}

export function deliveryFeeFor(subtotal: number): number {
  return subtotal === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
}

function staff(id: string, name: string, email: string, role: Role): MockUser {
  return {
    id,
    name,
    email,
    phone: null,
    role,
    status: 'ACTIVE',
    createdAt: ago(120),
    password: 'admin1234',
    prefs: { sms: false, email: true, push: false },
    addresses: [],
  };
}

export function createMockDb(): MockDb {
  const seq = { n: 1000 };
  const nextId = (prefix: string) => `${prefix}_${++seq.n}`;

  const awa: MockUser = {
    id: 'u-awa',
    name: 'Awa Koné',
    phone: '+2250700000000',
    email: 'awa@example.ci',
    role: 'CUSTOMER',
    status: 'ACTIVE',
    createdAt: ago(60),
    password: 'demo1234',
    prefs: { sms: true, email: true, push: false },
    addresses: [
      {
        id: 'addr-1',
        label: 'Maison',
        recipientName: 'Awa Koné',
        phone: '+2250700000000',
        commune: 'Cocody',
        quarter: 'Riviera Palmeraie',
        street: 'Rue des Jasmins, villa 12',
        details: 'Portail bleu, près de la pharmacie',
        isDefault: true,
      },
      {
        id: 'addr-2',
        label: 'Bureau',
        recipientName: 'Awa Koné',
        phone: '+2250700000000',
        commune: 'Plateau',
        quarter: 'Centre',
        street: 'Avenue Franchet d’Esperey, immeuble Alpha',
        details: null,
        isDefault: false,
      },
    ],
  };
  const customers: MockUser[] = [
    awa,
    {
      ...awa,
      id: 'u-kouame',
      name: 'Yao Kouamé',
      phone: '+2250500000001',
      email: 'yao@example.ci',
      addresses: [],
      prefs: { sms: true, email: false, push: false },
    },
    {
      ...awa,
      id: 'u-fatou',
      name: 'Fatou Traoré',
      phone: '+2250100000002',
      email: 'fatou@example.ci',
      addresses: [],
      prefs: { sms: true, email: false, push: true },
    },
  ];
  const users: MockUser[] = [
    ...customers,
    staff('s-admin', 'Direction KTR', 'admin@ktr-agro.test', 'SUPER_ADMIN'),
    staff('s-catalog', 'Mariam (catalogue)', 'catalogue@ktr-agro.test', 'CATALOG_MANAGER'),
    staff('s-stock', 'Issa (stock)', 'stock@ktr-agro.test', 'STOCK_MANAGER'),
    staff('s-orders', 'Koffi (commandes)', 'commandes@ktr-agro.test', 'ORDER_MANAGER'),
    staff('s-finance', 'Nadège (finance)', 'finance@ktr-agro.test', 'FINANCE_MANAGER'),
    staff('s-driver', 'Séko Livreur', 'livreur@ktr-agro.test', 'DELIVERY_AGENT'),
    staff('s-support', 'Aminata (service client)', 'support@ktr-agro.test', 'CUSTOMER_SERVICE'),
  ];

  const db: MockDb = {
    categories: structuredClone(CATEGORIES),
    products: structuredClone(PRODUCTS),
    kits: structuredClone(KITS),
    users,
    orders: [],
    timelines: new Map(),
    payments: [],
    deliveries: [],
    notifications: [],
    tickets: [],
    carts: new Map(),
    idempotency: new Map(),
    seq,
    nextId,
  };

  seedOrders(db, awa);
  return db;
}

export function buildOrderLines(db: MockDb, inputs: CartItemInput[]): Order['lines'] {
  return inputs.map((input, i) => {
    const unitPrice = unitPriceForInput(db, input);
    if (input.type === 'PRODUCT') {
      const p = db.products.find((x) => x.id === input.productId);
      const variant = p?.variants.find((x) => x.id === input.variantId);
      return {
        id: `ol_${i + 1}`,
        type: 'PRODUCT' as const,
        label: variant ? `${p?.name} — ${variant.label}` : (p?.name ?? 'Produit'),
        quantity: input.quantity,
        unitPrice,
        lineTotal: unitPrice * input.quantity,
        composition: null,
      };
    }
    const kit = db.kits.find((k) => k.id === input.kitId);
    const composition = input.composition?.length
      ? input.composition.map((c) => {
          const p = db.products.find((x) => x.id === c.productId);
          const variant = p?.variants.find((x) => x.id === c.variantId);
          return {
            productId: c.productId,
            variantId: c.variantId ?? null,
            productName: p?.name ?? 'Produit',
            variantLabel: variant?.label ?? null,
            quantity: c.quantity,
            unitPrice: p ? unitPriceOf(p, c.variantId) : 0,
          };
        })
      : (kit?.components ?? []);
    return {
      id: `ol_${i + 1}`,
      type: 'KIT' as const,
      label: input.composition?.length ? 'Kit personnalisé' : (kit?.name ?? 'Kit'),
      quantity: input.quantity,
      unitPrice,
      lineTotal: unitPrice * input.quantity,
      composition,
    };
  });
}

export function installmentsFor(total: number, createdAt: string, paid: number): Order['installments'] {
  const shares = [0.4, 0.3];
  const amounts = shares.map((s) => Math.round((total * s) / 100) * 100);
  amounts.push(total - amounts.reduce((a, b) => a + b, 0));
  let remainingPaid = paid;
  return amounts.map((expected, i) => {
    const received = Math.min(expected, Math.max(0, remainingPaid));
    remainingPaid -= received;
    const due = new Date(new Date(createdAt).getTime() + i * 14 * DAY).toISOString();
    return {
      id: `inst_${i + 1}_${Math.abs(total)}`,
      number: i + 1,
      expectedAmount: expected,
      receivedAmount: received,
      dueDate: due,
      status:
        received >= expected
          ? ('PAID' as const)
          : received > 0
            ? ('PARTIAL' as const)
            : new Date(due) < new Date()
              ? ('OVERDUE' as const)
              : ('DUE' as const),
      reference: received > 0 ? `OM-${1000 + i}` : null,
    };
  });
}

interface SeedOrder {
  id: string;
  ref: string;
  user: MockUser;
  daysAgo: number;
  items: CartItemInput[];
  plan: 'FULL' | 'INSTALLMENTS';
  paid: 'none' | 'part' | 'full';
  delivery: Order['deliveryStatus'];
  status: Order['status'];
  address: Address;
}

function seedOrders(db: MockDb, awa: MockUser) {
  const home = awa.addresses[0]!;
  const fatou = db.users.find((u) => u.id === 'u-fatou')!;
  const yao = db.users.find((u) => u.id === 'u-kouame')!;
  const guestAddr = (u: MockUser, commune: string): Address => ({
    id: `addr-${u.id}`,
    label: 'Domicile',
    recipientName: u.name,
    phone: u.phone ?? '',
    commune,
    quarter: 'Centre',
    street: 'Rue 12',
    details: null,
    isDefault: true,
  });
  const seeds: SeedOrder[] = [
    {
      id: 'o-1',
      ref: 'KTR-2611-0001',
      user: awa,
      daysAgo: 21,
      items: [{ type: 'KIT', kitId: 'kit-famille', quantity: 1 }],
      plan: 'FULL',
      paid: 'full',
      delivery: 'DELIVERED',
      status: 'COMPLETED',
      address: home,
    },
    {
      id: 'o-2',
      ref: 'KTR-2611-0007',
      user: awa,
      daysAgo: 6,
      items: [
        { type: 'PRODUCT', productId: 'p-riz-ktr', variantId: 'v-riz-25', quantity: 2 },
        { type: 'PRODUCT', productId: 'p-huile-veg', variantId: 'v-huv-5', quantity: 2 },
      ],
      plan: 'INSTALLMENTS',
      paid: 'part',
      delivery: 'NOT_PLANNED',
      status: 'PARTIALLY_PAID',
      address: home,
    },
    {
      id: 'o-3',
      ref: 'KTR-2612-0003',
      user: awa,
      daysAgo: 0,
      items: [{ type: 'KIT', kitId: 'kit-etudiant', quantity: 1 }],
      plan: 'FULL',
      paid: 'none',
      delivery: 'NOT_PLANNED',
      status: 'PENDING_PAYMENT',
      address: home,
    },
    {
      id: 'o-4',
      ref: 'KTR-2611-0004',
      user: fatou,
      daysAgo: 12,
      items: [{ type: 'KIT', kitId: 'kit-petit-dej', quantity: 2 }],
      plan: 'FULL',
      paid: 'full',
      delivery: 'IN_PROGRESS',
      status: 'READY_TO_SHIP',
      address: guestAddr(fatou, 'Yopougon'),
    },
    {
      id: 'o-5',
      ref: 'KTR-2611-0005',
      user: yao,
      daysAgo: 9,
      items: [{ type: 'PRODUCT', productId: 'p-riz-brise', variantId: 'v-rizb-25', quantity: 4 }],
      plan: 'FULL',
      paid: 'full',
      delivery: 'PLANNED',
      status: 'PREPARING',
      address: guestAddr(yao, 'Abobo'),
    },
    {
      id: 'o-6',
      ref: 'KTR-2611-0006',
      user: yao,
      daysAgo: 3,
      items: [{ type: 'PRODUCT', productId: 'p-lait', variantId: 'v-lai-900', quantity: 3 }],
      plan: 'FULL',
      paid: 'none',
      delivery: 'NOT_PLANNED',
      status: 'CANCELLED',
      address: guestAddr(yao, 'Abobo'),
    },
  ];

  for (const s of seeds) {
    const lines = buildOrderLines(db, s.items);
    const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
    const deliveryFee = deliveryFeeFor(subtotal);
    const total = subtotal + deliveryFee;
    const createdAt = ago(s.daysAgo);
    const installments =
      s.plan === 'INSTALLMENTS'
        ? installmentsFor(
            total,
            createdAt,
            s.paid === 'part' ? Math.round(total * 0.4) : s.paid === 'full' ? total : 0,
          )
        : [];
    const paidAmount =
      s.paid === 'full' ? total : s.paid === 'part' ? (installments[0]?.receivedAmount ?? 0) : 0;
    const { id: _addrId, isDefault: _def, ...addr } = s.address;
    db.orders.push({
      id: s.id,
      reference: s.ref,
      userId: s.user.id,
      status: s.status,
      deliveryStatus: s.delivery,
      paymentStatus:
        s.paid === 'full'
          ? 'CONFIRMED'
          : s.paid === 'part'
            ? 'CONFIRMED'
            : s.status === 'CANCELLED'
              ? 'CANCELLED'
              : null,
      paymentPlan: s.plan,
      lines,
      address: addr,
      subtotal,
      deliveryFee,
      total,
      paidAmount,
      balance: total - paidAmount,
      installments,
      note: null,
      cancellationRequested: false,
      createdAt,
      customerName: s.user.name,
    });
    const tl: TimelineEvent[] = [
      {
        id: `${s.id}-t1`,
        at: createdAt,
        domain: 'ORDER',
        actor: 'CUSTOMER',
        fromStatus: null,
        toStatus: 'PENDING_PAYMENT',
        label: 'Commande reçue',
        reason: null,
      },
    ];
    if (s.paid !== 'none') {
      tl.push({
        id: `${s.id}-t2`,
        at: ago(s.daysAgo, -1),
        domain: 'PAYMENT',
        actor: 'SYSTEM',
        fromStatus: 'PENDING',
        toStatus: 'CONFIRMED',
        label: s.paid === 'full' ? 'Paiement intégral confirmé' : 'Premier versement confirmé',
        reason: null,
      });
      tl.push({
        id: `${s.id}-t3`,
        at: ago(s.daysAgo, -2),
        domain: 'ORDER',
        actor: 'SYSTEM',
        fromStatus: 'PENDING_PAYMENT',
        toStatus: s.paid === 'full' ? 'PAID' : 'PARTIALLY_PAID',
        label: s.paid === 'full' ? 'Commande payée' : 'Commande partiellement payée',
        reason: null,
      });
      db.payments.push({
        id: `pay-${s.id}`,
        orderId: s.id,
        orderReference: s.ref,
        userId: s.user.id,
        provider: s.id === 'o-4' ? 'WAVE' : 'ORANGE_MONEY',
        amount: paidAmount,
        status: 'CONFIRMED',
        installmentId: installments[0]?.id ?? null,
        externalReference: `EXT-${s.id.toUpperCase()}`,
        failureReason: null,
        createdAt: ago(s.daysAgo, -1),
        expiresAt: null,
        payerPhone: s.user.phone ?? '',
        polls: 9,
      });
    }
    if (['PREPARING', 'READY_TO_SHIP', 'COMPLETED'].includes(s.status)) {
      tl.push({
        id: `${s.id}-t4`,
        at: ago(s.daysAgo, -6),
        domain: 'ORDER',
        actor: 'ADMIN',
        fromStatus: 'PAID',
        toStatus: 'PREPARING',
        label: 'Préparation en cours',
        reason: null,
      });
    }
    if (s.delivery === 'DELIVERED')
      tl.push({
        id: `${s.id}-t5`,
        at: ago(s.daysAgo - 2),
        domain: 'DELIVERY',
        actor: 'DELIVERY',
        fromStatus: 'IN_PROGRESS',
        toStatus: 'DELIVERED',
        label: 'Livrée',
        reason: null,
      });
    if (s.delivery === 'IN_PROGRESS')
      tl.push({
        id: `${s.id}-t5`,
        at: ago(0, 3),
        domain: 'DELIVERY',
        actor: 'DELIVERY',
        fromStatus: 'PLANNED',
        toStatus: 'IN_PROGRESS',
        label: 'Livraison en cours',
        reason: null,
      });
    if (s.status === 'CANCELLED')
      tl.push({
        id: `${s.id}-t9`,
        at: ago(2),
        domain: 'ORDER',
        actor: 'CUSTOMER',
        fromStatus: 'PENDING_PAYMENT',
        toStatus: 'CANCELLED',
        label: 'Commande annulée',
        reason: 'Demande du client',
      });
    db.timelines.set(s.id, tl);
    if (s.delivery !== 'NOT_PLANNED') {
      db.deliveries.push({
        id: `del-${s.id}`,
        orderId: s.id,
        orderReference: s.ref,
        status: s.delivery,
        agentName: 'Séko Livreur',
        commune: s.address.commune,
        fee: deliveryFee,
        scheduledAt: s.delivery === 'PLANNED' ? inDays(1) : ago(s.daysAgo - 2),
      });
    }
  }

  db.notifications.push(
    {
      id: 'n-1',
      userId: awa.id,
      event: 'ORDER_RECEIVED',
      title: 'Commande reçue',
      body: 'Votre commande KTR-2612-0003 a bien été reçue. Réglez-la pour lancer la préparation.',
      orderId: 'o-3',
      readAt: null,
      createdAt: ago(0, 1),
    },
    {
      id: 'n-2',
      userId: awa.id,
      event: 'PAYMENT_PARTIAL',
      title: 'Premier versement confirmé',
      body: 'Nous avons reçu votre versement. Solde restant à régler sur KTR-2611-0007.',
      orderId: 'o-2',
      readAt: null,
      createdAt: ago(5),
    },
    {
      id: 'n-3',
      userId: awa.id,
      event: 'ORDER_DELIVERED',
      title: 'Commande livrée',
      body: 'Votre commande KTR-2611-0001 a été livrée. Bon appétit !',
      orderId: 'o-1',
      readAt: ago(19),
      createdAt: ago(19),
    },
  );
  db.tickets.push({
    id: 't-1',
    userId: awa.id,
    reference: 'REC-0001',
    orderId: 'o-1',
    orderReference: 'KTR-2611-0001',
    reason: 'MISSING_ITEM',
    description: 'Il manquait un paquet de spaghetti dans mon kit.',
    status: 'RESOLVED',
    customerName: awa.name,
    createdAt: ago(18),
    messages: [
      {
        id: 'm-1',
        author: 'CUSTOMER',
        body: 'Il manquait un paquet de spaghetti dans mon kit.',
        createdAt: ago(18),
      },
      {
        id: 'm-2',
        author: 'STAFF',
        body: 'Désolé ! Un paquet vous sera ajouté à la prochaine livraison.',
        createdAt: ago(17),
      },
    ],
  });
}
