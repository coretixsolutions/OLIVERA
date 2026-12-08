"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Order = {
  id: string;
  status: string;
  paymentStatus: string;
  fulfillmentMethod: string;
  contactName: string;
  contactPhone: string;
  subtotal: number;
  tax: number;
  fees: number;
  discount: number;
  promotionCode?: string | null;
  total: number;
  notes?: string | null;
  requestedTime?: string | null;
  placedAt: string;
  accessToken: string;
  items: {
    id: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    itemNameSnapshot: string;
    customizations: string;
    notes?: string | null;
  }[];
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const sp = useSearchParams();
  const token = sp.get("token") ?? "";
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetch(`/api/orders/${params.id}?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Failed");
        setOrder(d.order);
      })
      .catch((e) => setError(e.message));
  }, [params.id, token]);

  async function cancel() {
    if (!token) return;
    setCancelling(true);
    try {
      const res = await fetch(
        `/api/orders/${params.id}?token=${encodeURIComponent(token)}`,
        { method: "DELETE" },
      );
      const d = await res.json();
      if (!res.ok) throw new Error(d.error ?? "Failed");
      // refresh
      const r = await fetch(
        `/api/orders/${params.id}?token=${encodeURIComponent(token)}`,
      );
      const dd = await r.json();
      setOrder(dd.order);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setCancelling(false);
    }
  }

  if (!token) {
    return (
      <div className="container mx-auto px-4 py-12">
        <p className="text-error">Missing access token.</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="container mx-auto px-4 py-12">
        <p className="text-error">{error}</p>
        <Link href="/menu" className="mt-4 inline-block">
          <Button>Browse menu</Button>
        </Link>
      </div>
    );
  }
  if (!order) {
    return <div className="container mx-auto px-4 py-12">Loading order...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-text-primary text-3xl font-semibold">
        Order confirmation
      </h1>
      <p className="text-text-secondary mt-2">
        Reference:{" "}
        <span className="text-text-primary font-mono">{order.id}</span>
      </p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="border-border bg-surface rounded-lg border p-4">
            <p className="text-text-secondary text-sm">Status</p>
            <p className="text-text-primary text-lg font-semibold">
              {order.status}
            </p>
            <p className="text-text-secondary mt-1 text-sm">
              Payment: {order.paymentStatus}
            </p>
            <p className="text-text-secondary text-sm">
              Fulfillment: {order.fulfillmentMethod}
            </p>
            <p className="text-text-secondary mt-2 text-xs">
              Estimated preparation time: 20–30 minutes (demo estimate)
            </p>
          </div>
          <div className="border-border bg-surface rounded-lg border p-4">
            <h2 className="text-text-primary font-semibold">Items</h2>
            <ul className="mt-3 space-y-2">
              {order.items.map((it) => {
                const c = JSON.parse(it.customizations || "{}");
                const mods = (c.modifiers ?? [])
                  .map((m: { name: string }) => m.name)
                  .join(", ");
                return (
                  <li key={it.id} className="text-sm">
                    <div className="flex justify-between">
                      <span className="text-text-primary">
                        {it.itemNameSnapshot} x{it.quantity}
                      </span>
                      <span className="text-text-primary">
                        ${it.lineTotal.toFixed(2)}
                      </span>
                    </div>
                    {mods ? (
                      <p className="text-text-muted text-xs">{mods}</p>
                    ) : null}
                    {it.notes ? (
                      <p className="text-text-muted text-xs">
                        Note: {it.notes}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
          {order.status === "PENDING" || order.status === "CONFIRMED" ? (
            <Button variant="secondary" onClick={cancel} disabled={cancelling}>
              {cancelling ? "Cancelling..." : "Cancel order"}
            </Button>
          ) : null}
        </div>
        <aside className="border-border bg-surface h-fit rounded-lg border p-6">
          <h2 className="text-text-primary font-semibold">Summary</h2>
          <div className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Subtotal</span>
              <span>${order.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Tax</span>
              <span>${order.tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Fees</span>
              <span>${order.fees.toFixed(2)}</span>
            </div>
            {order.discount ? (
              <div className="flex justify-between text-green-700">
                <span>
                  Discount
                  {order.promotionCode ? ` (${order.promotionCode})` : ""}
                </span>
                <span>-${order.discount.toFixed(2)}</span>
              </div>
            ) : null}
            <div className="border-border flex justify-between border-t pt-2 font-semibold">
              <span>Total</span>
              <span>${order.total.toFixed(2)}</span>
            </div>
          </div>
          <p className="text-text-muted mt-4 text-xs">
            Contact: {order.contactName} · {order.contactPhone}
          </p>
        </aside>
      </div>
      <div className="mt-6">
        <Link href="/orders" className="text-text-primary text-sm underline">
          View order history
        </Link>
      </div>
    </div>
  );
}
