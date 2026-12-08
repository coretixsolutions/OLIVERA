"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getCsrfToken } from "@/lib/csrf-client";

type Ingredient = { id: string; name: string; unit: string };
type TransferItem = {
  id: string;
  ingredient: { name: string; unit: string };
  quantity: number;
  unit: string;
};
type Transfer = {
  id: string;
  sourceLocation: string;
  destLocation: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  requestedBy?: string | null;
  requestedRole?: string | null;
  approvedBy?: string | null;
  notes?: string | null;
  items: TransferItem[];
};

const STATUS_OPTIONS = [
  "ALL",
  "PENDING",
  "APPROVED",
  "DISPATCHED",
  "RECEIVED",
  "CANCELLED",
];

function statusLabel(s: string) {
  return s.charAt(0) + s.slice(1).toLowerCase();
}

export default function AdminStockTransfersPage() {
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [form, setForm] = useState({
    sourceLocation: "Main Store",
    destLocation: "Kitchen",
    ingredientId: "",
    quantity: "",
    unit: "kg",
    notes: "",
  });

  const load = () => {
    Promise.all([
      fetch("/api/admin/stock-transfers", { credentials: "include" }).then(
        (r) => r.json(),
      ),
      fetch("/api/admin/ingredients", { credentials: "include" }).then((r) =>
        r.json(),
      ),
    ])
      .then(([t, i]) => {
        setTransfers(t.transfers ?? []);
        setIngredients(i.ingredients ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/stock-transfers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({
        sourceLocation: form.sourceLocation,
        destLocation: form.destLocation,
        notes: form.notes || null,
        items: [
          {
            ingredientId: form.ingredientId,
            quantity: Number(form.quantity),
            unit: form.unit,
          },
        ],
      }),
    });
    if (!res.ok) {
      alert((await res.json()).error ?? "Failed");
      return;
    }
    setForm({ ...form, quantity: "", notes: "" });
    load();
  };

  const action = async (id: string, act: string) => {
    const res = await fetch(`/api/admin/stock-transfers/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({ action: act }),
    });
    if (!res.ok) alert((await res.json()).error ?? "Failed");
    load();
  };

  const filtered = transfers.filter((t) => {
    if (filter !== "ALL" && t.status !== filter) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        t.id.toLowerCase().includes(q) ||
        t.sourceLocation.toLowerCase().includes(q) ||
        t.destLocation.toLowerCase().includes(q)
      );
    }
    return true;
  });

  if (loading) return <p className="text-text-secondary">Loading...</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Transfers"
        description="Move stock between locations and review transfer history (demo)."
      />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="grid gap-3 md:grid-cols-4">
            <input
              className="border-border bg-surface h-9 rounded-md border px-2 text-sm"
              placeholder="Source"
              value={form.sourceLocation}
              onChange={(e) =>
                setForm({ ...form, sourceLocation: e.target.value })
              }
              required
            />
            <input
              className="border-border bg-surface h-9 rounded-md border px-2 text-sm"
              placeholder="Destination"
              value={form.destLocation}
              onChange={(e) =>
                setForm({ ...form, destLocation: e.target.value })
              }
              required
            />
            <select
              className="border-border bg-surface h-9 rounded-md border px-2 text-sm"
              value={form.ingredientId}
              onChange={(e) =>
                setForm({ ...form, ingredientId: e.target.value })
              }
              required
            >
              <option value="">Ingredient</option>
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({i.unit})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              className="border-border bg-surface h-9 rounded-md border px-2 text-sm"
              placeholder="Qty"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              required
            />
            <Button type="submit" size="sm">
              Create transfer
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <input
          className="border-border bg-surface h-9 w-full max-w-xs rounded-md border px-2 text-sm"
          placeholder="Search by ref or location"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="border-border bg-surface h-9 rounded-md border px-2 text-sm"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s === "ALL" ? "All statuses" : statusLabel(s)}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No transfers"
          description="No transfers match the current filters."
        />
      ) : (
        filtered.map((t) => (
          <Card key={t.id}>
            <CardContent className="space-y-3 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-text-primary font-medium">
                    {t.sourceLocation} → {t.destLocation}
                  </p>
                  <p className="text-text-muted text-xs">
                    Ref: {t.id.slice(0, 8)} · {statusLabel(t.status)} · Created{" "}
                    {new Date(t.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {t.status === "PENDING" && (
                    <>
                      <Button size="sm" onClick={() => action(t.id, "APPROVE")}>
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => action(t.id, "CANCEL")}
                      >
                        Cancel
                      </Button>
                    </>
                  )}
                  {t.status === "APPROVED" && (
                    <Button size="sm" onClick={() => action(t.id, "DISPATCH")}>
                      Dispatch
                    </Button>
                  )}
                  {t.status === "DISPATCHED" && (
                    <Button size="sm" onClick={() => action(t.id, "RECEIVE")}>
                      Receive
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setExpanded((p) => (p === t.id ? null : t.id))
                    }
                  >
                    {expanded === t.id ? "Hide details" : "View details"}
                  </Button>
                </div>
              </div>

              <ul className="text-sm">
                {t.items.map((it) => (
                  <li key={it.id} className="text-text-secondary">
                    {it.ingredient.name} — {it.quantity} {it.unit}
                  </li>
                ))}
              </ul>

              {expanded === t.id && (
                <div className="border-border rounded-md border p-3 text-xs">
                  <p className="text-text-primary mb-2 font-medium">
                    Transfer details
                  </p>
                  <div className="grid gap-2 md:grid-cols-2">
                    <p>
                      <span className="text-text-muted">Reference:</span> {t.id}
                    </p>
                    <p>
                      <span className="text-text-muted">Status:</span>{" "}
                      {statusLabel(t.status)}
                    </p>
                    <p>
                      <span className="text-text-muted">Source:</span>{" "}
                      {t.sourceLocation}
                    </p>
                    <p>
                      <span className="text-text-muted">Destination:</span>{" "}
                      {t.destLocation}
                    </p>
                    <p>
                      <span className="text-text-muted">Requested by:</span>{" "}
                      {t.requestedRole ?? "—"}
                    </p>
                    <p>
                      <span className="text-text-muted">Approved by:</span>{" "}
                      {t.approvedBy ?? "—"}
                    </p>
                    <p>
                      <span className="text-text-muted">Created:</span>{" "}
                      {new Date(t.createdAt).toLocaleString()}
                    </p>
                    <p>
                      <span className="text-text-muted">Updated:</span>{" "}
                      {t.updatedAt
                        ? new Date(t.updatedAt).toLocaleString()
                        : "—"}
                    </p>
                  </div>
                  {t.notes && (
                    <p className="mt-2">
                      <span className="text-text-muted">Notes:</span> {t.notes}
                    </p>
                  )}
                  <div className="mt-3">
                    <p className="text-text-primary mb-1 font-medium">
                      Lifecycle
                    </p>
                    <ul className="text-text-secondary space-y-1">
                      <li>
                        • Created — {new Date(t.createdAt).toLocaleString()}
                      </li>
                      {t.approvedBy && <li>• Approved — by {t.approvedBy}</li>}
                      {["DISPATCHED", "RECEIVED"].includes(t.status) && (
                        <li>• Dispatched — stock deducted at source</li>
                      )}
                      {t.status === "RECEIVED" && (
                        <li>• Received — stock added at destination</li>
                      )}
                      {t.status === "CANCELLED" && (
                        <li>
                          • Cancelled —{" "}
                          {t.updatedAt
                            ? new Date(t.updatedAt).toLocaleString()
                            : ""}
                        </li>
                      )}
                    </ul>
                  </div>
                  <div className="mt-3">
                    <p className="text-text-primary mb-1 font-medium">
                      Ingredient movements
                    </p>
                    <ul className="space-y-1">
                      {t.items.map((it) => (
                        <li key={it.id}>
                          {it.ingredient.name}: {it.quantity} {it.unit} (
                          {t.sourceLocation} → {t.destLocation})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
