"use client";
import { useOpsTheme } from "@/components/theme/ops-theme";
import { getCsrfToken } from "@/lib/csrf-client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  BellOff,
  CheckCircle2,
  ChefHat,
  Clock3,
  Filter,
  Flame,
  Moon,
  Search,
  Sun,
  Volume2,
  X,
} from "lucide-react";

type OrderItem = {
  id: string;
  quantity: number;
  itemNameSnapshot: string;
  customizations: string;
  notes?: string | null;
};
type Order = {
  id: string;
  status: string;
  source: string;
  fulfillmentMethod: string;
  table?: { number: number } | null;
  contactName: string;
  placedAt: string;
  items: OrderItem[];
};

type FilterStatus = "all" | "incoming" | "preparing" | "ready";

const SOUND_KEY = "olivera-kds-sound";

function safeParseMods(customizations: string) {
  try {
    const c = JSON.parse(customizations || "{}");
    return (c.modifiers ?? []) as { name: string }[];
  } catch {
    return [];
  }
}

function minutesSince(iso: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
}

function formatElapsed(iso: string, now: number) {
  const total = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function statusLabel(status: string) {
  if (status === "PENDING" || status === "CONFIRMED" || status === "ACCEPTED")
    return "New";
  if (status === "PREPARING") return "Preparing";
  if (status === "READY") return "Ready";
  if (status === "COMPLETED") return "Completed";
  return status;
}

function isIncoming(status: string) {
  return ["PENDING", "CONFIRMED", "ACCEPTED"].includes(status);
}

export function KdsBoard({ initialOrders = [] }: { initialOrders?: Order[] }) {
  useEffect(() => {
    document.title = "KDS — OLIVÉRA";
  }, []);

  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [loaded, setLoaded] = useState(initialOrders.length >= 0);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [recentCompleted, setRecentCompleted] = useState<
    { id: string; name: string; at: number }[]
  >([]);
  const [now, setNow] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(
    () =>
      typeof window !== "undefined" &&
      localStorage.getItem(SOUND_KEY) === "true",
  );
  const [newOrderNotice, setNewOrderNotice] = useState<string | null>(null);
  const knownIds = useRef<Set<string>>(new Set(initialOrders.map((o) => o.id)));
  const initialized = useRef(false);

  const { theme, toggleTheme } = useOpsTheme();
  const dark = theme === "night";

  useEffect(() => {
    localStorage.setItem(SOUND_KEY, String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const playNotice = useCallback(() => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 740;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
      setTimeout(() => {
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = "sine";
        osc2.frequency.value = 980;
        g2.gain.value = 0.04;
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.14);
        setTimeout(() => void ctx.close(), 300);
      }, 140);
    } catch {
      // ignore audio errors
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/kds/queue", {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      });
      if (!res.ok) {
        setError("Unable to refresh orders. Showing last known state.");
        setLoaded(true);
        return;
      }
      const d = await res.json();
      const next: Order[] = d.orders ?? [];
      // detect new incoming orders after first real load
      if (initialized.current) {
        const newOnes = next.filter(
          (o) => isIncoming(o.status) && !knownIds.current.has(o.id),
        );
        if (newOnes.length > 0) {
          setNewOrderNotice(
            `${newOnes.length} new order${newOnes.length > 1 ? "s" : ""} received`,
          );
          if (soundEnabled) playNotice();
          setTimeout(() => setNewOrderNotice(null), 4000);
        }
      }
      next.forEach((o) => knownIds.current.add(o.id));
      initialized.current = true;
      setOrders(next);
      setError("");
      setLoaded(true);
    } catch {
      setError("Connection issue. Retrying automatically.");
      setLoaded(true);
    }
  }, [playNotice, soundEnabled]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  async function transition(order: Order, status: string) {
    if (busy[order.id]) return;
    setBusy((b) => ({ ...b, [order.id]: true }));
    setError("");
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify({ status }),
        credentials: "include",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.error || "Status update failed. The order was not changed.");
        return;
      }
      if (status === "COMPLETED") {
        setRecentCompleted((prev) =>
          [
            {
              id: order.id,
              name: `${order.id.slice(-6).toUpperCase()} · ${order.contactName}`,
              at: Date.now(),
            },
            ...prev,
          ].slice(0, 6),
        );
      }
      await load();
    } catch {
      setError("Status update failed. Please try again.");
    } finally {
      setBusy((b) => ({ ...b, [order.id]: false }));
    }
  }

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "incoming" && isIncoming(o.status)) ||
        (filter === "preparing" && o.status === "PREPARING") ||
        (filter === "ready" && o.status === "READY");
      if (!matchesFilter) return false;
      if (!q) return true;
      const hay = [
        o.id,
        o.id.slice(-6),
        o.contactName,
        o.source,
        o.fulfillmentMethod,
        o.table?.number ? `table ${o.table.number}` : "",
        ...o.items.map((i) => i.itemNameSnapshot),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, query, filter]);

  const groups = {
    incoming: filteredOrders.filter((o) => isIncoming(o.status)),
    preparing: filteredOrders.filter((o) => o.status === "PREPARING"),
    ready: filteredOrders.filter((o) => o.status === "READY"),
  };

  const counts = {
    incoming: orders.filter((o) => isIncoming(o.status)).length,
    preparing: orders.filter((o) => o.status === "PREPARING").length,
    ready: orders.filter((o) => o.status === "READY").length,
    completed: recentCompleted.length,
  };

  const t = {
    page: dark ? "bg-[#141414] text-[#FAFAFA]" : "bg-[#F5F5F4] text-[#18181B]",
    header: dark
      ? "border-white/10 bg-[#18181B]/95"
      : "border-[#D4D4D8] bg-white/95",
    muted: dark ? "text-white/65" : "text-[#52525B]",
    card: dark
      ? "border-white/10 bg-white/[0.04] hover:bg-white/[0.07]"
      : "border-[#D4D4D8] bg-white hover:bg-[#FAFAFA]",
    cardOverdue: dark
      ? "border-amber-400/40 bg-amber-400/[0.06]"
      : "border-amber-400 bg-amber-50",
    panel: dark
      ? "border-white/10 bg-white/[0.03]"
      : "border-[#D4D4D8] bg-white/70",
    input: dark
      ? "border-white/15 bg-white/5 text-[#FAFAFA] placeholder:text-white/35 focus:border-white/35"
      : "border-[#D4D4D8] bg-white text-[#18181B] placeholder:text-[#71717A] focus:border-[#52525B]",
    chip: dark
      ? "border-white/10 bg-white/5 text-white/75 hover:bg-white/10"
      : "border-[#D4D4D8] bg-white text-[#52525B] hover:bg-[#F5F5F4]",
    chipActive: dark
      ? "border-white/30 bg-white/15 text-white"
      : "border-[#18181B] bg-[#18181B] text-white",
    btnPrimary: dark
      ? "bg-[#FAFAFA] text-[#18181B] hover:bg-white"
      : "bg-[#18181B] text-white hover:bg-[#27272A]",
    btnSecondary: dark
      ? "border-white/15 bg-transparent text-white hover:bg-white/10"
      : "border-[#D4D4D8] bg-white text-[#18181B] hover:bg-[#F5F5F4]",
    badgeNew: dark
      ? "bg-sky-400/15 text-sky-200 ring-1 ring-sky-400/30"
      : "bg-sky-100 text-sky-800 ring-1 ring-sky-200",
    badgePrep: dark
      ? "bg-amber-400/15 text-amber-200 ring-1 ring-amber-400/30"
      : "bg-amber-100 text-amber-800 ring-1 ring-amber-200",
    badgeReady: dark
      ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/30"
      : "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200",
    summary: dark
      ? "border-white/10 bg-white/[0.03]"
      : "border-[#D4D4D8] bg-white",
    divider: dark ? "border-white/10" : "border-[#D4D4D8]",
    overlay: dark
      ? "bg-amber-400/10 text-amber-100 border-amber-400/30"
      : "bg-amber-50 text-amber-900 border-amber-300",
  };

  function ageTone(iso: string) {
    const mins = minutesSince(iso, now);
    if (mins >= 20)
      return { label: "Overdue", tone: dark ? "text-red-300" : "text-red-700" };
    if (mins >= 10)
      return {
        label: "Priority",
        tone: dark ? "text-amber-300" : "text-amber-700",
      };
    return {
      label: "On track",
      tone: dark ? "text-emerald-300" : "text-emerald-700",
    };
  }

  function statusBadge(status: string) {
    if (isIncoming(status))
      return (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${t.badgeNew}`}
        >
          {statusLabel(status)}
        </span>
      );
    if (status === "PREPARING")
      return (
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${t.badgePrep}`}
        >
          {statusLabel(status)}
        </span>
      );
    return (
      <span
        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${t.badgeReady}`}
      >
        {statusLabel(status)}
      </span>
    );
  }

  function renderOrderCard(order: Order) {
    const mins = minutesSince(order.placedAt, now);
    const overdue = mins >= 20 && order.status !== "READY";
    const age = ageTone(order.placedAt);
    const isExpanded = !!expanded[order.id];
    const isBusy = !!busy[order.id];
    return (
      <article
        className={`rounded-xl border p-4 transition-colors duration-200 ${overdue ? t.cardOverdue : t.card}`}
        aria-label={`Order ${order.id.slice(-6).toUpperCase()}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-semibold tracking-wide">
                #{order.id.slice(-6).toUpperCase()}
              </span>
              {statusBadge(order.status)}
              {overdue ? (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium ${dark ? "text-red-300" : "text-red-700"}`}
                >
                  <Flame className="h-3 w-3" aria-hidden="true" /> Overdue
                </span>
              ) : null}
            </div>
            <p className={`mt-1 text-sm ${t.muted}`}>
              {order.fulfillmentMethod.replace("_", " ")}
              {order.table ? ` · Table ${order.table.number}` : ""}
              <span className="mx-1.5 opacity-50">•</span>
              {order.source.replace("_", " ")}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div
              className={`flex items-center justify-end gap-1 text-sm font-medium ${age.tone}`}
            >
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              <span
                aria-label={`Elapsed ${formatElapsed(order.placedAt, now)}`}
              >
                {formatElapsed(order.placedAt, now)}
              </span>
            </div>
            <p
              className={`mt-1 text-[11px] ${t.muted}`}
              suppressHydrationWarning
            >
              {new Date(order.placedAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        <div className={`mt-3 border-t pt-3 ${t.divider}`}>
          <ul className="space-y-2 text-sm">
            {(isExpanded ? order.items : order.items.slice(0, 3)).map((it) => {
              const mods = safeParseMods(it.customizations);
              return (
                <li key={it.id} className="leading-5">
                  <span
                    className={`mr-2 inline-flex min-w-6 justify-center rounded px-1.5 py-0.5 text-xs font-semibold ${dark ? "bg-white/10" : "bg-[#18181B]/6"}`}
                  >
                    {it.quantity}×
                  </span>
                  <span className="font-medium">{it.itemNameSnapshot}</span>
                  {mods.length > 0 ? (
                    <span className={`block pl-9 text-xs ${t.muted}`}>
                      {mods.map((m) => m.name).join(", ")}
                    </span>
                  ) : null}
                  {it.notes ? (
                    <span className={`block pl-9 text-xs ${t.muted}`}>
                      Note: {it.notes}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {order.items.length > 3 ? (
            <button
              type="button"
              onClick={() =>
                setExpanded((e) => ({ ...e, [order.id]: !e[order.id] }))
              }
              className={`mt-2 text-xs font-medium underline underline-offset-2 ${t.muted} hover:opacity-100`}
            >
              {isExpanded
                ? "Show less"
                : `Show ${order.items.length - 3} more item(s)`}
            </button>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className={`truncate text-xs ${t.muted}`}>{order.contactName}</p>
          <div className="flex shrink-0 flex-wrap gap-2">
            {isIncoming(order.status) && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => transition(order, "PREPARING")}
                className={`inline-flex min-h-10 items-center rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-50 ${t.btnPrimary}`}
              >
                {isBusy ? "Updating…" : "Start"}
              </button>
            )}
            {order.status === "PREPARING" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => transition(order, "READY")}
                className={`inline-flex min-h-10 items-center rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-50 ${t.btnPrimary}`}
              >
                {isBusy ? "Updating…" : "Mark ready"}
              </button>
            )}
            {order.status === "READY" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => transition(order, "COMPLETED")}
                className={`inline-flex min-h-10 items-center rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-50 ${t.btnPrimary}`}
              >
                {isBusy ? "Updating…" : "Complete"}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  function renderColumn({
    title,
    count,
    orders: colOrders,
    empty,
  }: {
    title: string;
    count: number;
    orders: Order[];
    empty: string;
  }) {
    return (
      <section
        className={`flex min-h-[16rem] flex-col rounded-xl border ${t.panel}`}
        aria-label={title}
      >
        <div
          className={`flex items-center justify-between border-b px-4 py-3 ${t.divider}`}
        >
          <h2 className="text-sm font-semibold tracking-wide uppercase">
            {title}
          </h2>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${dark ? "bg-white/10" : "bg-[#18181B]/6"}`}
          >
            {count}
          </span>
        </div>
        <div className="flex-1 space-y-3 p-3">
          {colOrders.map((o) => (
            <div
              key={o.id}
              className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200"
            >
              {renderOrderCard(o)}
            </div>
          ))}
          {!loaded && (
            <div
              className={`h-28 animate-pulse rounded-xl border ${dark ? "border-white/5 bg-white/5" : "border-[#D4D4D8] bg-[#F5F5F4]"}`}
            />
          )}
          {loaded && colOrders.length === 0 && (
            <div
              className={`flex min-h-28 items-center justify-center rounded-xl border border-dashed px-4 py-8 text-center text-sm ${t.divider} ${t.muted}`}
            >
              {empty}
            </div>
          )}
        </div>
      </section>
    );
  }

  const filters: { key: FilterStatus; label: string; count: number }[] = [
    { key: "all", label: "All active", count: orders.length },
    { key: "incoming", label: "Incoming", count: counts.incoming },
    { key: "preparing", label: "Preparing", count: counts.preparing },
    { key: "ready", label: "Ready", count: counts.ready },
  ];

  return (
    <div className={`min-h-screen transition-colors duration-200 ${t.page}`}>
      <a
        href="#kds-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-black"
      >
        Skip to orders
      </a>

      <header
        className={`sticky top-0 z-40 border-b backdrop-blur ${t.header}`}
      >
        <div className="mx-auto flex max-w-[1800px] flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${dark ? "bg-white/10" : "bg-[#18181B] text-white"}`}
            >
              <ChefHat className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold tracking-[0.12em]">
                  OLIVÉRA
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${dark ? "bg-white/10 text-white/70" : "bg-[#18181B]/5 text-[#52525B]"}`}
                >
                  KDS
                </span>
              </div>
              <p className={`text-xs ${t.muted}`}>
                Kitchen Display System · Live queue
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <div
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs ${t.panel}`}
              aria-live="polite"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className={t.muted}>Live</span>
              <span className={`hidden sm:inline ${t.muted}`}>·</span>
              <span suppressHydrationWarning className="tabular-nums">
                {new Date(now).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm transition-colors ${t.btnSecondary}`}
              aria-pressed={soundEnabled}
              aria-label={
                soundEnabled ? "Mute new order sound" : "Enable new order sound"
              }
              title={soundEnabled ? "Sound on" : "Sound off"}
            >
              {soundEnabled ? (
                <Bell className="h-4 w-4" aria-hidden="true" />
              ) : (
                <BellOff className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {soundEnabled ? "Sound on" : "Sound off"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm transition-colors ${t.btnSecondary}`}
              aria-label={dark ? "Switch to day mode" : "Switch to night mode"}
              aria-pressed={dark}
              title={dark ? "Switch to day mode" : "Switch to night mode"}
            >
              {dark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {dark ? "Day mode" : "Night mode"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main id="kds-main" className="mx-auto max-w-[1800px] px-4 py-4 sm:px-6">
        {newOrderNotice ? (
          <div
            className={`mb-4 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${t.overlay}`}
            role="status"
            aria-live="polite"
          >
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span className="font-medium">{newOrderNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNewOrderNotice(null)}
              aria-label="Dismiss notification"
              className="rounded p-1 hover:opacity-80"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {error ? (
          <div
            className={`mb-4 rounded-lg border px-4 py-3 text-sm ${dark ? "border-red-400/30 bg-red-400/10 text-red-200" : "border-red-200 bg-red-50 text-red-800"}`}
            role="alert"
          >
            {error}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: "New",
              value: counts.incoming,
              icon: Bell,
              note: "Awaiting kitchen action",
            },
            {
              label: "Preparing",
              value: counts.preparing,
              icon: Flame,
              note: "In progress",
            },
            {
              label: "Ready",
              value: counts.ready,
              icon: CheckCircle2,
              note: "Ready for handoff",
            },
            {
              label: "Completed",
              value: counts.completed,
              icon: CheckCircle2,
              note: "Completed this session",
            },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl border p-4 ${t.summary}`}>
              <div className="flex items-center justify-between">
                <p className={`text-sm font-medium ${t.muted}`}>{s.label}</p>
                <s.icon className={`h-4 w-4 ${t.muted}`} aria-hidden="true" />
              </div>
              <p className="mt-2 text-3xl font-semibold tabular-nums">
                {s.value}
              </p>
              <p className={`mt-1 text-xs ${t.muted}`}>{s.note}</p>
            </div>
          ))}
        </div>

        <div
          className={`mt-4 flex flex-col gap-3 rounded-xl border p-3 lg:flex-row lg:items-center lg:justify-between ${t.panel}`}
        >
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search
                className={`pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 ${t.muted}`}
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order, table, item, customer…"
                aria-label="Search orders"
                className={`w-full rounded-md border py-2.5 pr-3 pl-9 text-sm transition-colors outline-none ${t.input}`}
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto">
              <Filter
                className={`h-4 w-4 shrink-0 ${t.muted}`}
                aria-hidden="true"
              />
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${filter === f.key ? t.chipActive : t.chip}`}
                  aria-pressed={filter === f.key}
                >
                  {f.label}
                  <span
                    className={`text-xs ${filter === f.key ? "opacity-80" : "opacity-70"}`}
                  >
                    {f.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className={`text-xs ${t.muted}`}>
            {filteredOrders.length} shown · auto-refresh 4s
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
          {renderColumn({
            title: "Incoming",
            count: groups.incoming.length,
            orders: groups.incoming,
            empty:
              query || filter !== "all"
                ? "No incoming orders match the current filters."
                : "No incoming orders. New tickets will appear here.",
          })}
          {renderColumn({
            title: "Preparing",
            count: groups.preparing.length,
            orders: groups.preparing,
            empty:
              query || filter !== "all"
                ? "No preparing orders match the current filters."
                : "Nothing is being prepared right now.",
          })}
          {renderColumn({
            title: "Ready",
            count: groups.ready.length,
            orders: groups.ready,
            empty:
              query || filter !== "all"
                ? "No ready orders match the current filters."
                : "No orders ready for handoff.",
          })}
        </div>

        {recentCompleted.length > 0 ? (
          <section
            className={`mt-4 rounded-xl border ${t.panel}`}
            aria-label="Recently completed"
          >
            <div
              className={`flex items-center justify-between border-b px-4 py-3 ${t.divider}`}
            >
              <h2 className="text-sm font-semibold tracking-wide uppercase">
                Recently completed
              </h2>
              <span className={`text-xs ${t.muted}`}>This session</span>
            </div>
            <ul className="divide-y divide-white/5 px-4">
              {recentCompleted.map((r) => (
                <li
                  key={r.id + r.at}
                  className={`flex items-center justify-between gap-3 py-3 text-sm ${t.divider} border-b last:border-b-0`}
                >
                  <span className="min-w-0 truncate">{r.name}</span>
                  <span
                    className={`shrink-0 text-xs tabular-nums ${t.muted}`}
                    suppressHydrationWarning
                  >
                    {new Date(r.at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
    </div>
  );
}
