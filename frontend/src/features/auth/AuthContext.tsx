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
import {
  api,
  setAccessToken,
  setSessionLostHandler,
  toApiError,
} from '@/lib/apiClient';
import type { ApiEnvelope, AuthUser, LoginResponse } from '@/types/api';

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the initial silent-refresh attempt settles. */
  isInitialising: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitialising, setIsInitialising] = useState(true);
  const refreshTimer = useRef<number | null>(null);

  const clearSession = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    if (refreshTimer.current) {
      window.clearTimeout(refreshTimer.current);
      refreshTimer.current = null;
    }
  }, []);

  /**
   * Refresh proactively at ~80% of the token's life. Waiting for a 401 works,
   * but it means the user's first click after a lull always pays for a retry.
   */
  const scheduleRefresh = useCallback((expiresInSeconds: number) => {
    if (refreshTimer.current) window.clearTimeout(refreshTimer.current);
    const delay = Math.max(30, expiresInSeconds * 0.8) * 1000;

    refreshTimer.current = window.setTimeout(() => {
      void (async () => {
        try {
          const { data } = await api.post<ApiEnvelope<LoginResponse>>('/auth/refresh');
          setAccessToken(data.data.accessToken);
          setUser(data.data.user);
          scheduleRefresh(data.data.expiresInSeconds);
        } catch {
          clearSession();
        }
      })();
    }, delay);
  }, [clearSession]);

  /**
   * On mount, try to exchange the httpOnly refresh cookie for an access token.
   * This is what makes a page reload keep the session without ever putting a
   * long-lived credential somewhere JavaScript can read it.
   */
  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const { data } = await api.post<ApiEnvelope<LoginResponse>>('/auth/refresh');
        if (cancelled) return;
        setAccessToken(data.data.accessToken);
        setUser(data.data.user);
        scheduleRefresh(data.data.expiresInSeconds);
      } catch {
        // No valid session — expected for a first-time or signed-out visitor.
        if (!cancelled) clearSession();
      } finally {
        if (!cancelled) setIsInitialising(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [clearSession, scheduleRefresh]);

  // Lets the axios interceptor drop the session when a refresh finally fails.
  useEffect(() => {
    setSessionLostHandler(clearSession);
    return () => setSessionLostHandler(null);
  }, [clearSession]);

  const login = useCallback(
    async (identifier: string, password: string): Promise<AuthUser> => {
      const { data } = await api.post<ApiEnvelope<LoginResponse>>('/auth/login', {
        identifier,
        password,
      });
      setAccessToken(data.data.accessToken);
      setUser(data.data.user);
      scheduleRefresh(data.data.expiresInSeconds);
      return data.data.user;
    },
    [scheduleRefresh],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      // A failed logout call must still clear local state — otherwise the UI
      // claims the user is signed in when their token is already useless.
      toApiError(error);
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(async () => {
    const { data } = await api.get<ApiEnvelope<AuthUser>>('/auth/me');
    setUser(data.data);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isInitialising,
      isAuthenticated: user !== null,
      login,
      logout,
      refreshUser,
    }),
    [user, isInitialising, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
};
