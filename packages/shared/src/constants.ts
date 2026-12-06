/**
 * Constantes du domaine KTR AGRO (cahier des charges V2.0).
 * Les libellés sont en français ; les valeurs techniques sont stables (ENUM_EN_MAJUSCULES) :
 * à figer avec le backend FastAPI.
 */

export const CURRENCY = 'XOF' as const;

/** Slugs de catégories exigés dans un kit personnalisable (CDC §3.4). Le serveur reste l'autorité. */
export const KIT_REQUIRED_CATEGORY_SLUGS = ['riz', 'huile'] as const;

export const ORDER_STATUSES = [
  'DRAFT',
  'PENDING_PAYMENT',
  'PARTIALLY_PAID',
  'PAID',
  'PREPARING',
  'READY_TO_SHIP',
  'COMPLETED',
  'CANCELLED',
  'DISPUTED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  'CREATED',
  'PENDING',
  'VERIFYING',
  'CONFIRMED',
  'FAILED',
  'EXPIRED',
  'CANCELLED',
  'REFUNDED',
  'PARTIALLY_REFUNDED',
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DELIVERY_STATUSES = [
  'NOT_PLANNED',
  'TO_PLAN',
  'PLANNED',
  'IN_PROGRESS',
  'DELIVERED',
  'FAILED',
  'RETURNED',
] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

/** Opérateurs Mobile Money envisagés. Prestataire d'intégration À VALIDER (CDC §8.2). */
export const PAYMENT_PROVIDERS = ['ORANGE_MONEY', 'WAVE'] as const;
export type PaymentProvider = (typeof PAYMENT_PROVIDERS)[number];

export const PAYMENT_PLANS = ['FULL', 'INSTALLMENTS'] as const;
export type PaymentPlan = (typeof PAYMENT_PLANS)[number];

export const INSTALLMENT_STATUSES = ['DUE', 'PARTIAL', 'PAID', 'OVERDUE'] as const;
export type InstallmentStatus = (typeof INSTALLMENT_STATUSES)[number];

export const STAFF_ROLES = [
  'SUPER_ADMIN',
  'CATALOG_MANAGER',
  'STOCK_MANAGER',
  'ORDER_MANAGER',
  'FINANCE_MANAGER',
  'DELIVERY_AGENT',
  'CUSTOMER_SERVICE',
] as const;
export const ROLES = ['CUSTOMER', ...STAFF_ROLES] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export type Role = (typeof ROLES)[number];

export const TICKET_STATUSES = ['OPEN', 'IN_PROGRESS', 'WAITING_CUSTOMER', 'RESOLVED', 'CLOSED'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export const TICKET_REASONS = [
  'ORDER_DELAY',
  'DAMAGED_PRODUCT',
  'MISSING_ITEM',
  'PAYMENT_ISSUE',
  'CANCELLATION',
  'OTHER',
] as const;
export type TicketReason = (typeof TICKET_REASONS)[number];

export const KIT_TYPES = ['PREDEFINED', 'CUSTOM'] as const;
export type KitType = (typeof KIT_TYPES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  DRAFT: 'Brouillon',
  PENDING_PAYMENT: 'En attente de paiement',
  PARTIALLY_PAID: 'Partiellement payée',
  PAID: 'Payée',
  PREPARING: 'En préparation',
  READY_TO_SHIP: 'Prête à expédier',
  COMPLETED: 'Livrée',
  CANCELLED: 'Annulée',
  DISPUTED: 'En litige',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  CREATED: 'Créé',
  PENDING: 'En attente',
  VERIFYING: 'En cours de vérification',
  CONFIRMED: 'Confirmé',
  FAILED: 'Échoué',
  EXPIRED: 'Expiré',
  CANCELLED: 'Annulé',
  REFUNDED: 'Remboursé',
  PARTIALLY_REFUNDED: 'Partiellement remboursé',
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  NOT_PLANNED: 'Non planifiée',
  TO_PLAN: 'À planifier',
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours de livraison',
  DELIVERED: 'Livrée',
  FAILED: 'Échec de livraison',
  RETURNED: 'Retour / incident',
};

export const PAYMENT_PROVIDER_LABELS: Record<PaymentProvider, string> = {
  ORANGE_MONEY: 'Orange Money',
  WAVE: 'Wave',
};

export const PAYMENT_PLAN_LABELS: Record<PaymentPlan, string> = {
  FULL: 'Paiement comptant',
  INSTALLMENTS: 'Paiement en plusieurs fois',
};

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: 'Client',
  SUPER_ADMIN: 'Super administrateur',
  CATALOG_MANAGER: 'Gestionnaire catalogue',
  STOCK_MANAGER: 'Gestionnaire stock',
  ORDER_MANAGER: 'Gestionnaire commandes',
  FINANCE_MANAGER: 'Gestionnaire financier',
  DELIVERY_AGENT: 'Livreur / agent livraison',
  CUSTOMER_SERVICE: 'Service client',
};

export const TICKET_STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Ouverte',
  IN_PROGRESS: 'En cours',
  WAITING_CUSTOMER: 'En attente du client',
  RESOLVED: 'Résolue',
  CLOSED: 'Clôturée',
};

export const TICKET_REASON_LABELS: Record<TicketReason, string> = {
  ORDER_DELAY: 'Retard de commande',
  DAMAGED_PRODUCT: 'Produit abîmé',
  MISSING_ITEM: 'Article manquant',
  PAYMENT_ISSUE: 'Problème de paiement',
  CANCELLATION: "Demande d'annulation",
  OTHER: 'Autre',
};

/** Communes d'Abidjan (zone de livraison initiale). Liste réellement couverte À VALIDER (DEC). */
export const ABIDJAN_COMMUNES = [
  'Abobo',
  'Adjamé',
  'Anyama',
  'Attécoubé',
  'Bingerville',
  'Cocody',
  'Koumassi',
  'Marcory',
  'Plateau',
  'Port-Bouët',
  'Songon',
  'Treichville',
  'Yopougon',
] as const;

/** Erreurs métier renvoyées par l'API dans `errors[].code` / `code` (à figer avec le backend). */
export const API_ERROR_CODES = [
  'VALIDATION_ERROR',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'OUT_OF_STOCK',
  'KIT_RULE_VIOLATION',
  'PRICE_CHANGED',
  'PAYMENT_PENDING_VERIFICATION',
  'RATE_LIMITED',
  'INTERNAL_ERROR',
] as const;
