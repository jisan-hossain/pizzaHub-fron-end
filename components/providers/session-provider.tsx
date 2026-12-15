"use client";

import * as React from "react";
import { authClient } from "@/lib/auth-client";
import type { AppUser } from "@/lib/types";

type RawSessionUser = Partial<AppUser> & { id?: string; name?: string; email?: string };

interface SessionContextValue {
  user: AppUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  isBlocked: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const SessionContext = React.createContext<SessionContextValue | null>(null);

function normalizeUser(raw: RawSessionUser | null | undefined): AppUser | null {
  if (!raw?.id) return null;
  const plan = raw.subscriptionPlan === "premium" ? "premium" : "free";
  const role = raw.role === "vendor" || raw.role === "admin" ? raw.role : "customer";
  return {
    id: raw.id,
    name: raw.name || "",
    email: raw.email || "",
    emailVerified: Boolean(raw.emailVerified),
    image: raw.image ?? null,
    role,
    isBlocked: Boolean(raw.isBlocked),
    subscriptionPlan: plan,
    isPremium: plan === "premium",
    subscriptionExpiresAt: raw.subscriptionExpiresAt ?? null,
    premiumSince: raw.premiumSince ?? null,
    businessName: raw.businessName || "",
    restaurantDescription: raw.restaurantDescription || "",
    restaurantLocation: raw.restaurantLocation || "",
    restaurantCity: raw.restaurantCity || "",
    restaurantImage: raw.restaurantImage || "",
    restaurantContact: raw.restaurantContact || "",
    restaurantPhone: raw.restaurantPhone || "",
    createdAt: raw.createdAt ?? null,
    updatedAt: raw.updatedAt ?? null,
  };
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { data, isPending, refetch } = authClient.useSession();

  const user = React.useMemo(
    () => normalizeUser(data?.user as unknown as RawSessionUser | undefined),
    [data?.user]
  );

  const refresh = React.useCallback(async () => {
    await refetch();
  }, [refetch]);

  const logout = React.useCallback(async () => {
    await authClient.signOut();
    await refetch();
  }, [refetch]);

  const value = React.useMemo<SessionContextValue>(
    () => ({
      user,
      loading: isPending,
      isAuthenticated: Boolean(user),
      isBlocked: Boolean(user?.isBlocked),
      refresh,
      logout,
    }),
    [user, isPending, refresh, logout]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext() {
  const context = React.useContext(SessionContext);
  if (!context) {
    throw new Error("useSessionContext must be used inside a SessionProvider");
  }
  return context;
}
