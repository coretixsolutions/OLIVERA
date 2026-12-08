export type DemoRole = "GUEST" | "CUSTOMER" | "STAFF" | "KITCHEN" | "ADMIN";

/** Normalize a session/DB role value to the app-level DemoRole used by RBAC checks. */
export function normalizeRole(value: string | null | undefined): DemoRole {
  const v = (value ?? "").toUpperCase();
  if (v === "ADMIN") return "ADMIN";
  if (v === "KITCHEN") return "KITCHEN";
  if (v === "STAFF" || v === "CASHIER" || v === "MANAGER") return "STAFF";
  if (v === "CUSTOMER") return "CUSTOMER";
  return "GUEST";
}

export function parseRole(value: string | null | undefined): DemoRole {
  return normalizeRole(value);
}

/**
 * Synchronous role resolver — returns GUEST. Protected runtime paths must use
 * `getRoleFromRequestAsync`, which enforces server-side session validation.
 * This function is kept only for non-auth display contexts; it never trusts
 * client-supplied demo cookies/headers.
 */
export function getRoleFromRequest(_request: Request): DemoRole {
  void _request;
  return "GUEST";
}

export function hasRole(role: DemoRole, allowed: DemoRole[]) {
  if (role === "ADMIN") return true;
  return allowed.includes(role);
}

/**
 * Server-side session-first role resolution. Returns GUEST when no valid
 * session is present. Does NOT fall back to demo cookies/headers.
 */
export async function getRoleFromRequestAsync(
  request: Request,
): Promise<DemoRole> {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/olivera_session=([^;]+)/);
  if (!match) return "GUEST";
  try {
    const { getSessionByToken } = await import("@/lib/auth");
    const session = await getSessionByToken(decodeURIComponent(match[1]));
    if (!session) return "GUEST";
    return normalizeRole(session.role);
  } catch {
    return "GUEST";
  }
}

import { NextResponse } from "next/server";

/**
 * Enforce session-authenticated role access for protected API routes.
 * Returns 401 when unauthenticated, 403 when authenticated but unauthorized.
 */
export async function requireApiRole(
  request: Request,
  allowed: DemoRole[],
): Promise<{ role: DemoRole } | NextResponse> {
  const role = await getRoleFromRequestAsync(request);
  if (role === "GUEST") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasRole(role, allowed)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return { role };
}
