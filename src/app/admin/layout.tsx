import { cookies } from "next/headers";
import { getSessionByToken, SESSION_COOKIE_NAME } from "@/lib/auth";
import { AdminSidebar } from "@/components/layout/admin-sidebar";
import {
  parseOpsTheme,
  OPS_THEME_COOKIE,
  OPS_THEME_DEFAULT,
} from "@/lib/ops-theme";
import { OpsThemeRoot } from "@/components/theme/ops-theme";
import { AdminHeader } from "@/components/layout/admin-header";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const initialTheme =
    parseOpsTheme(cookieStore.get(OPS_THEME_COOKIE)?.value) ??
    OPS_THEME_DEFAULT;
  const session = await getSessionByToken(token);
  if (!session || session.role !== "ADMIN") {
    return (
      <OpsThemeRoot initialTheme={initialTheme}>
        <div className="bg-brand-background flex min-h-screen items-center justify-center p-6">
          <div className="max-w-md text-center">
            <h1 className="text-text-primary text-2xl font-semibold">
              Admin access required
            </h1>
            <p className="text-text-secondary mt-2 text-sm">
              Sign in as an administrator to access this area. This is a
              demonstration-only access mechanism, not production
              authentication.
            </p>
            <a
              href="/login"
              className="text-text-primary hover:text-text-secondary mt-4 inline-block text-sm underline"
            >
              Go to sign in
            </a>
          </div>
        </div>
      </OpsThemeRoot>
    );
  }
  return (
    <OpsThemeRoot initialTheme={initialTheme}>
      <div className="bg-brand-background flex min-h-screen">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminHeader role={session.role} />
          <nav className="border-border bg-surface flex gap-2 overflow-x-auto border-b px-4 py-2 md:hidden">
            {[
              "/admin",
              "/admin/menu",
              "/admin/categories",
              "/admin/orders",
              "/admin/tables",
              "/admin/inventory",
              "/admin/purchase-orders",
              "/admin/stock-transfers",
              "/admin/recipes",
              "/admin/analytics",
              "/admin/reports",
              "/admin/reservations",
              "/admin/promotions",
              "/admin/staff",
              "/admin/settings",
              "/admin/audit",
            ].map((href) => (
              <a
                key={href}
                href={href}
                className="text-text-secondary hover:text-text-primary rounded-md px-3 py-1 text-sm whitespace-nowrap"
              >
                {href.split("/").pop() || "dashboard"}
              </a>
            ))}
          </nav>
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </OpsThemeRoot>
  );
}
