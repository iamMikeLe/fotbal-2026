import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api, TOKEN_KEY } from "./api";
import type { AuthUser } from "../types";
import { AuthContext } from "./useAuth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get<AuthUser>("/users/me")
      .then((r) => setUser(r.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  const login = async (identifier: string, password: string) => {
    const { data } = await api.post<{ jwt: string; user: AuthUser }>(
      "/auth/local",
      { identifier, password }
    );
    localStorage.setItem(TOKEN_KEY, data.jwt);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
