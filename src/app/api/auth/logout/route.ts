import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  revokeSession,
  SESSION_COOKIE_NAME,
  CSRF_COOKIE_NAME,
  requireCsrf,
} from "@/lib/auth";

function getCookieFromRequest(request: Request, name: string) {
  const m = request.headers.get("cookie")?.match(new RegExp(`${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

export async function POST(request: Request) {
  const csrf = await requireCsrf(request);
  if (csrf) return csrf;
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  } catch {
    token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
  }
  if (!token) token = getCookieFromRequest(request, SESSION_COOKIE_NAME);
  if (token) await revokeSession(token);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  res.cookies.set(CSRF_COOKIE_NAME, "", { path: "/", maxAge: 0 });
  return res;
}
