import React, { createContext, useContext, useEffect, useState } from "react";

type User = { username: string } | null;
type AuthCtx = {
  user: User;
  token: string | null;
  loading: boolean;
  login: (u: string, p: string) => Promise<boolean>;
  logout: () => void;
};

const TOKEN_KEY = "ulink_token";
const USERNAME_KEY = "ulink_username";
const DEMO_USERS = [{ username: "admin", password: "password123" }];

const API_BASE = import.meta.env.VITE_API_BASE || "";
const LOGIN_PATH = import.meta.env.VITE_LOGIN_PATH || "/auth/login";

const Ctx = createContext<AuthCtx | undefined>(undefined);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [user, setUser] = useState<User>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // avoid infinite "loading" -> blank
    const t = localStorage.getItem(TOKEN_KEY);
    const name = localStorage.getItem(USERNAME_KEY);
    if (t && name) { setToken(t); setUser({ username: name }); }
    setLoading(false);
  }, []);

  const login = async (u: string, p: string) => {
    if (API_BASE) {
      try {
        const r = await fetch(`${API_BASE}${LOGIN_PATH}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: u, password: p })
        });
        if (!r.ok) return false;
        const data = (await r.json()) as { token?: string; username?: string };
        if (!data?.token) return false;
        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(USERNAME_KEY, data.username || u);
        setToken(data.token); setUser({ username: data.username || u });
        return true;
      } catch { return false; }
    }
    const ok = DEMO_USERS.some(x => x.username === u && x.password === p);
    if (!ok) return false;
    localStorage.setItem(TOKEN_KEY, "demo-token");
    localStorage.setItem(USERNAME_KEY, u);
    setToken("demo-token"); setUser({ username: u });
    return true;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
    setToken(null); setUser(null);
  };

  return <Ctx.Provider value={{ user, token, loading, login, logout }}>{children}</Ctx.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};