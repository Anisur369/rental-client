"use client";

import { authClient } from "@/lib/auth-client";

/**
 * Returns the Better Auth JWT access token for the current browser session.
 * Falls back to any legacy token stored in localStorage.
 */
export async function getTokenFromClient() {
  try {
    // Better Auth jwtClient plugin: GET /api/auth/token
    if (typeof authClient?.token === "function") {
      const result = await authClient.token();
      const token = result?.data?.token || result?.token;
      if (token) {
        return token;
      }
    }
  } catch {
    // Fall through to localStorage fallbacks below.
  }

  if (typeof window !== "undefined") {
    return (
      localStorage.getItem("equiprent_access_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("accessToken") ||
      ""
    );
  }

  return "";
}

/**
 * Builds request headers with the current JWT access token attached as
 * `Authorization: Bearer <token>`.
 */
export async function getAuthHeaders(extra = {}) {
  const token = await getTokenFromClient();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

/**
 * Convenience wrapper around fetch that attaches the JWT Authorization header.
 */
export async function authFetch(url, options = {}) {
  const token = await getTokenFromClient();
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
}
