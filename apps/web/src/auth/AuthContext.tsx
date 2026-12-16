import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { api, isTransient, setUnauthorizedHandler, sleep, tokenStore } from "../lib/api";
import type { AuthResponse, User } from "../lib/types";

type AuthState =
  | { status: "loading"; user: null }
  | { status: "signed-in"; user: User }
  | { status: "signed-out"; user: null };

type AuthContextValue = AuthState & {
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// 30 x 3 s covers a cold start of the free API host
const RESTORE_ATTEMPTS = 30;
const RESTORE_RETRY_MS = 3000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>(() =>
    tokenStore.get() ? { status: "loading", user: null } : { status: "signed-out", user: null },
  );

  const logout = useCallback(() => {
    tokenStore.clear();
    queryClient.clear();
    setState({ status: "signed-out", user: null });
  }, [queryClient]);

  // Restore the session from a stored token. A sleeping server is retried (the free API host
  // can take about a minute to wake up); only a real 401 means the token is no longer valid.
  useEffect(() => {
    if (state.status !== "loading") return;
    const controller = new AbortController();

    (async () => {
      for (let attempt = 1; ; attempt++) {
        try {
          const { user } = await api<{ user: User }>("/auth/me", { signal: controller.signal });
          setState({ status: "signed-in", user });
          return;
        } catch (err) {
          if (controller.signal.aborted) return;
          if (!isTransient(err) || attempt >= RESTORE_ATTEMPTS) {
            logout();
            return;
          }
          await sleep(RESTORE_RETRY_MS);
        }
      }
    })();

    return () => controller.abort();
  }, [state.status, logout]);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(undefined);
  }, [logout]);

  const signIn = useCallback(({ user, token }: AuthResponse) => {
    tokenStore.set(token);
    setState({ status: "signed-in", user });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      signIn(await api<AuthResponse>("/auth/login", { method: "POST", body: { email, password } }));
    },
    [signIn],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      signIn(
        await api<AuthResponse>("/auth/register", {
          method: "POST",
          body: { name, email, password },
        }),
      );
    },
    [signIn],
  );

  const value = useMemo(
    () => ({ ...state, login, register, logout }),
    [state, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside <AuthProvider>");
  return context;
}
