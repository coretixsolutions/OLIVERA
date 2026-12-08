"use client";

import { LogOut, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { OpsThemeToggle } from "@/components/theme/ops-theme";
import { getCsrfToken } from "@/lib/csrf-client";

export function AdminHeader({ role }: { role?: string }) {
  const router = useRouter();
  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: { "x-csrf-token": getCsrfToken() },
    });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-border bg-surface flex h-16 items-center justify-between border-b px-6">
      <div className="relative w-full max-w-72">
        <Search className="text-text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input className="pl-9" placeholder="Search..." aria-label="Search" />
      </div>
      <div className="flex items-center gap-3">
        <OpsThemeToggle className="hidden sm:inline-flex" />
        <span className="text-text-secondary hidden text-xs tracking-wider uppercase sm:block">
          {role?.toLowerCase() ?? "staff"}
        </span>
        <button
          onClick={handleLogout}
          aria-label="Sign out"
          className="text-text-secondary hover:bg-surface-subtle inline-flex h-9 w-9 items-center justify-center rounded-md"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
