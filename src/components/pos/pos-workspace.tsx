"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { OpsThemeToggle } from "@/components/theme/ops-theme";
import { OpsThemeRoot } from "@/components/theme/ops-theme";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { computeTotals, type CartItem, type CartSelection } from "@/lib/order";
import type { MenuItem } from "@/lib/menu";

type Table = {
  id: string;
  number: number;
  capacity: number;
  status: string;
  location?: string | null;
};

type Props = {
  categories: { id: string; name: string; slug: string }[];
  items: MenuItem[];
};

export function PosWorkspace({ categories, items }: Props) {
  useEffect(() => {
    document.title = "POS — OLIVÉRA";
  }, []);
  const [tables, setTables] = useState<Table[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [fulfillment, setFulfillment] = useState<
    "DINE_IN" | "PICKUP" | "TAKEAWAY" | "DELIVERY"
  >("DINE_IN");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState("all");
  const [modalItem, setModalItem] = useState<MenuItem | null>(null);
  const [modalQty, setModalQty] = useState(1);
  const [modalMods, setModalMods] = useState<string[]>([]);
  const [modalNotes, setModalNotes] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [promotionCode, setPromotionCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/tables", {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : { tables: [] }))
      .then((d) => setTables(d.tables ?? []))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      const catMatch = activeCat === "all" || i.category.slug === activeCat;
      const searchMatch =
        q === "" ||
        i.name.toLowerCase().includes(q) ||
        i.description.toLowerCase().includes(q);
      return i.isAvailable && catMatch && searchMatch;
    });
  }, [items, activeCat, query]);

  function openModal(item: MenuItem) {
    setModalItem(item);
    setModalQty(1);
    setModalMods([]);
    setModalNotes("");
    setModalError(null);
  }

  function addFromModal() {
    if (!modalItem) return;
    setModalError(null);
    for (const g of modalItem.modifierGroups) {
      const selectedInGroup = modalMods.filter((id) =>
        g.modifiers.some((m) => m.id === id),
      ).length;
      if (g.required && selectedInGroup < g.minSelect) {
        setModalError(`Please select an option for ${g.name}.`);
        return;
      }
      if (selectedInGroup > g.maxSelect) {
        setModalError(`Too many selections for ${g.name}.`);
        return;
      }
    }
    const selections: CartSelection[] = [];
    for (const g of modalItem.modifierGroups) {
      for (const modId of modalMods) {
        const mod = g.modifiers.find((m) => m.id === modId);
        if (mod) {
          selections.push({
            groupId: g.id,
            groupName: g.name,
            modifierId: mod.id,
            modifierName: mod.name,
            priceDelta: mod.priceDelta,
          });
        }
      }
    }
    const cartItem: CartItem = {
      cartItemId: Math.random().toString(36).slice(2),
      dishId: modalItem.id,
      slug: modalItem.slug,
      name: modalItem.name,
      unitPrice: modalItem.price,
      quantity: modalQty,
      imageUrl: modalItem.imageUrl,
      selections,
      notes: modalNotes.trim() || undefined,
    };
    setCart((prev) => [...prev, cartItem]);
    setModalItem(null);
    setModalError(null);
  }

  function updateQty(id: string, qty: number) {
    setCart((prev) =>
      prev.map((i) =>
        i.cartItemId === id ? { ...i, quantity: Math.max(1, qty) } : i,
      ),
    );
  }

  function remove(id: string) {
    setCart((prev) => prev.filter((i) => i.cartItemId !== id));
  }

  const totals = computeTotals(
    cart,
    fulfillment === "DELIVERY" ? "DELIVERY" : "PICKUP",
  );

  async function submitOrder() {
    if (cart.length === 0) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify({
          idempotencyKey: crypto.randomUUID(),
          source: "POS",
          fulfillmentMethod:
            fulfillment === "DINE_IN"
              ? "DINE_IN"
              : fulfillment === "TAKEAWAY"
                ? "PICKUP"
                : fulfillment,
          tableId:
            fulfillment === "DINE_IN" ? selectedTable || undefined : undefined,
          contactName: "POS Walk-in",
          contactPhone: "000-000-0000",
          notes: "Created via POS",
          promotionCode: promotionCode.trim() || undefined,
          items: cart.map((i) => ({
            dishId: i.dishId,
            quantity: i.quantity,
            modifierIds: i.selections.map((s) => s.modifierId),
            notes: i.notes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setMessage(`Order created: ${data.order.id}`);
      setCart([]);
      // refresh tables
      fetch("/api/tables", {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      })
        .then((r) => r.json())
        .then((d) => setTables(d.tables ?? []));
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <OpsThemeRoot>
      <div className="flex h-screen flex-col">
        <header className="border-border bg-surface flex h-14 items-center justify-between border-b px-6">
          <span className="text-lg font-semibold tracking-[0.12em]">
            OLIVÉRA POS
          </span>
          <OpsThemeToggle className="mr-2" />
          <span className="text-text-secondary text-xs">
            Session authenticated
          </span>
        </header>
        <div className="grid flex-1 grid-cols-1 lg:grid-cols-[1fr_360px]">
          <div className="border-border flex flex-col border-r">
            <div className="flex gap-2 p-4">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search menu..."
              />
              <select
                aria-label="Category filter"
                value={activeCat}
                onChange={(e) => setActiveCat(e.target.value)}
                className="border-border bg-surface h-10 rounded-md border px-2 text-sm"
              >
                <option value="all">All</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3 overflow-auto p-4 sm:grid-cols-3">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  onClick={() => openModal(item)}
                  className="border-border bg-surface hover:bg-surface-subtle rounded-lg border p-3 text-left"
                >
                  <p className="text-text-primary text-sm font-medium">
                    {item.name}
                  </p>
                  <p className="text-text-secondary text-xs">
                    ${item.price.toFixed(2)}
                  </p>
                </button>
              ))}
            </div>
          </div>
          <aside className="flex flex-col gap-4 p-4">
            <div>
              <label
                htmlFor="pos-fulfillment"
                className="text-text-primary text-sm font-medium"
              >
                Order type
              </label>
              <select
                id="pos-fulfillment"
                value={fulfillment}
                onChange={(e) =>
                  setFulfillment(
                    e.target.value as
                      "DINE_IN" | "PICKUP" | "TAKEAWAY" | "DELIVERY",
                  )
                }
                className="border-border bg-surface mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
              >
                <option value="DINE_IN">Dine-in</option>
                <option value="TAKEAWAY">Takeaway</option>
                <option value="PICKUP">Pickup</option>
                <option value="DELIVERY">Delivery</option>
              </select>
            </div>
            {fulfillment === "DINE_IN" ? (
              <div>
                <label
                  htmlFor="pos-table"
                  className="text-text-primary text-sm font-medium"
                >
                  Table
                </label>
                <select
                  id="pos-table"
                  value={selectedTable ?? ""}
                  onChange={(e) => setSelectedTable(e.target.value || null)}
                  className="border-border bg-surface mt-1 flex h-10 w-full rounded-md border px-3 text-sm"
                >
                  <option value="">Select table</option>
                  {tables.map((t) => (
                    <option
                      key={t.id}
                      value={t.id}
                      disabled={t.status !== "AVAILABLE"}
                    >
                      Table {t.number} ({t.capacity}) - {t.status}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="flex-1 space-y-2 overflow-auto">
              {cart.map((item) => (
                <div
                  key={item.cartItemId}
                  className="border-border bg-surface rounded-md border p-3 text-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-text-primary font-medium">
                      {item.name}
                    </span>
                    <button
                      onClick={() => remove(item.cartItemId)}
                      className="text-text-muted text-xs"
                    >
                      Remove
                    </button>
                  </div>
                  {item.selections.length > 0 ? (
                    <p className="text-text-muted text-xs">
                      {item.selections.map((s) => s.modifierName).join(", ")}
                    </p>
                  ) : null}
                  <div className="mt-1 flex items-center gap-2">
                    <Input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        updateQty(item.cartItemId, Number(e.target.value) || 1)
                      }
                      className="w-16"
                    />
                    <span className="text-text-secondary">
                      $
                      {(
                        (item.unitPrice +
                          item.selections.reduce(
                            (s, m) => s + m.priceDelta,
                            0,
                          )) *
                        item.quantity
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="border-border border-t pt-3 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${totals.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax</span>
                <span>${totals.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Fees</span>
                <span>${totals.fees.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>${totals.total.toFixed(2)}</span>
              </div>
            </div>
            <div>
              <label className="text-text-primary text-sm font-medium">
                Promo code
              </label>
              <Input
                value={promotionCode}
                onChange={(e) => setPromotionCode(e.target.value)}
                placeholder="Promo code"
              />
            </div>
            {message ? (
              <p className="text-text-secondary text-xs">{message}</p>
            ) : null}
            <Button
              onClick={submitOrder}
              disabled={submitting || cart.length === 0}
            >
              {submitting ? "Submitting..." : "Submit order"}
            </Button>
          </aside>
        </div>

        {modalItem ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="bg-surface w-full max-w-md rounded-lg p-6">
              <h3 className="text-text-primary text-lg font-semibold">
                {modalItem.name}
              </h3>
              {modalItem.modifierGroups.map((g) => (
                <div key={g.id} className="mt-3">
                  <p className="text-text-primary text-sm font-medium">
                    {g.name} {g.required ? "*" : ""}
                  </p>
                  {g.modifiers.map((m) => (
                    <label
                      key={m.id}
                      className="text-text-secondary flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={modalMods.includes(m.id)}
                        onChange={() =>
                          setModalMods((prev) =>
                            prev.includes(m.id)
                              ? prev.filter((x) => x !== m.id)
                              : [...prev, m.id],
                          )
                        }
                      />
                      {m.name}{" "}
                      {m.priceDelta !== 0
                        ? `(+${m.priceDelta.toFixed(2)})`
                        : ""}
                    </label>
                  ))}
                </div>
              ))}
              <div className="mt-3">
                <label
                  htmlFor="modal-qty"
                  className="text-text-primary text-sm font-medium"
                >
                  Quantity
                </label>
                <Input
                  id="modal-qty"
                  type="number"
                  min={1}
                  value={modalQty}
                  onChange={(e) => setModalQty(Number(e.target.value) || 1)}
                />
              </div>
              <div className="mt-3">
                <label
                  htmlFor="modal-notes"
                  className="text-text-primary text-sm font-medium"
                >
                  Notes
                </label>
                <Textarea
                  id="modal-notes"
                  value={modalNotes}
                  onChange={(e) => setModalNotes(e.target.value)}
                />
              </div>
              {modalError ? (
                <p className="text-error mt-2 text-xs">{modalError}</p>
              ) : null}
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setModalItem(null)}>
                  Cancel
                </Button>
                <Button onClick={addFromModal}>Add</Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </OpsThemeRoot>
  );
}
