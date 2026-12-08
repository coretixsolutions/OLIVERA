import Link from "next/link";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/menu", label: "Menu" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/tables", label: "Tables" },
  { href: "/admin/reservations", label: "Reservations" },
  { href: "/admin/promotions", label: "Offers" },
  { href: "/admin/staff", label: "Staff" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/purchase-orders", label: "Purchase Orders" },
  { href: "/admin/stock-transfers", label: "Stock Transfers" },
  { href: "/admin/recipes", label: "Recipes" },
  { href: "/admin/portions", label: "Portions" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/audit", label: "Audit Logs" },
];

export function AdminSidebar({ current }: { current?: string }) {
  return (
    <aside className="border-border bg-surface hidden w-64 shrink-0 border-r md:block">
      <div className="border-border flex h-16 items-center border-b px-6">
        <span className="text-lg font-semibold tracking-[0.12em]">OLIVÉRA</span>
        <span className="text-text-muted ml-2 text-xs">Admin</span>
      </div>
      <nav className="flex flex-col gap-1 p-4" aria-label="Admin">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "text-text-secondary hover:bg-surface-subtle hover:text-text-primary rounded-md px-3 py-2 text-sm transition-colors",
              current === item.href && "bg-surface-subtle text-text-primary",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
