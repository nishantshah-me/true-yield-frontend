"use client";

import * as React from "react";

import {
  ACTIVE_CLIENT_STORAGE_KEY,
  api,
  TOKEN_STORAGE_KEY,
  type ClientSummary,
  type UserInfo,
} from "@/lib/api";

interface AuthContextValue {
  user: UserInfo | null;
  loading: boolean;
  clients: ClientSummary[];
  activeClientId: number | null;
  activeClient: ClientSummary | null;
  setActiveClientId: (clientId: number) => void;
  refreshClients: () => Promise<void>;
  login: (email: string, password: string) => Promise<UserInfo>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserInfo | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [clients, setClients] = React.useState<ClientSummary[]>([]);
  const [activeClientId, setActiveClientIdState] = React.useState<number | null>(null);

  const loadClientsForAdvisor = React.useCallback(async (role: UserInfo["role"]) => {
    if (role !== "advisor") {
      setClients([]);
      setActiveClientIdState(null);
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(ACTIVE_CLIENT_STORAGE_KEY);
      }
      return;
    }

    try {
      const list = await api.listClients();
      setClients(list);
      if (list.length === 0) {
        setActiveClientIdState(null);
        if (typeof window !== "undefined") {
          window.localStorage.removeItem(ACTIVE_CLIENT_STORAGE_KEY);
        }
        return;
      }

      const storedRaw =
        typeof window !== "undefined" ? window.localStorage.getItem(ACTIVE_CLIENT_STORAGE_KEY) : null;
      const storedId = storedRaw ? Number(storedRaw) : NaN;
      const matched = list.find((c) => c.id === storedId);
      const nextId = matched ? matched.id : list[0].id;
      setActiveClientIdState(nextId);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(ACTIVE_CLIENT_STORAGE_KEY, String(nextId));
      }
    } catch {
      setClients([]);
    }
  }, []);

  const refreshUser = React.useCallback(async () => {
    const token =
      typeof window !== "undefined" ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
    if (!token) {
      setUser(null);
      setClients([]);
      setActiveClientIdState(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.me();
      setUser(me);
      await loadClientsForAdvisor(me.role);
    } catch {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(ACTIVE_CLIENT_STORAGE_KEY);
      setUser(null);
      setClients([]);
      setActiveClientIdState(null);
    } finally {
      setLoading(false);
    }
  }, [loadClientsForAdvisor]);

  React.useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const setActiveClientId = React.useCallback((clientId: number) => {
    setActiveClientIdState(clientId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_CLIENT_STORAGE_KEY, String(clientId));
    }
  }, []);

  const refreshClients = React.useCallback(async () => {
    if (user?.role === "advisor") {
      await loadClientsForAdvisor(user.role);
    }
  }, [user?.role, loadClientsForAdvisor]);

  const login = React.useCallback(
    async (email: string, password: string) => {
      const res = await api.login(email, password);
      window.localStorage.setItem(TOKEN_STORAGE_KEY, res.access_token);
      setUser(res.user);
      await loadClientsForAdvisor(res.user.role);
      return res.user;
    },
    [loadClientsForAdvisor]
  );

  const logout = React.useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore logout network error
    }
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(ACTIVE_CLIENT_STORAGE_KEY);
    setUser(null);
    setClients([]);
    setActiveClientIdState(null);
  }, []);

  const activeClient = React.useMemo(
    () => clients.find((c) => c.id === activeClientId) ?? null,
    [clients, activeClientId]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        clients,
        activeClientId,
        activeClient,
        setActiveClientId,
        refreshClients,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
