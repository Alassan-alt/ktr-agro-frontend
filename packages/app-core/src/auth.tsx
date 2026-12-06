import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, type LoginRequest, type RegisterRequest, type User } from '@ktr/shared';
import { useRuntime } from './provider-context';

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  user: User | null;
  status: AuthStatus;
  login(body: LoginRequest): Promise<User>;
  loginWithOtp(identifier: string, code: string): Promise<User>;
  register(body: RegisterRequest): Promise<User>;
  logout(): Promise<void>;
  updateProfile(body: { name?: string; email?: string | null; phone?: string }): Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { api, tokenStore, hooks } = useRuntime();
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const clear = useCallback(() => {
    setUser(null);
    setStatus('anonymous');
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'catalog' });
  }, [qc]);

  useEffect(() => {
    hooks.setAuthLostHandler(clear);
    return () => hooks.setAuthLostHandler(() => {});
  }, [hooks, clear]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const tokens = await tokenStore.get();
      if (!tokens) {
        if (!cancelled) setStatus('anonymous');
        return;
      }
      try {
        const me = await api.me.get();
        if (!cancelled) {
          setUser(me);
          setStatus('authenticated');
        }
      } catch (e) {
        if (!cancelled) {
          if (e instanceof ApiError && e.status === 401) await tokenStore.set(null);
          setStatus('anonymous');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, tokenStore]);

  const accept = useCallback(
    async (r: { user: User; tokens: Parameters<typeof tokenStore.set>[0] }) => {
      await tokenStore.set(r.tokens);
      setUser(r.user);
      setStatus('authenticated');
      return r.user;
    },
    [tokenStore],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login: async (body) => accept(await api.auth.login(body)),
      loginWithOtp: async (identifier, code) => accept(await api.auth.verifyOtp(identifier, code)),
      register: async (body) => accept(await api.auth.register(body)),
      logout: async () => {
        try {
          await api.auth.logout();
        } catch {
          /* la déconnexion locale prime */
        }
        await tokenStore.set(null);
        clear();
      },
      updateProfile: async (body) => {
        const me = await api.me.update(body);
        setUser(me);
        return me;
      },
    }),
    [user, status, api, tokenStore, accept, clear],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const v = useContext(AuthContext);
  if (!v) throw new Error('useAuth doit être utilisé dans <AppProvider>.');
  return v;
}
