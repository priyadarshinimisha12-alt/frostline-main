"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AuthUser, Role } from "@/types";
import * as authService from "@/services/authService";
import type { SignInInput } from "@/services/authService";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  signIn: (input: SignInInput) => Promise<AuthUser>;
  signInAsDemo: (role: Role) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  useEffect(() => {
    const session = authService.getSession();
    setUser(session);
    setStatus(session ? "authenticated" : "anonymous");
  }, []);

  const signIn = useCallback(async (input: SignInInput) => {
    const next = await authService.signIn(input);
    setUser(next);
    setStatus("authenticated");
    return next;
  }, []);

  const signInAsDemo = useCallback(async (role: Role) => {
    const next = await authService.signInAsDemo(role);
    setUser(next);
    setStatus("authenticated");
    return next;
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setUser(null);
    setStatus("anonymous");
  }, []);

  const value = useMemo(
    () => ({ user, status, signIn, signInAsDemo, signOut }),
    [user, status, signIn, signInAsDemo, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
