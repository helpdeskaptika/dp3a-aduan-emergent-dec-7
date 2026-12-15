// Local authentication backed by MongoDB through the FastAPI API.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { apiPost } from "@/lib/api";

export interface AuthUser {
  user_id: string;
  email: string | null;
  role: string;
}

export type AuthState = "loading" | "ready" | "unavailable";
interface AuthContextValue {
  user: AuthUser | null;
  isSignedIn: boolean;
  getToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const AuthStateContext = createContext<AuthState>("loading");

export default function LocalAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [state, setState] = useState<AuthState>("loading");

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { credentials: "include" });
      if (!res.ok) throw new Error("session unavailable");
      const data = (await res.json()) as { authenticated: boolean; user: AuthUser | null };
      setUser(data.authenticated ? data.user : null);
      setState("ready");
    } catch {
      setState("unavailable");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    await apiPost("/auth/logout");
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isSignedIn: user !== null,
      // Sessions are HttpOnly cookies. Keeping this method preserves the API
      // used by the admin panels while preventing tokens from entering JS.
      getToken: async () => null,
      signOut,
      refresh,
    }),
    [refresh, signOut, user],
  );

  return (
    <AuthStateContext.Provider value={state}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </AuthStateContext.Provider>
  );
}

export function useAuthState(): AuthState {
  return useContext(AuthStateContext);
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside LocalAuthProvider");
  return context;
}

export function UserButton() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => void signOut().then(() => navigate("/"))}
      title={user?.email ?? "Sign out"}
    >
      Keluar
    </Button>
  );
}
