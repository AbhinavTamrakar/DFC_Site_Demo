"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiRequest } from "@/lib/services/http";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
}

interface AdminAuthContextValue {
  user: AdminUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const TOKEN_KEY = "dfc_admin_token";

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null;
    if (!stored) {
      setLoading(false);
      if (pathname !== "/admin/login") {
        router.replace("/admin/login");
      }
      return;
    }

    setToken(stored);
    apiRequest<AdminUser>("/admin/auth/me", { token: stored })
      .then((me) => {
        if (!me.is_admin) {
          throw new Error("Not an admin");
        }
        setUser(me);
        if (pathname === "/admin/login") {
          router.replace("/admin");
        }
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
        if (pathname !== "/admin/login") {
          router.replace("/admin/login");
        }
      })
      .finally(() => setLoading(false));
  }, [pathname, router]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiRequest<{ token: string; user: AdminUser }>("/admin/auth/login", {
      method: "POST",
      body: { email, password },
    });
    localStorage.setItem(TOKEN_KEY, res.token);
    setToken(res.token);
    setUser(res.user);
    router.replace("/admin");
  }, [router]);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await apiRequest("/admin/auth/logout", { method: "POST", token });
      } catch {
        // Ignore network errors on logout
      }
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    router.replace("/admin/login");
  }, [token, router]);

  return (
    <AdminAuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }
  return ctx;
}
