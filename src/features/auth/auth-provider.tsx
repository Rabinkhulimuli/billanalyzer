"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { API_UNAUTHORIZED_EVENT, ApiRequestError, api } from "@/lib/api";
import type { ApiResponse, AuthUser } from "@/lib/types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "error";
type AuthContextValue = {
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;
  refresh: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setError(null);
      setStatus("unauthenticated");
    };
    window.addEventListener(API_UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(API_UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void api.get<ApiResponse<AuthUser>>("/api/v1/auth/me")
      .then((response) => {
        if (cancelled) return;
        if (!response?.data) throw new Error("Session response is missing user data");
        setUser(response.data);
        setError(null);
        setStatus("authenticated");
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiRequestError && cause.status === 401) {
          setUser(null);
          setError(null);
          setStatus("unauthenticated");
          return;
        }
        setUser(null);
        setError(cause instanceof Error ? cause.message : "Could not verify the session");
        setStatus("error");
      });
    return () => { cancelled = true; };
  }, []);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const response = await api.get<ApiResponse<AuthUser>>("/api/v1/auth/me");
      if (!response?.data) throw new Error("Session response is missing user data");
      setUser(response.data);
      setError(null);
      setStatus("authenticated");
    } catch (cause) {
      if (cause instanceof ApiRequestError && cause.status === 401) {
        setUser(null);
        setError(null);
        setStatus("unauthenticated");
        return;
      }
      setUser(null);
      setError(cause instanceof Error ? cause.message : "Could not verify the session");
      setStatus("error");
    }
  }, []);

  const authenticate = useCallback(async (
    endpoint: "login" | "register",
    email: string,
    password: string,
  ) => {
    setError(null);
    setStatus("unauthenticated");
    const response = await api.post<ApiResponse<AuthUser>>(`/api/v1/auth/${endpoint}`, {
      email,
      password,
    });
    if (!response?.data) throw new Error("Authentication response is missing user data");
    setUser(response.data);
    setError(null);
    setStatus("authenticated");
  }, []);

  const login = useCallback((email: string, password: string) => (
    authenticate("login", email, password)
  ), [authenticate]);
  const register = useCallback((email: string, password: string) => (
    authenticate("register", email, password)
  ), [authenticate]);

  const logout = useCallback(async () => {
    await api.post("/api/v1/auth/logout");
    setUser(null);
    setError(null);
    setStatus("unauthenticated");
  }, []);

  const value = useMemo(
    () => ({ user, status, error, refresh, login, register, logout }),
    [user, status, error, refresh, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used within AuthProvider");
  return value;
}
