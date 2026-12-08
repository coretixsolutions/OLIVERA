"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ChefHat,
  KeyRound,
  Menu,
  ShieldCheck,
  ShoppingBag,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/cart/cart-provider";

const links = [
  { href: "/menu", label: "Menu" },
  { href: "/about", label: "About" },
  { href: "/offers", label: "Offers" },
  { href: "/reservations", label: "Reservations" },
  { href: "/contact", label: "Contact" },
];

const demoAccessEnabled =
  process.env.NEXT_PUBLIC_DEMO_ACCESS_ENABLED !== "false";

const demoCredentials = [
  { role: "Admin", email: "admin@olivera.demo" },
  { role: "Cashier", email: "cashier@olivera.demo" },
  { role: "Kitchen", email: "kitchen@olivera.demo" },
];
const demoPassword = "Demo123!";

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);
  const { count } = useCart();

  useEffect(() => {
    if (!demoOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDemoOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (demoRef.current && !demoRef.current.contains(e.target as Node)) {
        setDemoOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [demoOpen]);
  return (
    <header className="border-border bg-brand-background/95 sticky top-0 z-50 border-b backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="text-text-primary text-xl font-semibold tracking-[0.12em]"
        >
          OLIVÉRA
        </Link>
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-text-secondary hover:text-text-primary text-sm transition-colors"
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/cart"
            className="text-text-secondary hover:text-text-primary text-sm transition-colors"
          >
            Cart {count > 0 ? `(${count})` : ""}
          </Link>
          <Link href="/order">
            <Button size="sm">Order Now</Button>
          </Link>
          {demoAccessEnabled ? (
            <div className="relative" ref={demoRef}>
              <button
                type="button"
                aria-label="Demo access"
                aria-haspopup="menu"
                aria-expanded={demoOpen}
                onClick={() => setDemoOpen((v) => !v)}
                className="text-text-muted hover:text-text-primary focus-visible:ring-brand-primary inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Demo Access</span>
              </button>
              {demoOpen ? (
                <div
                  role="menu"
                  aria-label="Demo access options"
                  className="border-border bg-surface motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95 absolute right-0 z-50 mt-2 w-80 rounded-lg border p-3 shadow-lg motion-safe:duration-150"
                >
                  <p className="text-text-primary text-[11px] font-semibold tracking-[0.08em] uppercase">
                    Portfolio demonstration only
                  </p>
                  <p className="text-text-muted mt-1.5 text-xs leading-5">
                    These access shortcuts are provided exclusively for
                    exploring the OLIVÉRA portfolio demonstration. They are not
                    part of the navigation of a live client project. In
                    production environments, administrative and kitchen
                    interfaces are accessed through appropriately secured,
                    role-restricted access paths.
                  </p>
                  <div className="border-border mt-2 rounded-md border bg-brand-background/40 p-2">
                    <p className="text-text-muted text-[10px] font-semibold tracking-[0.08em] uppercase">
                      Demo credentials (all roles)
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs">
                      {demoCredentials.map((c) => (
                        <li
                          key={c.email}
                          className="text-text-secondary flex items-center justify-between gap-2"
                        >
                          <span className="font-medium">{c.role}</span>
                          <code className="text-text-primary font-mono text-[11px]">
                            {c.email}
                          </code>
                        </li>
                      ))}
                      <li className="text-text-secondary flex items-center justify-between gap-2 border-t border-border/60 pt-1">
                        <span className="font-medium">Password</span>
                        <code className="text-text-primary font-mono text-[11px]">
                          {demoPassword}
                        </code>
                      </li>
                    </ul>
                  </div>
                  <div className="border-border mt-3 flex flex-col gap-1 border-t pt-2">
                    <Link
                      role="menuitem"
                      href="/admin"
                      className="text-text-secondary hover:bg-brand-background hover:text-text-primary focus-visible:ring-brand-primary flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
                      onClick={() => setDemoOpen(false)}
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin Panel
                    </Link>
                    <Link
                      role="menuitem"
                      href="/kitchen"
                      className="text-text-secondary hover:bg-brand-background hover:text-text-primary focus-visible:ring-brand-primary flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
                      onClick={() => setDemoOpen(false)}
                    >
                      <ChefHat className="h-4 w-4" aria-hidden="true" />
                      Kitchen Panel
                    </Link>
                    <Link
                      role="menuitem"
                      href="/pos"
                      className="text-text-secondary hover:bg-brand-background hover:text-text-primary focus-visible:ring-brand-primary flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
                      onClick={() => setDemoOpen(false)}
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      Staff / Cashier (POS)
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </nav>
        <button
          className="text-text-primary inline-flex items-center justify-center rounded-md p-2 md:hidden"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {open ? (
        <nav
          className="border-border border-t px-4 py-4 md:hidden"
          aria-label="Mobile primary"
        >
          <div className="flex flex-col gap-3">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-text-secondary text-sm"
                onClick={() => setOpen(false)}
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/cart"
              onClick={() => setOpen(false)}
              className="text-text-secondary text-sm"
            >
              Cart {count > 0 ? `(${count})` : ""}
            </Link>
            <Link href="/order" onClick={() => setOpen(false)}>
              <Button className="w-full">Order Now</Button>
            </Link>
            {demoAccessEnabled ? (
              <div className="border-border border-t pt-3">
                <p className="text-text-muted text-[11px] font-semibold tracking-[0.08em] uppercase">
                  Demo access
                </p>
                <p className="text-text-muted mt-1 text-xs leading-5">
                  Portfolio demonstration only. Administrative and kitchen
                  interfaces require authenticated, role-restricted access.
                </p>
                <div className="border-border mt-2 rounded-md border bg-brand-background/40 p-2">
                  <p className="text-text-muted text-[10px] font-semibold tracking-[0.08em] uppercase">
                    Demo credentials (all roles)
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {demoCredentials.map((c) => (
                      <li
                        key={c.email}
                        className="text-text-secondary flex items-center justify-between gap-2"
                      >
                        <span className="font-medium">{c.role}</span>
                        <code className="text-text-primary font-mono text-[11px]">
                          {c.email}
                        </code>
                      </li>
                    ))}
                    <li className="text-text-secondary flex items-center justify-between gap-2 border-t border-border/60 pt-1">
                      <span className="font-medium">Password</span>
                      <code className="text-text-primary font-mono text-[11px]">
                        {demoPassword}
                      </code>
                    </li>
                  </ul>
                </div>
                <div className="mt-2 flex flex-col gap-2">
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    className="text-text-secondary flex items-center gap-2 text-sm"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Admin Panel
                  </Link>
                  <Link
                    href="/kitchen"
                    onClick={() => setOpen(false)}
                    className="text-text-secondary flex items-center gap-2 text-sm"
                  >
                    <ChefHat className="h-4 w-4" aria-hidden="true" />
                    Kitchen Panel
                  </Link>
                  <Link
                    href="/pos"
                    onClick={() => setOpen(false)}
                    className="text-text-secondary flex items-center gap-2 text-sm"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    Staff / Cashier (POS)
                  </Link>
                </div>
              </div>
            ) : null}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
