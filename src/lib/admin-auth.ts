import { cookies } from "next/headers";
import { getSessionByToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";

export async function getAdminRole() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionByToken(token);
  return normalizeRole(session?.role);
}

export function isAdminRole(role: string) {
  return role === "ADMIN";
}
