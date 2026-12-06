import { z } from 'zod';
import {
  DELIVERY_STATUSES,
  INSTALLMENT_STATUSES,
  KIT_TYPES,
  ORDER_STATUSES,
  PAYMENT_PLANS,
  PAYMENT_PROVIDERS,
  PAYMENT_STATUSES,
  ROLES,
  TICKET_REASONS,
  TICKET_STATUSES,
} from './constants';

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

export const idSchema = z.string().min(1);
export const xofSchema = z.number().int().nonnegative();
export const isoDateSchema = z.string().min(1);
/** Téléphone ivoirien : +225 suivi de 10 chiffres (format 2021) ; tolère espaces. À valider avec le backend. */
export const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^(\+225|00225)?[\s.-]?\d{2}([\s.-]?\d{2}){4}$/,
    'Numéro de téléphone invalide (ex. +225 07 00 00 00 00)',
  );

/* ------------------------------------------------------------------ */
/* Enveloppe de réponse {code, message, data, pagination}              */
/* ------------------------------------------------------------------ */

export const paginationSchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type Pagination = z.infer<typeof paginationSchema>;

export const fieldErrorSchema = z.object({
  field: z.string().optional(),
  code: z.string().optional(),
  message: z.string(),
});
export type FieldError = z.infer<typeof fieldErrorSchema>;

export const envelopeSchema = z.object({
  code: z.string(),
  message: z.string(),
  data: z.unknown().nullable().optional(),
  pagination: paginationSchema.nullable().optional(),
  errors: z.array(fieldErrorSchema).nullable().optional(),
});
export type Envelope<T> = {
  code: string;
  message: string;
  data: T;
  pagination?: Pagination | null | undefined;
  errors?: FieldError[] | null | undefined;
};

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

export const categorySchema = z.object({
  id: idSchema,
  name: z.string(),
  slug: z.string(),
  description: z.string().nullish(),
  parentId: idSchema.nullish(),
  active: z.boolean().default(true),
});
export type Category = z.infer<typeof categorySchema>;

export const productImageSchema = z.object({ url: z.string(), alt: z.string().default('') });

export const productVariantSchema = z.object({
  id: idSchema,
  sku: z.string(),
  label: z.string(), // ex. « 5 kg », « 1 L »
  price: xofSchema,
  available: z.boolean(),
});
export type ProductVariant = z.infer<typeof productVariantSchema>;

export const productSchema = z.object({
  id: idSchema,
  sku: z.string(),
  slug: z.string(),
  name: z.string(),
  brand: z.string().nullish(),
  shortDescription: z.string().default(''),
  description: z.string().default(''),
  categoryId: idSchema,
  categorySlug: z.string(),
  categoryName: z.string().optional(),
  images: z.array(productImageSchema).default([]),
  price: xofSchema,
  promoPrice: xofSchema.nullish(),
  promoEndsAt: isoDateSchema.nullish(),
  unit: z.string().default('unité'),
  minQuantity: z.number().int().positive().default(1),
  maxQuantity: z.number().int().positive().nullish(),
  variants: z.array(productVariantSchema).default([]),
  inStock: z.boolean(),
  /** Quantité exacte non exposée aux visiteurs : `null` côté public, renseignée côté admin. */
  stockQuantity: z.number().int().nonnegative().nullish(),
  active: z.boolean().default(true),
  featured: z.boolean().default(false),
  details: z
    .object({
      composition: z.string().nullish(),
      origin: z.string().nullish(),
      storage: z.string().nullish(),
    })
    .nullish(),
});
export type Product = z.infer<typeof productSchema>;

/* ------------------------------------------------------------------ */
/* Kits                                                                */
/* ------------------------------------------------------------------ */

export const kitComponentSchema = z.object({
  productId: idSchema,
  variantId: idSchema.nullish(),
  productName: z.string(),
  variantLabel: z.string().nullish(),
  quantity: z.number().int().positive(),
  unitPrice: xofSchema,
});
export type KitComponent = z.infer<typeof kitComponentSchema>;

export const kitSchema = z.object({
  id: idSchema,
  slug: z.string(),
  type: z.enum(KIT_TYPES),
  name: z.string(),
  description: z.string().default(''),
  images: z.array(productImageSchema).default([]),
  /** FIXED : prix fixe défini par l'admin ; COMPUTED : somme des composants. À afficher sans ambiguïté. */
  pricingMode: z.enum(['FIXED', 'COMPUTED']).default('FIXED'),
  /** Prix « à partir de » pour un kit personnalisable. */
  price: xofSchema,
  components: z.array(kitComponentSchema).default([]),
  available: z.boolean(),
  active: z.boolean().default(true),
  customization: z
    .object({
      requiredCategorySlugs: z.array(z.string()),
      minItems: z.number().int().nonnegative().nullish(),
      maxItems: z.number().int().positive().nullish(),
    })
    .nullish(),
});
export type Kit = z.infer<typeof kitSchema>;

export const kitCompositionItemSchema = z.object({
  productId: idSchema,
  variantId: idSchema.nullish(),
  quantity: z.number().int().positive(),
});
export type KitCompositionItem = z.infer<typeof kitCompositionItemSchema>;

export const kitCompositionSchema = z.object({
  kitId: idSchema.nullish(),
  items: z.array(kitCompositionItemSchema),
});
export type KitComposition = z.infer<typeof kitCompositionSchema>;

export const kitValidationErrorSchema = z.object({
  code: z.enum(['MISSING_CATEGORY', 'OUT_OF_STOCK', 'QUANTITY_LIMIT', 'NOT_ALLOWED', 'EMPTY']),
  message: z.string(),
  categorySlug: z.string().nullish(),
  productId: idSchema.nullish(),
});
export type KitValidationError = z.infer<typeof kitValidationErrorSchema>;

export const kitValidationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(kitValidationErrorSchema).default([]),
});
export type KitValidationResult = z.infer<typeof kitValidationResultSchema>;

export const priceLineSchema = z.object({
  productId: idSchema,
  variantId: idSchema.nullish(),
  label: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: xofSchema,
  lineTotal: xofSchema,
});

export const kitPricePreviewSchema = z.object({
  currency: z.literal('XOF').default('XOF'),
  lines: z.array(priceLineSchema),
  subtotal: xofSchema,
  discount: xofSchema.default(0),
  total: xofSchema,
});
export type KitPricePreview = z.infer<typeof kitPricePreviewSchema>;

/* ------------------------------------------------------------------ */
/* Compte, adresses, auth                                              */
/* ------------------------------------------------------------------ */

export const userSchema = z.object({
  id: idSchema,
  name: z.string(),
  phone: z.string().nullish(),
  email: z.string().nullish(),
  role: z.enum(ROLES),
  status: z.enum(['ACTIVE', 'DISABLED']).default('ACTIVE'),
  createdAt: isoDateSchema.optional(),
});
export type User = z.infer<typeof userSchema>;

export const addressInputSchema = z.object({
  label: z.string().min(1, 'Donnez un nom à cette adresse (ex. Maison)'),
  recipientName: z.string().min(2, 'Nom du destinataire requis'),
  phone: phoneSchema,
  commune: z.string().min(1, 'Commune requise'),
  quarter: z.string().min(1, 'Quartier requis'),
  street: z.string().min(1, 'Rue / repère requis'),
  details: z.string().nullish(),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.input<typeof addressInputSchema>;

export const addressSchema = addressInputSchema.extend({ id: idSchema });
export type Address = z.infer<typeof addressSchema>;

export const authTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  tokenType: z.string().default('Bearer'),
  expiresIn: z.number().int().positive().default(900),
});
export type AuthTokens = z.infer<typeof authTokensSchema>;

export const authResultSchema = z.object({ user: userSchema, tokens: authTokensSchema });
export type AuthResult = z.infer<typeof authResultSchema>;

/** Inscription : mot de passe OU OTP — arbitrage En attente (voir docs/points-a-valider.md). */
export const registerRequestSchema = z.object({
  name: z.string().min(2, 'Nom requis'),
  phone: phoneSchema,
  email: z.string().email('E-mail invalide').nullish().or(z.literal('')),
  password: z.string().min(8, 'Au moins 8 caractères').optional(),
  acceptTerms: z.literal(true, { error: 'Vous devez accepter les CGU' }),
});
export type RegisterRequest = z.input<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  identifier: z.string().min(3, 'Téléphone ou e-mail requis'),
  password: z.string().min(1, 'Mot de passe requis'),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const otpRequestSchema = z.object({ identifier: z.string().min(3) });
export const otpVerifySchema = z.object({ identifier: z.string().min(3), code: z.string().length(6) });

/* ------------------------------------------------------------------ */
/* Panier                                                              */
/* ------------------------------------------------------------------ */

export const cartLineSchema = z.object({
  /** Identifiant de ligne : serveur (panier connecté) ou clé locale (panier visiteur). */
  id: idSchema,
  type: z.enum(['PRODUCT', 'KIT']),
  productId: idSchema.nullish(),
  variantId: idSchema.nullish(),
  kitId: idSchema.nullish(),
  /** Composition d'un kit personnalisé. */
  composition: z.array(kitCompositionItemSchema).nullish(),
  label: z.string(),
  variantLabel: z.string().nullish(),
  quantity: z.number().int().positive(),
  unitPrice: xofSchema,
  lineTotal: xofSchema,
  available: z.boolean().default(true),
  /** Message serveur, ex. « Prix modifié », « Stock insuffisant ». */
  issue: z.string().nullish(),
});
export type CartLine = z.infer<typeof cartLineSchema>;

export const cartSchema = z.object({
  id: idSchema.optional(),
  lines: z.array(cartLineSchema),
  subtotal: xofSchema,
  deliveryFee: xofSchema.default(0),
  total: xofSchema,
  currency: z.literal('XOF').default('XOF'),
});
export type Cart = z.infer<typeof cartSchema>;

export const cartItemInputSchema = z.object({
  type: z.enum(['PRODUCT', 'KIT']),
  productId: idSchema.nullish(),
  variantId: idSchema.nullish(),
  kitId: idSchema.nullish(),
  composition: z.array(kitCompositionItemSchema).nullish(),
  quantity: z.number().int().positive(),
});
export type CartItemInput = z.infer<typeof cartItemInputSchema>;

/* ------------------------------------------------------------------ */
/* Commandes & suivi                                                   */
/* ------------------------------------------------------------------ */

export const orderLineSchema = z.object({
  id: idSchema,
  type: z.enum(['PRODUCT', 'KIT']),
  label: z.string(),
  quantity: z.number().int().positive(),
  unitPrice: xofSchema,
  lineTotal: xofSchema,
  /** Composition figée (historique conservé même si le catalogue change). */
  composition: z.array(kitComponentSchema).nullish(),
});
export type OrderLine = z.infer<typeof orderLineSchema>;

export const installmentSchema = z.object({
  id: idSchema,
  number: z.number().int().positive(),
  expectedAmount: xofSchema,
  receivedAmount: xofSchema,
  dueDate: isoDateSchema.nullish(),
  status: z.enum(INSTALLMENT_STATUSES),
  reference: z.string().nullish(),
});
export type Installment = z.infer<typeof installmentSchema>;

export const orderSchema = z.object({
  id: idSchema,
  reference: z.string(),
  status: z.enum(ORDER_STATUSES),
  paymentStatus: z.enum(PAYMENT_STATUSES).nullish(),
  deliveryStatus: z.enum(DELIVERY_STATUSES),
  paymentPlan: z.enum(PAYMENT_PLANS),
  lines: z.array(orderLineSchema),
  address: addressSchema.omit({ id: true, isDefault: true }),
  subtotal: xofSchema,
  deliveryFee: xofSchema,
  total: xofSchema,
  paidAmount: xofSchema,
  balance: xofSchema,
  installments: z.array(installmentSchema).default([]),
  note: z.string().nullish(),
  cancellationRequested: z.boolean().default(false),
  createdAt: isoDateSchema,
  customerName: z.string().nullish(),
});
export type Order = z.infer<typeof orderSchema>;

export const createOrderRequestSchema = z.object({
  addressId: idSchema,
  paymentPlan: z.enum(PAYMENT_PLANS),
  note: z.string().max(500).nullish(),
  acceptTerms: z.literal(true, { error: 'Vous devez accepter les CGV' }),
  /** Total affiché au client : le serveur recalcule et renvoie PRICE_CHANGED en cas d'écart. */
  expectedTotal: xofSchema.optional(),
});
export type CreateOrderRequest = z.input<typeof createOrderRequestSchema>;

export const timelineEventSchema = z.object({
  id: idSchema,
  at: isoDateSchema,
  domain: z.enum(['ORDER', 'PAYMENT', 'DELIVERY']),
  actor: z.enum(['CUSTOMER', 'ADMIN', 'DELIVERY', 'SYSTEM']),
  fromStatus: z.string().nullish(),
  toStatus: z.string(),
  label: z.string(),
  reason: z.string().nullish(),
});
export type TimelineEvent = z.infer<typeof timelineEventSchema>;

/* ------------------------------------------------------------------ */
/* Paiements                                                           */
/* ------------------------------------------------------------------ */

export const paymentSchema = z.object({
  id: idSchema,
  orderId: idSchema,
  orderReference: z.string().optional(),
  provider: z.enum(PAYMENT_PROVIDERS),
  amount: xofSchema,
  status: z.enum(PAYMENT_STATUSES),
  installmentId: idSchema.nullish(),
  externalReference: z.string().nullish(),
  failureReason: z.string().nullish(),
  createdAt: isoDateSchema,
  expiresAt: isoDateSchema.nullish(),
});
export type Payment = z.infer<typeof paymentSchema>;

export const initiatePaymentRequestSchema = z.object({
  orderId: idSchema,
  provider: z.enum(PAYMENT_PROVIDERS),
  /** Numéro Mobile Money qui paie. */
  payerPhone: phoneSchema,
  /** Montant demandé ; absent = solde de l'échéance due. Contrôlé par le serveur. */
  amount: xofSchema.optional(),
  installmentId: idSchema.optional(),
});
export type InitiatePaymentRequest = z.input<typeof initiatePaymentRequestSchema>;

export const paymentNextActionSchema = z.object({
  type: z.enum(['REDIRECT', 'USSD_PUSH', 'WAIT']),
  url: z.string().nullish(),
  message: z.string(),
});

export const initiatePaymentResultSchema = z.object({
  payment: paymentSchema,
  nextAction: paymentNextActionSchema,
});
export type InitiatePaymentResult = z.infer<typeof initiatePaymentResultSchema>;

/* ------------------------------------------------------------------ */
/* Notifications, réclamations                                         */
/* ------------------------------------------------------------------ */

export const notificationSchema = z.object({
  id: idSchema,
  event: z.string(),
  title: z.string(),
  body: z.string(),
  orderId: idSchema.nullish(),
  readAt: isoDateSchema.nullish(),
  createdAt: isoDateSchema,
});
export type Notification = z.infer<typeof notificationSchema>;

export const notificationPreferencesSchema = z.object({
  sms: z.boolean(),
  email: z.boolean(),
  push: z.boolean(),
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export const ticketMessageSchema = z.object({
  id: idSchema,
  author: z.enum(['CUSTOMER', 'STAFF']),
  body: z.string(),
  createdAt: isoDateSchema,
});

export const ticketSchema = z.object({
  id: idSchema,
  reference: z.string(),
  orderId: idSchema.nullish(),
  orderReference: z.string().nullish(),
  reason: z.enum(TICKET_REASONS),
  description: z.string(),
  status: z.enum(TICKET_STATUSES),
  customerName: z.string().nullish(),
  messages: z.array(ticketMessageSchema).default([]),
  createdAt: isoDateSchema,
});
export type Ticket = z.infer<typeof ticketSchema>;

export const createTicketRequestSchema = z.object({
  orderId: idSchema.nullish(),
  reason: z.enum(TICKET_REASONS),
  description: z.string().min(10, 'Décrivez votre demande (10 caractères minimum)').max(2000),
});
export type CreateTicketRequest = z.input<typeof createTicketRequestSchema>;

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

export const stockItemSchema = z.object({
  productId: idSchema,
  sku: z.string(),
  name: z.string(),
  quantity: z.number().int(),
  reserved: z.number().int().nonnegative(),
  alertThreshold: z.number().int().nonnegative(),
});
export type StockItem = z.infer<typeof stockItemSchema>;

export const stockMovementInputSchema = z.object({
  productId: idSchema,
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
  quantity: z.number().int(),
  reason: z.string().min(3),
});
export type StockMovementInput = z.infer<typeof stockMovementInputSchema>;

export const deliverySchema = z.object({
  id: idSchema,
  orderId: idSchema,
  orderReference: z.string(),
  status: z.enum(DELIVERY_STATUSES),
  agentName: z.string().nullish(),
  commune: z.string(),
  fee: xofSchema,
  scheduledAt: isoDateSchema.nullish(),
});
export type Delivery = z.infer<typeof deliverySchema>;

export const dashboardSchema = z.object({
  ordersByStatus: z.record(z.string(), z.number().int().nonnegative()),
  revenueConfirmed: xofSchema,
  outstandingBalance: xofSchema,
  lowStockCount: z.number().int().nonnegative(),
  openTickets: z.number().int().nonnegative(),
  topProducts: z.array(z.object({ name: z.string(), quantity: z.number().int() })),
});
export type Dashboard = z.infer<typeof dashboardSchema>;

export const productUpsertSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  categoryId: idSchema,
  price: xofSchema,
  description: z.string().optional(),
  stockQuantity: z.number().int().nonnegative().optional(),
  active: z.boolean().optional(),
});
export type ProductUpsert = z.infer<typeof productUpsertSchema>;
