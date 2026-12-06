import { useEffect, useMemo, useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  newIdempotencyKey,
  setCompositionQuantity,
  validateKitLocally,
  unitPriceOf,
  type AddressInput,
  type CreateOrderRequest,
  type CreateTicketRequest,
  type InitiatePaymentRequest,
  type KitCompositionItem,
  type KitValidationResult,
  type ListParams,
  type NotificationPreferences,
  type Product,
  type ProductListParams,
} from '@ktr/shared';
import { useAuth } from './auth';
import { useCart } from './cart';
import { useApi } from './provider-context';

/* ------------------------------ catalogue ------------------------------ */

export function useCategories() {
  const api = useApi();
  return useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: () => api.catalog.categories(),
    staleTime: 5 * 60_000,
  });
}

export function useProducts(params: ProductListParams = {}) {
  const api = useApi();
  return useQuery({
    queryKey: ['catalog', 'products', params],
    queryFn: () => api.catalog.products(params),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: ['catalog', 'product', id],
    queryFn: () => api.catalog.product(id ?? ''),
    enabled: !!id,
  });
}

export function useKits(params: ListParams = {}) {
  const api = useApi();
  return useQuery({ queryKey: ['catalog', 'kits', params], queryFn: () => api.catalog.kits(params) });
}

export function useKit(id: string | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: ['catalog', 'kit', id],
    queryFn: () => api.catalog.kit(id ?? ''),
    enabled: !!id,
  });
}

/* ------------------------------ compte ------------------------------ */

export function useAddresses() {
  const api = useApi();
  const { user } = useAuth();
  return useQuery({
    queryKey: ['me', 'addresses', user?.id],
    queryFn: () => api.me.addresses(),
    enabled: !!user,
  });
}

export function useAddressMutations() {
  const api = useApi();
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['me', 'addresses'] });
  return {
    create: useMutation({ mutationFn: (b: AddressInput) => api.me.createAddress(b), onSuccess: invalidate }),
    update: useMutation({
      mutationFn: (v: { id: string; body: Partial<AddressInput> }) => api.me.updateAddress(v.id, v.body),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: (id: string) => api.me.deleteAddress(id), onSuccess: invalidate }),
  };
}

export function useOrders(params: ListParams = {}) {
  const api = useApi();
  const { user } = useAuth();
  return useQuery({
    queryKey: ['orders', user?.id, params],
    queryFn: () => api.orders.list(params),
    enabled: !!user,
  });
}

export function useOrder(id: string | undefined) {
  const api = useApi();
  return useQuery({ queryKey: ['order', id], queryFn: () => api.orders.get(id ?? ''), enabled: !!id });
}

export function useOrderTimeline(id: string | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: ['order', id, 'timeline'],
    queryFn: () => api.orders.timeline(id ?? ''),
    enabled: !!id,
  });
}

export function usePaymentHistory() {
  const api = useApi();
  const { user } = useAuth();
  return useQuery({
    queryKey: ['payments', user?.id],
    queryFn: () => api.payments.history({ pageSize: 50 }),
    enabled: !!user,
  });
}

export function useNotifications() {
  const api = useApi();
  const { user } = useAuth();
  return useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => api.me.notifications({ pageSize: 50 }),
    enabled: !!user,
  });
}

export function useMarkNotificationRead() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.me.markNotificationRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useNotificationPreferences() {
  const api = useApi();
  const { user } = useAuth();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['me', 'prefs', user?.id],
    queryFn: () => api.me.notificationPreferences(),
    enabled: !!user,
  });
  const update = useMutation({
    mutationFn: (b: Partial<NotificationPreferences>) => api.me.updateNotificationPreferences(b),
    onSuccess: (data) => qc.setQueryData(['me', 'prefs', user?.id], data),
  });
  return { query, update };
}

export function useTickets() {
  const api = useApi();
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tickets', user?.id],
    queryFn: () => api.tickets.list({ pageSize: 50 }),
    enabled: !!user,
  });
}

export function useCreateTicket() {
  const api = useApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: CreateTicketRequest) => api.tickets.create(b),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tickets'] }),
  });
}

/* ------------------------------ commande & paiement ------------------------------ */

/**
 * Clé d'idempotence stable pour une « tentative » : réutilisée si l'utilisateur réessaie avec les mêmes données
 * (réseau coupé, double-clic), renouvelée quand les données changent ou après un succès.
 */
function useAttemptKey() {
  const ref = useRef<{ fingerprint: string; key: string } | null>(null);
  return {
    keyFor(fingerprint: string): string {
      if (!ref.current || ref.current.fingerprint !== fingerprint)
        ref.current = { fingerprint, key: newIdempotencyKey() };
      return ref.current.key;
    },
    reset() {
      ref.current = null;
    },
  };
}

export function useCreateOrder() {
  const api = useApi();
  const qc = useQueryClient();
  const attempt = useAttemptKey();
  return useMutation({
    mutationFn: (body: CreateOrderRequest) => api.orders.create(body, attempt.keyFor(JSON.stringify(body))),
    onSuccess: () => {
      attempt.reset();
      void qc.invalidateQueries({ queryKey: ['cart'] });
      void qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useInitiatePayment() {
  const api = useApi();
  const qc = useQueryClient();
  const attempt = useAttemptKey();
  return useMutation({
    mutationFn: (body: InitiatePaymentRequest) =>
      api.payments.initiate(body, attempt.keyFor(JSON.stringify(body))),
    onSuccess: () => {
      attempt.reset();
      void qc.invalidateQueries({ queryKey: ['order'] });
    },
  });
}

/** Interroge le paiement tant qu'il n'est pas tranché (le serveur est la seule source de vérité). */
export function usePayment(id: string | undefined) {
  const api = useApi();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ['payment', id],
    queryFn: () => api.payments.get(id ?? ''),
    enabled: !!id,
    staleTime: 0,
    refetchInterval: (q) => {
      const s = q.state.data?.status;
      return s === 'CREATED' || s === 'PENDING' ? 2000 : s === 'VERIFYING' ? 5000 : false;
    },
  });
  const status = query.data?.status;
  const orderId = query.data?.orderId;
  useEffect(() => {
    if (status && !['CREATED', 'PENDING', 'VERIFYING'].includes(status)) {
      void qc.invalidateQueries({ queryKey: ['order'] });
      void qc.invalidateQueries({ queryKey: ['orders'] });
      void qc.invalidateQueries({ queryKey: ['payments'] });
    }
  }, [status, orderId, qc]);
  return query;
}

/* ------------------------------ constructeur de kit ------------------------------ */

function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Logique du constructeur de kit, partagée web/mobile :
 * - pré-contrôle LOCAL riz + huile (retour instantané),
 * - validation + prix SERVEUR (/kits/validate, /kits/price-preview) à chaque modification (debounce),
 * - l'ajout au panier n'est possible que si le local ET le serveur valident.
 */
export function useKitBuilder(explicitKitId?: string) {
  const api = useApi();
  const cart = useCart();
  const kits = useKits();
  // Par défaut : le kit de type CUSTOM (« kit à composer ») renvoyé par GET /kits.
  const kitId = explicitKitId ?? kits.data?.items.find((k) => k.type === 'CUSTOM')?.id;
  const kit = useKit(kitId);
  const productsQuery = useProducts({ pageSize: 100, available: true, sort: 'name' });
  const products = useMemo(() => productsQuery.data?.items ?? [], [productsQuery.data]);
  const [items, setItems] = useState<KitCompositionItem[]>([]);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const rules = kit.data?.customization ?? null;
  const localValidation: KitValidationResult = useMemo(
    () =>
      validateKitLocally(items, (id) => byId.get(id) && { categorySlug: byId.get(id)!.categorySlug }, {
        requiredCategorySlugs: rules?.requiredCategorySlugs ?? ['riz', 'huile'],
        minItems: rules?.minItems ?? null,
        maxItems: rules?.maxItems ?? null,
      }),
    [items, byId, rules],
  );

  const debounced = useDebounced(items, 300);
  const composition = { kitId: kitId ?? null, items: debounced };
  const serverValidation = useQuery({
    queryKey: ['kit-validate', composition],
    queryFn: ({ signal }) => api.catalog.validateKit(composition, signal),
    enabled: debounced.length > 0,
    staleTime: 0,
  });
  const preview = useQuery({
    queryKey: ['kit-preview', composition],
    queryFn: ({ signal }) => api.catalog.pricePreview(composition, signal),
    enabled: debounced.length > 0,
    staleTime: 0,
    placeholderData: keepPreviousData,
  });

  const settled = debounced === items; // le debounce a rattrapé la saisie
  const serverOk = settled && !serverValidation.isFetching && serverValidation.data?.valid === true;

  const estimate = items.reduce((s, i) => {
    const p = byId.get(i.productId);
    return s + (p ? unitPriceOf(p, i.variantId) * i.quantity : 0);
  }, 0);

  return {
    kit,
    products,
    productsLoading: productsQuery.isLoading,
    items,
    setQuantity: (product: Product, variantId: string | null | undefined, quantity: number) =>
      setItems((cur) => setCompositionQuantity(cur, product.id, variantId, quantity)),
    quantityOf: (productId: string, variantId?: string | null) =>
      items.find((i) => i.productId === productId && (i.variantId ?? null) === (variantId ?? null))
        ?.quantity ?? 0,
    clear: () => setItems([]),
    localValidation,
    serverValidation: serverValidation.data ?? null,
    validating: !settled || serverValidation.isFetching,
    /** Total à afficher : serveur si disponible, estimation locale sinon (mention « estimation »). */
    total: preview.data?.total ?? estimate,
    totalIsServer: !!preview.data && settled,
    lines: preview.data?.lines ?? [],
    canAddToCart: localValidation.valid && serverOk,
    addToCart: async () => {
      const server = await api.catalog.validateKit({ kitId: kitId ?? null, items });
      if (!localValidation.valid || !server.valid) return server;
      const price = (await api.catalog.pricePreview({ kitId: kitId ?? null, items })).total;
      await cart.add(
        { type: 'KIT', kitId: kitId ?? null, composition: items, quantity: 1 },
        { label: 'Kit personnalisé', unitPrice: price },
      );
      setItems([]);
      return server;
    },
  };
}
