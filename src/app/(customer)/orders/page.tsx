"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type Ref = { id: string; token: string };

export default function OrdersPage() {
  const [refs, setRefs] = useState<Ref[]>([]);
  type OrderSummary = {
    id: string;
    status: string;
    paymentStatus: string;
    placedAt: string;
    accessToken: string;
  };
  const [orders, setOrders] = useState<OrderSummary[]>([]);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRefs(JSON.parse(localStorage.getItem("olivera_order_refs") ?? "[]"));
    } catch {
      setRefs([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const results = await Promise.all(
        refs.map(async (r) => {
          const res = await fetch(
            `/api/orders/${r.id}?token=${encodeURIComponent(r.token)}`,
          );
          if (!res.ok) return null;
          const d = await res.json();
          return d.order;
        }),
      );
      if (!cancelled) setOrders(results.filter(Boolean));
    }
    if (refs.length) load();
    return () => {
      cancelled = true;
    };
  }, [refs]);

  if (refs.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-text-primary text-2xl font-semibold">
          Order history
        </h1>
        <p className="text-text-secondary mt-2">
          No orders yet (demo stores references in this browser).
        </p>
        <Link href="/menu" className="mt-6 inline-block">
          <Button>Browse menu</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-text-primary text-2xl font-semibold">
        Order history
      </h1>
      <div className="mt-6 space-y-3">
        {orders.map((o) => (
          <div
            key={o.id}
            className="border-border bg-surface rounded-lg border p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-text-primary font-medium">{o.id}</p>
                <p className="text-text-secondary text-sm">
                  {new Date(o.placedAt).toLocaleString()} · {o.status} ·{" "}
                  {o.paymentStatus}
                </p>
              </div>
              <Link href={`/orders/${o.id}?token=${o.accessToken}`}>
                <Button variant="secondary" size="sm">
                  View
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
