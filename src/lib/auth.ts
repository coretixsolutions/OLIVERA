import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "olivera_session";
const CSRF_COOKIE = "olivera_csrf";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function generateToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(input: {
  role: "GUEST" | "CUSTOMER" | "CASHIER" | "KITCHEN" | "MANAGER" | "ADMIN";
  staffId?: string;
  customerId?: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const token = generateToken();
  const csrfToken = generateToken(16);
  const session = await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      role: input.role as never,
      staffId: input.staffId,
      customerId: input.customerId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
      csrfToken,
    },
  });
  return { token, csrfToken, session };
}

export async function getSessionByToken(token: string | null | undefined) {
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
  });
  if (!session) return null;
  if (session.revokedAt) return null;
  if (session.expiresAt < new Date()) return null;
  return session;
}

export async function revokeSession(token: string) {
  const session = await getSessionByToken(token);
  if (!session) return;
  await prisma.session.update({
    where: { id: session.id },
    data: { revokedAt: new Date() },
  });
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  };
}

export function csrfCookieOptions() {
  return {
    httpOnly: false,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  };
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
export const CSRF_COOKIE_NAME = CSRF_COOKIE;

// Rate limiter (in-memory, best-effort)
const buckets = new Map<string, { count: number; reset: number }>();
export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, remaining: limit - 1 };
  }
  if (b.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfter: Math.ceil((b.reset - now) / 1000),
    };
  }
  b.count += 1;
  return { ok: true, remaining: limit - b.count };
}

export function verifyCsrf(
  request: Request,
  session: { csrfToken: string } | null,
) {
  if (!session) return false;
  const header = request.headers.get("x-csrf-token");
  const cookie = request.headers
    .get("cookie")
    ?.match(/olivera_csrf=([^;]+)/)?.[1];
  const token = header || (cookie ? decodeURIComponent(cookie) : null);
  return !!token && token === session.csrfToken;
}

export async function getSessionFromRequest(request: Request) {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/olivera_session=([^;]+)/);
  if (!match) return null;
  return getSessionByToken(decodeURIComponent(match[1]));
}

// Requires a session-bound CSRF token on state-changing requests.
// Returns a NextResponse (403) when CSRF is missing/invalid, or null when OK.
// Only enforce when the request carries the session cookie (cookie-authenticated),
// which is the CSRF-vulnerable authentication mode. Idempotent/public flows that
// do not send the session cookie are exempt.
export async function requireCsrf(request: Request) {
  const hasSessionCookie =
    request.headers.get("cookie")?.includes(`${SESSION_COOKIE_NAME}=`) ?? false;
  if (!hasSessionCookie) return null;
  const session = await getSessionFromRequest(request);
  if (!session || !verifyCsrf(request, session)) {
    return NextResponse.json({ error: "CSRF token required" }, { status: 403 });
  }
  return null;
}
