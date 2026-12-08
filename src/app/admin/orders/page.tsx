"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";

type Order = {
  id: string;
  source: string;
  fulfillmentMethod: string;
  status: string;
  paymentStatus: string;
  total: number;
  placedAt: string;
  contactName?: string;
  contactPhone?: string;
  deliveryAddress?: string;
  subtotal: number;
  tax: number;
  fees: number;
  items?: {
    id: string;
    quantity: number;
    itemNameSnapshot: string;
    lineTotal: number;
    notes?: string;
    customizations?: string | null;
  }[];
  statusHistory?: {
    id: string;
    status: string;
    changedAt: string;
    reason?: string;
  }[];
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [type, setType] = useState("ALL");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);

  const load = () => {
    const params = new URLSearchParams({
      status,
      source,
      type,
      q,
      limit: "50",
    });
    fetch(`/api/admin/orders?${params.toString()}`, {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setOrders(data.orders ?? []);
        setTotal(data.total ?? 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, source, type]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    load();
  };

  const transition = async (id: string, newStatus: string) => {
    await fetch(`/api/admin/orders/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify({ status: newStatus, reason: "Admin action" }),
      credentials: "include",
    });
    load();
    if (selected?.id === id) {
      const res = await fetch(`/api/admin/orders/${id}`, {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      });
      const data = await res.json();
      setSelected(data.order);
    }
  };

  const cancel = async (id: string) => {
    if (!confirm("Cancel this order?")) return;
    await fetch(`/api/admin/orders/${id}`, {
      method: "DELETE",
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    });
    load();
    setSelected(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Management"
        description="All customer and POS orders (demo)."
      />

      <Card>
        <CardContent className="flex flex-wrap gap-3 pt-6">
          <form onSubmit={handleSearch} className="flex gap-2">
            <Input
              placeholder="Search order id"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All statuses</option>
            {[
              "PENDING",
              "CONFIRMED",
              "ACCEPTED",
              "PREPARING",
              "READY",
              "COMPLETED",
              "CANCELLED",
            ].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="ALL">All sources</option>
            <option value="CUSTOMER_WEB">Customer Web</option>
            <option value="POS">POS</option>
            <option value="PHONE_DEMO">Phone Demo</option>
          </Select>
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="ALL">All types</option>
            <option value="PICKUP">Pickup</option>
            <option value="DELIVERY">Delivery</option>
            <option value="DINE_IN">Dine-in</option>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-text-secondary">Loading...</p>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders"
          description="No orders match the filters."
        />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-secondary border-b text-left">
                    <th className="py-2 pr-4">ID</th>
                    <th className="py-2 pr-4">Source</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Placed</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-border border-b">
                      <td className="py-2 pr-4 font-mono text-xs">
                        {o.id.slice(0, 8)}
                      </td>
                      <td className="py-2 pr-4">{o.source}</td>
                      <td className="py-2 pr-4">{o.fulfillmentMethod}</td>
                      <td className="py-2 pr-4">
                        <Badge variant="secondary">{o.status}</Badge>
                      </td>
                      <td className="py-2 pr-4">{o.paymentStatus}</td>
                      <td className="py-2 pr-4">${o.total.toFixed(2)}</td>
                      <td className="py-2 pr-4">
                        {new Date(o.placedAt).toLocaleString()}
                      </td>
                      <td className="py-2 pr-4">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelected(o)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-text-muted mt-4 text-xs">Total: {total}</p>
          </CardContent>
        </Card>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-surface max-h-[90vh] w-full max-w-2xl overflow-auto rounded-lg p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-text-primary text-lg font-semibold">
                Order {selected.id.slice(0, 8)}
              </h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>
            </div>
            <div className="space-y-3 text-sm">
              <p>
                <span className="text-text-secondary">Status:</span>{" "}
                {selected.status}
              </p>
              <p>
                <span className="text-text-secondary">Source:</span>{" "}
                {selected.source}
              </p>
              <p>
                <span className="text-text-secondary">Type:</span>{" "}
                {selected.fulfillmentMethod}
              </p>
              <p>
                <span className="text-text-secondary">Contact:</span>{" "}
                {selected.contactName} · {selected.contactPhone}
              </p>
              {selected.deliveryAddress && (
                <p>
                  <span className="text-text-secondary">Address:</span>{" "}
                  {selected.deliveryAddress}
                </p>
              )}
              <p>
                <span className="text-text-secondary">Totals:</span> subtotal $
                {selected.subtotal.toFixed(2)}, tax ${selected.tax.toFixed(2)},
                fees ${selected.fees.toFixed(2)}, total $
                {selected.total.toFixed(2)}
              </p>
              <div>
                <p className="text-text-secondary mb-1">Items:</p>
                <ul className="space-y-1">
                  {selected.items?.map((it) => {
                    let mods = "";
                    try {
                      const c = JSON.parse(it.customizations || "{}");
                      mods = (c.modifiers ?? [])
                        .map((m: { name: string }) => m.name)
                        .join(", ");
                    } catch {
                      mods = "";
                    }
                    return (
                      <li key={it.id}>
                        {it.quantity}× {it.itemNameSnapshot} — $
                        {it.lineTotal.toFixed(2)}
                        {mods ? (
                          <span className="text-text-muted"> ({mods})</span>
                        ) : null}
                        {it.notes && (
                          <span className="text-text-muted"> ({it.notes})</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <p className="text-text-secondary mb-1">Status History:</p>
                <ul className="space-y-1">
                  {selected.statusHistory?.map((h) => (
                    <li key={h.id}>
                      {h.status} — {new Date(h.changedAt).toLocaleString()}{" "}
                      {h.reason && `(${h.reason})`}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {[
                  "CONFIRMED",
                  "ACCEPTED",
                  "PREPARING",
                  "READY",
                  "COMPLETED",
                ].map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant="secondary"
                    onClick={() => transition(selected.id, s)}
                    disabled={
                      ![
                        "PENDING",
                        "CONFIRMED",
                        "ACCEPTED",
                        "PREPARING",
                        "READY",
                      ].includes(selected.status)
                    }
                  >
                    {s}
                  </Button>
                ))}
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => cancel(selected.id)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
