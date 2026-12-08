import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSessionByToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function getCookieFromRequest(request: Request, name: string) {
  const m = request.headers.get("cookie")?.match(new RegExp(`${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

export async function GET(request?: Request) {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get("olivera_session")?.value;
  } catch {
    token = request
      ? getCookieFromRequest(request, "olivera_session")
      : undefined;
  }
  if (!token && request)
    token = getCookieFromRequest(request, "olivera_session");
  const session = await getSessionByToken(token);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  let user = null;
  if (session.staffId) {
    const staff = await prisma.staff.findUnique({
      where: { id: session.staffId },
    });
    if (staff)
      user = {
        id: staff.id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
      };
  }
  return NextResponse.json({
    user,
    role: session.role,
    csrfToken: session.csrfToken,
    expiresAt: session.expiresAt,
  });
}
