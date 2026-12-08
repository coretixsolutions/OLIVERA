import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSessionByToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import {
  parseOpsTheme,
  OPS_THEME_COOKIE,
  OPS_THEME_DEFAULT,
} from "@/lib/ops-theme";
import { OpsThemeRoot } from "@/components/theme/ops-theme";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "KDS — OLIVÉRA",
};

export default async function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await getSessionByToken(token);
  if (!session || !["ADMIN", "STAFF", "KITCHEN"].includes(session.role)) {
    redirect("/login?next=/kitchen");
  }
  const initialTheme =
    parseOpsTheme(cookieStore.get(OPS_THEME_COOKIE)?.value) ??
    OPS_THEME_DEFAULT;
  return <OpsThemeRoot initialTheme={initialTheme}>{children}</OpsThemeRoot>;
}
