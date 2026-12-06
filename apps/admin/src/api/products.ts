/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║  SEUL point d'entrée du back-office vers « l'API produits ».             ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 *
 * Règle : on n'invente PAS l'API. L'API FastAPI du développeur backend n'est pas encore disponible,
 * et `docs/openapi-draft.yaml` n'est qu'un brouillon côté front (il ne fait pas foi).
 *
 *  - Mode démo (`VITE_USE_MOCKS=true`, défaut) : `createMockProductsApi` s'appuie sur le faux backend en mémoire
 *    (`@ktr/mocks`). Les images y sont gardées en mémoire (data URL) : elles disparaissent au rechargement.
 *  - Mode réel (`VITE_USE_MOCKS=false`) : `createHttpProductsApi` NE FAIT AUCUN appel réseau ; chaque méthode
 *    lève « non branché ». Quand l'OpenAPI FastAPI sera livré, c'est ICI (et seulement ici) qu'il faudra
 *    écrire les appels (chemins, payloads, pagination, filtres, upload d'images).
 *
 * Rien d'autre dans `apps/admin` ne doit appeler un endpoint produit.
 */
import type { useApi } from '@ktr/app-core';
import type { Page, Product, ProductUpsert } from '@ktr/shared';
import { appConfig } from '@/lib/config';

/* ------------------------------------------------------------------ */
/* Types exposés à l'interface                                         */
/* ------------------------------------------------------------------ */

/** Catégorie telle que nécessaire au formulaire et au filtre (sous-ensemble du type partagé Category). */
export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

/**
 * Image fournie au module à l'enregistrement.
 * - `existing` : déjà stockée côté serveur (URL connue) ;
 * - `new` : fichier choisi par l'admin, à envoyer. La façon d'envoyer (multipart, URL pré-signée, etc.)
 *   est décidée par l'implémentation réelle, pas par l'interface.
 * L'ordre du tableau est significatif : la première image est l'image principale (couverture).
 * (Convention front à valider avec le backend.)
 */
export type ProductImageInput =
  { kind: 'existing'; url: string; alt: string } | { kind: 'new'; file: File; alt: string };

/** Données du formulaire produit : champs du schéma partagé `productUpsertSchema` + images. */
export type ProductWriteInput = ProductUpsert & { images: ProductImageInput[] };

/**
 * Filtres de la liste.
 * ⚠️ Noms et sémantique PROVISOIRES : à confirmer avec l'OpenAPI (le mock les applique côté client).
 */
export interface ProductListQuery {
  page: number;
  pageSize: number;
  q?: string;
  categoryId?: string;
  status?: 'active' | 'inactive';
}

export interface AdminProductsApi {
  listCategories(): Promise<ProductCategory[]>;
  list(query: ProductListQuery): Promise<Page<Product>>;
  get(id: string): Promise<Product>;
  create(input: ProductWriteInput): Promise<Product>;
  update(id: string, input: Partial<ProductWriteInput>): Promise<Product>;
  remove(id: string): Promise<void>;
}

/** Image principale d'un produit (première de la liste), si elle existe. */
export const coverImage = (p: Pick<Product, 'images'>) => p.images[0] ?? null;

/* ------------------------------------------------------------------ */
/* Limites d'images — PROVISOIRES, À VALIDER avec le développeur backend */
/* ------------------------------------------------------------------ */

export const PROVISIONAL_IMAGE_LIMITS = {
  /** Types MIME acceptés côté interface (contrôle de base uniquement). */
  acceptedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as readonly string[],
  /** Nombre maximal d'images par produit (valeur provisoire, non issue du cahier des charges). */
  maxCount: 8,
  /** Poids maximal par image, en octets (valeur provisoire : 5 Mo). */
  maxBytes: 5 * 1024 * 1024,
} as const;

/* ------------------------------------------------------------------ */
/* Implémentation RÉELLE : volontairement non branchée                  */
/* ------------------------------------------------------------------ */

export const NOT_WIRED_MESSAGE = "non branché : en attente de l'OpenAPI FastAPI";

/**
 * TODO(openapi-fastapi) : implémenter avec l'OpenAPI réel du backend (endpoints produits, catégories,
 * upload d'images, pagination, filtres, format d'erreurs). Ne PAS deviner de chemins ni de payloads.
 */
export function createHttpProductsApi(): AdminProductsApi {
  const notWired = (): never => {
    throw new Error(NOT_WIRED_MESSAGE);
  };
  return {
    listCategories: async () => notWired(),
    list: async () => notWired(),
    get: async () => notWired(),
    create: async () => notWired(),
    update: async () => notWired(),
    remove: async () => notWired(),
  };
}

/* ------------------------------------------------------------------ */
/* Implémentation MOCK (démo) : faux backend en mémoire + images locales */
/* ------------------------------------------------------------------ */

type MockClient = ReturnType<typeof useApi>;

/** Images des produits en mémoire (les produits du faux backend n'en portent pas). Id produit → images. */
const mockImages = new Map<string, Product['images']>();

/** Vide les images simulées (utile entre deux tests). */
export function resetMockProductImages() {
  mockImages.clear();
}

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Lecture du fichier impossible.'));
    reader.readAsDataURL(file);
  });

async function resolveImages(inputs: ProductImageInput[]): Promise<Product['images']> {
  return Promise.all(
    inputs.map(async (i) =>
      i.kind === 'existing' ? { url: i.url, alt: i.alt } : { url: await readAsDataUrl(i.file), alt: i.alt },
    ),
  );
}

const withImages = (p: Product): Product => ({ ...p, images: mockImages.get(p.id) ?? p.images });

/** Les champs du schéma partagé, sans les images (le faux backend ne les connaît pas). */
const toUpsert = ({ images: _images, ...rest }: Partial<ProductWriteInput>) => rest;

export function createMockProductsApi(api: MockClient): AdminProductsApi {
  return {
    async listCategories() {
      const res = await api.catalog.categories();
      return res.items.map(({ id, name, slug }) => ({ id, name, slug }));
    },

    async list({ page, pageSize, q, categoryId, status }) {
      // Le faux backend ne sait filtrer que par texte (et plafonne la page à 100 lignes, suffisant pour la démo) :
      // catégorie, statut et pagination sont appliqués ici.
      const all = await api.admin.products({ page: 1, pageSize: 100, ...(q ? { q } : {}) });
      const filtered = all.items
        .filter((p) => !categoryId || p.categoryId === categoryId)
        .filter((p) => !status || p.active === (status === 'active'))
        .map(withImages);
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const current = Math.min(page, totalPages);
      return {
        items: filtered.slice((current - 1) * pageSize, current * pageSize),
        pagination: { page: current, pageSize, total, totalPages },
      } as Page<Product>;
    },

    async get(id) {
      const all = await api.admin.products({ page: 1, pageSize: 100 });
      const found = all.items.find((p) => p.id === id);
      if (!found) throw new Error('Produit introuvable.');
      return withImages(found);
    },

    async create(input) {
      const created = await api.admin.createProduct(toUpsert(input) as ProductUpsert);
      const images = await resolveImages(input.images);
      mockImages.set(created.id, images);
      return { ...created, images };
    },

    async update(id, input) {
      const updated = await api.admin.updateProduct(id, toUpsert(input));
      if (input.images) mockImages.set(id, await resolveImages(input.images));
      return withImages(updated);
    },

    async remove(id) {
      await api.admin.deleteProduct(id);
      mockImages.delete(id);
    },
  };
}

/** Choisit l'implémentation selon `VITE_USE_MOCKS`. */
export function createProductsApi(api: MockClient): AdminProductsApi {
  return appConfig.useMocks ? createMockProductsApi(api) : createHttpProductsApi();
}
