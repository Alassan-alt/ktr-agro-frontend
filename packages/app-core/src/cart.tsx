import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addToLocalCart,
  countItems,
  displaySubtotal,
  planCartMerge,
  removeLocalLine,
  setLocalLineQuantity,
  type Cart,
  type CartItemInput,
  type CartLine,
  type LineMeta,
} from '@ktr/shared';
import { useAuth } from './auth';
import { useRuntime } from './provider-context';

const CART_KEY = 'ktr.guest-cart';

export interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  /** true quand le panier vient du serveur (utilisateur connecté). */
  isServerCart: boolean;
  loading: boolean;
  add(input: CartItemInput, meta: LineMeta): Promise<void>;
  setQuantity(lineId: string, quantity: number): Promise<void>;
  remove(lineId: string): Promise<void>;
  refresh(): Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { api, storage } = useRuntime();
  const { user, status } = useAuth();
  const qc = useQueryClient();
  const [guest, setGuest] = useState<CartLine[]>([]);
  const [guestReady, setGuestReady] = useState(false);
  const merging = useRef(false);

  // Chargement du panier visiteur persistant
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await storage.getItem(CART_KEY);
        if (alive && raw) setGuest(JSON.parse(raw) as CartLine[]);
      } catch {
        /* panier illisible : on repart de zéro */
      }
      if (alive) setGuestReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [storage]);

  const persistGuest = useCallback(
    (lines: CartLine[]) => {
      setGuest(lines);
      void (lines.length ? storage.setItem(CART_KEY, JSON.stringify(lines)) : storage.removeItem(CART_KEY));
    },
    [storage],
  );

  const authed = status === 'authenticated' && !!user;
  const serverQuery = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => api.cart.get(),
    enabled: authed,
  });

  // Fusion panier visiteur → panier serveur à la connexion (règle SUM, À VALIDER avec le client)
  useEffect(() => {
    if (!authed || !guestReady || guest.length === 0 || merging.current) return;
    merging.current = true;
    (async () => {
      try {
        let cart: Cart = await api.cart.get();
        const plan = planCartMerge(guest, cart.lines);
        for (const u of plan.toUpdate) cart = await api.cart.updateItem(u.id, u.quantity);
        for (const a of plan.toAdd) {
          try {
            cart = await api.cart.addItem(a);
          } catch {
            /* ligne refusée par le serveur (stock, règle kit) : on l'abandonne, l'utilisateur la verra manquer */
          }
        }
        qc.setQueryData(['cart', user?.id], cart);
        persistGuest([]);
      } finally {
        merging.current = false;
      }
    })();
  }, [authed, guestReady, guest, api, qc, user?.id, persistGuest]);

  const setServerCart = useCallback(
    (cart: Cart) => qc.setQueryData(['cart', user?.id], cart),
    [qc, user?.id],
  );

  const value = useMemo<CartContextValue>(() => {
    const server = authed ? serverQuery.data : undefined;
    const lines = authed ? (server?.lines ?? []) : guest;
    const subtotal = authed ? (server?.subtotal ?? 0) : displaySubtotal(guest);
    const deliveryFee = authed ? (server?.deliveryFee ?? 0) : 0;
    return {
      lines,
      count: countItems(lines),
      subtotal,
      deliveryFee,
      total: authed ? (server?.total ?? 0) : subtotal,
      isServerCart: authed,
      loading: status === 'loading' || !guestReady || (authed && serverQuery.isLoading),
      add: async (input, meta) => {
        if (authed) setServerCart(await api.cart.addItem(input));
        else persistGuest(addToLocalCart(guest, input, meta));
      },
      setQuantity: async (id, quantity) => {
        if (authed) setServerCart(await api.cart.updateItem(id, quantity));
        else persistGuest(setLocalLineQuantity(guest, id, quantity));
      },
      remove: async (id) => {
        if (authed) setServerCart(await api.cart.removeItem(id));
        else persistGuest(removeLocalLine(guest, id));
      },
      refresh: async () => {
        if (authed) await serverQuery.refetch();
      },
    };
  }, [authed, serverQuery, guest, guestReady, status, api, persistGuest, setServerCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const v = useContext(CartContext);
  if (!v) throw new Error('useCart doit être utilisé dans <AppProvider>.');
  return v;
}
