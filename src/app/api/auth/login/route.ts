import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  verifyPassword,
  createSession,
  sessionCookieOptions,
  csrfCookieOptions,
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  rateLimit,
} from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "local";
  const rl = rateLimit(
    `login:${ip}`,
    process.env.NODE_ENV === "production" ? 10 : 100,
    60_000,
  );
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many attempts" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
    );
  }
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid" }, { status: 400 });
  }
  const staff = await prisma.staff.findUnique({
    where: { email: parsed.data.email },
  });
  if (!staff || !staff.isActive || !staff.passwordHash) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  const ok = await verifyPassword(parsed.data.password, staff.passwordHash);
  if (!ok) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  const { token, csrfToken } = await createSession({
    role: staff.role as never,
    staffId: staff.id,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent") ?? undefined,
  });
  await logAudit({
    actorId: staff.id,
    actorRole: staff.role,
    action: "LOGIN",
    entityType: "Staff",
    entityId: staff.id,
  });
  const res = NextResponse.json({
    ok: true,
    user: {
      id: staff.id,
      name: staff.name,
      email: staff.email,
      role: staff.role,
    },
    csrfToken,
  });
  res.cookies.set(SESSION_COOKIE_NAME, token, sessionCookieOptions());
  res.cookies.set(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions());
  return res;
}
