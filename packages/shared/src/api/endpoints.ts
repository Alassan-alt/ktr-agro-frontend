import { z } from 'zod';
import type { ApiClient, ApiResult, Query } from './client';
import {
  addressSchema,
  authResultSchema,
  authTokensSchema,
  cartSchema,
  categorySchema,
  dashboardSchema,
  deliverySchema,
  initiatePaymentResultSchema,
  kitPricePreviewSchema,
  kitSchema,
  kitValidationResultSchema,
  notificationPreferencesSchema,
  notificationSchema,
  orderSchema,
  paymentSchema,
  productSchema,
  stockItemSchema,
  ticketSchema,
  timelineEventSchema,
  userSchema,
  type AddressInput,
  type CartItemInput,
  type CreateOrderRequest,
  type CreateTicketRequest,
  type InitiatePaymentRequest,
  type KitComposition,
  type LoginRequest,
  type NotificationPreferences,
  type Pagination,
  type ProductUpsert,
  type RegisterRequest,
  type StockMovementInput,
  type Kit,
} from '../schemas';
import type { DeliveryStatus, OrderStatus, TicketStatus } from '../constants';

export interface Page<T> {
  items: T[];
  pagination: Pagination;
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  q?: string;
  sort?: string;
}

export interface ProductListParams extends ListParams {
  categorySlug?: string;
  available?: boolean;
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'name';
}

function asPage<T>(res: ApiResult<T[]>): Page<T> {
  const total = res.pagination?.total ?? res.data.length;
  const pageSize = res.pagination?.pageSize ?? (res.data.length || 1);
  return {
    items: res.data,
    pagination: res.pagination ?? {
      page: 1,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

/**
 * Client typé de l'API KTR AGRO /api/v1. Aucune méthode n'appelle `/payments/webhooks/*` :
 * ces routes sont réservées au prestataire de paiement (CDC §16.4).
 */
export function createEndpoints(client: ApiClient) {
  const call = async <S extends z.ZodType>(
    method: string,
    path: string,
    schema: S,
    opts: {
      query?: Query;
      body?: unknown;
      auth?: boolean;
      idempotencyKey?: string;
      signal?: AbortSignal;
    } = {},
  ): Promise<ApiResult<z.output<S>>> => client.request<z.output<S>>(method, path, { ...opts, schema });
  const list = async <S extends z.ZodType>(
    path: string,
    schema: S,
    query?: Query,
  ): Promise<Page<z.output<S>>> => asPage(await call('GET', path, z.array(schema), query ? { query } : {}));
  const none = z.unknown();

  return {
    auth: {
      register: async (body: RegisterRequest) =>
        (await call('POST', '/auth/register', authResultSchema, { body, auth: false })).data,
      login: async (body: LoginRequest) =>
        (await call('POST', '/auth/login', authResultSchema, { body, auth: false })).data,
      requestOtp: async (identifier: string) =>
        (await call('POST', '/auth/otp/request', none, { body: { identifier }, auth: false })).message,
      verifyOtp: async (identifier: string, code: string) =>
        (
          await call('POST', '/auth/otp/verify', authResultSchema, {
            body: { identifier, code },
            auth: false,
          })
        ).data,
      refresh: async (refreshToken: string) =>
        (await call('POST', '/auth/refresh', authTokensSchema, { body: { refreshToken }, auth: false })).data,
      logout: async () => {
        await call('POST', '/auth/logout', none);
      },
    },
    me: {
      get: async () => (await call('GET', '/me', userSchema)).data,
      update: async (body: Partial<{ name: string; email: string | null; phone: string }>) =>
        (await call('PATCH', '/me', userSchema, { body })).data,
      addresses: () => list('/me/addresses', addressSchema),
      createAddress: async (body: AddressInput) =>
        (await call('POST', '/me/addresses', addressSchema, { body })).data,
      updateAddress: async (id: string, body: Partial<AddressInput>) =>
        (await call('PATCH', `/me/addresses/${id}`, addressSchema, { body })).data,
      deleteAddress: async (id: string) => {
        await call('DELETE', `/me/addresses/${id}`, none);
      },
      notifications: (params: ListParams = {}) =>
        list('/me/notifications', notificationSchema, params as Query),
      markNotificationRead: async (id: string) =>
        (await call('PATCH', `/me/notifications/${id}`, notificationSchema, { body: { read: true } })).data,
      notificationPreferences: async () =>
        (await call('GET', '/me/notification-preferences', notificationPreferencesSchema)).data,
      updateNotificationPreferences: async (body: Partial<NotificationPreferences>) =>
        (await call('PATCH', '/me/notification-preferences', notificationPreferencesSchema, { body })).data,
    },
    catalog: {
      categories: () => list('/categories', categorySchema),
      products: (params: ProductListParams = {}) => list('/products', productSchema, params as Query),
      product: async (id: string) => (await call('GET', `/products/${id}`, productSchema)).data,
      kits: (params: ListParams = {}) => list('/kits', kitSchema, params as Query),
      kit: async (id: string) => (await call('GET', `/kits/${id}`, kitSchema)).data,
      /** Validation serveur d'un kit (règle riz + huile, stock, limites). */
      validateKit: async (body: KitComposition, signal?: AbortSignal) =>
        (
          await call('POST', '/kits/validate', kitValidationResultSchema, {
            body,
            ...(signal ? { signal } : {}),
          })
        ).data,
      /** Prix recalculé par le serveur. */
      pricePreview: async (body: KitComposition, signal?: AbortSignal) =>
        (
          await call('POST', '/kits/price-preview', kitPricePreviewSchema, {
            body,
            ...(signal ? { signal } : {}),
          })
        ).data,
    },
    cart: {
      get: async () => (await call('GET', '/cart', cartSchema)).data,
      addItem: async (body: CartItemInput) => (await call('POST', '/cart/items', cartSchema, { body })).data,
      updateItem: async (id: string, quantity: number) =>
        (await call('PATCH', `/cart/items/${encodeURIComponent(id)}`, cartSchema, { body: { quantity } }))
          .data,
      removeItem: async (id: string) =>
        (await call('DELETE', `/cart/items/${encodeURIComponent(id)}`, cartSchema)).data,
    },
    orders: {
      /** `idempotencyKey` : à générer UNE fois par tentative de commande (réutilisée en cas de nouvel essai). */
      create: async (body: CreateOrderRequest, idempotencyKey?: string) =>
        (await call('POST', '/orders', orderSchema, { body, ...(idempotencyKey ? { idempotencyKey } : {}) }))
          .data,
      list: (params: ListParams & { status?: OrderStatus } = {}) =>
        list('/orders', orderSchema, params as Query),
      get: async (id: string) => (await call('GET', `/orders/${id}`, orderSchema)).data,
      timeline: async (id: string) =>
        (await call('GET', `/orders/${id}/timeline`, z.array(timelineEventSchema))).data,
      requestCancellation: async (id: string, reason: string) =>
        (await call('POST', `/orders/${id}/cancel-request`, orderSchema, { body: { reason } })).data,
    },
    payments: {
      initiate: async (body: InitiatePaymentRequest, idempotencyKey?: string) =>
        (
          await call('POST', '/payments/initiate', initiatePaymentResultSchema, {
            body,
            ...(idempotencyKey ? { idempotencyKey } : {}),
          })
        ).data,
      get: async (id: string) => (await call('GET', `/payments/${id}`, paymentSchema)).data,
      history: (params: ListParams = {}) => list('/payments', paymentSchema, params as Query),
    },
    tickets: {
      list: (params: ListParams = {}) => list('/tickets', ticketSchema, params as Query),
      get: async (id: string) => (await call('GET', `/tickets/${id}`, ticketSchema)).data,
      create: async (body: CreateTicketRequest) =>
        (await call('POST', '/tickets', ticketSchema, { body })).data,
    },
    admin: {
      dashboard: async () => (await call('GET', '/admin/reports/dashboard', dashboardSchema)).data,
      products: (params: ListParams = {}) => list('/admin/products', productSchema, params as Query),
      createProduct: async (body: ProductUpsert) =>
        (await call('POST', '/admin/products', productSchema, { body })).data,
      updateProduct: async (id: string, body: Partial<ProductUpsert>) =>
        (await call('PATCH', `/admin/products/${id}`, productSchema, { body })).data,
      deleteProduct: async (id: string) => {
        await call('DELETE', `/admin/products/${id}`, none);
      },
      kits: (params: ListParams = {}) => list('/admin/kits', kitSchema, params as Query),
      createKit: async (body: Partial<Kit>) => (await call('POST', '/admin/kits', kitSchema, { body })).data,
      updateKit: async (id: string, body: Partial<Kit>) =>
        (await call('PATCH', `/admin/kits/${id}`, kitSchema, { body })).data,
      deleteKit: async (id: string) => {
        await call('DELETE', `/admin/kits/${id}`, none);
      },
      orders: (params: ListParams & { status?: OrderStatus } = {}) =>
        list('/admin/orders', orderSchema, params as Query),
      order: async (id: string) => (await call('GET', `/admin/orders/${id}`, orderSchema)).data,
      updateOrderStatus: async (id: string, status: OrderStatus, reason?: string) =>
        (await call('PATCH', `/admin/orders/${id}`, orderSchema, { body: { status, reason } })).data,
      stocks: (params: ListParams = {}) => list('/admin/stocks', stockItemSchema, params as Query),
      createStockMovement: async (body: StockMovementInput) =>
        (await call('POST', '/admin/stock-movements', stockItemSchema, { body })).data,
      deliveries: (params: ListParams & { status?: DeliveryStatus } = {}) =>
        list('/admin/deliveries', deliverySchema, params as Query),
      updateDelivery: async (
        id: string,
        body: { status?: DeliveryStatus; agentName?: string; scheduledAt?: string },
      ) => (await call('PATCH', `/admin/deliveries/${id}`, deliverySchema, { body })).data,
      payments: (params: ListParams = {}) => list('/admin/payments', paymentSchema, params as Query),
      tickets: (params: ListParams & { status?: TicketStatus } = {}) =>
        list('/admin/tickets', ticketSchema, params as Query),
      updateTicket: async (id: string, body: { status?: TicketStatus; reply?: string }) =>
        (await call('PATCH', `/admin/tickets/${id}`, ticketSchema, { body })).data,
      users: (params: ListParams = {}) => list('/admin/users', userSchema, params as Query),
      updateUser: async (id: string, body: Partial<{ role: string; status: 'ACTIVE' | 'DISABLED' }>) =>
        (await call('PATCH', `/admin/users/${id}`, userSchema, { body })).data,
    },
  };
}

export type ApiEndpoints = ReturnType<typeof createEndpoints>;
