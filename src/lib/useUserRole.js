"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getTokenFromClient } from "@/lib/getTokenFromClient";

export function normalizeRole(role) {
  const value = String(role || "").trim().toLowerCase();
  if (value === "owner") return "Owner";
  if (value === "admin") return "Admin";
  return "Customer";
}

/**
 * Resolves the authenticated user's real role from the API server (single
 * source of truth: MongoDB `user` collection). Falls back to the Better Auth
 * session role while loading.
 */
export function useUserRole() {
  const { data: session, isPending } = useSession();
  const [resolvedRole, setResolvedRole] = useState(null);
  const [suspended, setSuspended] = useState(false);

  const sessionEmail = session?.user?.email || "";
  const sessionId = session?.user?.id || "";
  const sessionRole = session?.user?.role || "";
  const userKey = session?.user ? `${sessionId}|${sessionEmail}` : "";

  useEffect(() => {
    let active = true;

    if (isPending || !userKey) return undefined;

    async function resolveRole() {
      let resolved = normalizeRole(sessionRole || "Customer");
      let isSuspendedAccount = false;

      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || "";
        const token = await getTokenFromClient();
        if (baseUrl && token) {
          const res = await fetch(`${baseUrl}/api/users/profile`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          });
          if (res.ok) {
            const data = await res.json();
            const profile = data?.data || data?.user || data;
            if (profile?.role) {
              resolved = normalizeRole(profile.role);
            }
            if (String(profile?.status || "").toLowerCase() === "suspended") {
              isSuspendedAccount = true;
            }
          } else if (res.status === 403) {
            const errData = await res.json().catch(() => ({}));
            if (/suspended/i.test(String(errData?.message || ""))) {
              isSuspendedAccount = true;
            }
          }
        }
      } catch {
        // Keep session-based role fallback.
      }

      if (active) {
        setSuspended(isSuspendedAccount);
        if (!isSuspendedAccount) {
          setResolvedRole({ key: userKey, role: resolved });
          if (typeof window !== "undefined") {
            localStorage.setItem("userRole", resolved);
          }
        }
      }
    }

    resolveRole();
    return () => {
      active = false;
    };
  }, [isPending, userKey, sessionRole]);

  const hasUser = Boolean(userKey);
  const role = hasUser
    ? resolvedRole?.key === userKey
      ? resolvedRole.role
      : normalizeRole(sessionRole || "Customer")
    : null;
  const loadingRole =
    isPending || suspended || (hasUser && resolvedRole?.key !== userKey);

  return { session, isPending, role, loadingRole, isSuspended: suspended };
}
