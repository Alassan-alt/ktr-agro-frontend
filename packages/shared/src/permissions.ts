import type { Role } from './constants';

/** Sections du back-office. Le MASQUAGE de l'interface n'est PAS une sécurité : le serveur applique les droits. */
export const ADMIN_SECTIONS = [
  'dashboard',
  'products',
  'kits',
  'orders',
  'stocks',
  'deliveries',
  'payments',
  'tickets',
  'users',
] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export const ADMIN_SECTION_LABELS: Record<AdminSection, string> = {
  dashboard: 'Tableau de bord',
  products: 'Produits',
  kits: 'Kits',
  orders: 'Commandes',
  stocks: 'Stocks',
  deliveries: 'Livraisons',
  payments: 'Paiements',
  tickets: 'Réclamations',
  users: 'Utilisateurs & rôles',
};

/** Matrice de départ déduite du CDC §2.3 ; la matrice réelle est À VALIDER (DEC « Rôles administratifs »). */
export const ROLE_SECTIONS: Record<Role, readonly AdminSection[]> = {
  CUSTOMER: [],
  SUPER_ADMIN: ADMIN_SECTIONS,
  CATALOG_MANAGER: ['dashboard', 'products', 'kits'],
  STOCK_MANAGER: ['dashboard', 'stocks', 'products'],
  ORDER_MANAGER: ['dashboard', 'orders', 'deliveries', 'tickets'],
  FINANCE_MANAGER: ['dashboard', 'payments', 'orders'],
  DELIVERY_AGENT: ['deliveries'],
  CUSTOMER_SERVICE: ['dashboard', 'orders', 'tickets'],
};

export function canAccessSection(role: Role | null | undefined, section: AdminSection): boolean {
  return !!role && ROLE_SECTIONS[role].includes(section);
}

export function sectionsForRole(role: Role | null | undefined): AdminSection[] {
  return ADMIN_SECTIONS.filter((s) => canAccessSection(role, s));
}

export function isStaff(role: Role | null | undefined): boolean {
  return !!role && role !== 'CUSTOMER';
}
