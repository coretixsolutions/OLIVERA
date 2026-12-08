"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { getCsrfToken } from "@/lib/csrf-client";

type POItem = {
  id: string;
  ingredient: { name: string; unit: string };
  quantity: number;
  unitCost: number;
  receivedQty: number;
};

type PO = {
  id: string;
  status: string;
  notes?: string | null;
  expectedDeliveryDate?: string | null;
  supplier: { name: string };
  items: POItem[];
  createdAt: string;
};

type AuditLog = {
  id: string;
  action: string;
  createdAt: string;
  actorRole?: string | null;
};

export default function AdminPurchaseOrdersPage() {
  const [orders, setOrders] = useState<PO[]>([]);
  const [loading, setLoading] = useState(true);
  const [receivingId, setReceivingId] = useState<string | null>(null);
  const [receipts, setReceipts] = useState<Record<string, unknown[]>>({});
  const [audits, setAudits] = useState<Record<string, AuditLog[]>>({});
  const [expandedPo, setExpandedPo] = useState<string | null>(null);
  const [receiveDraft, setReceiveDraft] = useState<
    Record<string, { receivedQty: string; damagedQty: string }>
  >({});

  const loadReceipts = (poId: string) => {
    fetch(`/api/admin/purchase-orders/${poId}/receive`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((d) =>
        setReceipts((prev) => ({ ...prev, [poId]: d.receipts ?? [] })),
      )
      .catch(() => {});
  };

  const loadAudits = (poId: string) => {
    fetch(`/api/admin/audit?entityType=PurchaseOrder&entityId=${poId}`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((d) => setAudits((prev) => ({ ...prev, [poId]: d.logs ?? [] })))
      .catch(() => {});
  };

  const load = () => {
    fetch("/api/admin/purchase-orders", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const ords = d.orders ?? [];
        setOrders(ords);
        setLoading(false);
        ords.forEach((o: PO) => {
          loadReceipts(o.id);
          loadAudits(o.id);
        });
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startReceive = (po: PO) => {
    setReceivingId(po.id);
    const draft: Record<string, { receivedQty: string; damagedQty: string }> =
      {};
    for (const it of po.items) {
      const remaining = Math.max(0, it.quantity - it.receivedQty);
      draft[it.id] = { receivedQty: String(remaining), damagedQty: "0" };
    }
    setReceiveDraft(draft);
    fetch(`/api/admin/purchase-orders/${po.id}/receive`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((d) =>
        setReceipts((prev) => ({ ...prev, [po.id]: d.receipts ?? [] })),
      )
      .catch(() => {});
  };

  const submitReceive = async (po: PO) => {
    const items = po.items.map((it) => ({
      itemId: it.id,
      receivedQty: Number(receiveDraft[it.id]?.receivedQty || 0),
      damagedQty: Number(receiveDraft[it.id]?.damagedQty || 0),
    }));
    const res = await fetch(`/api/admin/purchase-orders/${po.id}/receive`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      credentials: "include",
      body: JSON.stringify({ items }),
    });
    if (!res.ok) {
      alert((await res.json()).error ?? "Failed");
      return;
    }
    setReceivingId(null);
    load();
  };

  if (loading) return <p className="text-text-secondary">Loading...</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Orders"
        description="Manage and receive purchase orders (demo)."
      />
      {orders.length === 0 ? (
        <EmptyState title="No purchase orders" />
      ) : (
        orders.map((po) => (
          <Card key={po.id}>
            <CardContent className="space-y-3 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-text-primary font-medium">
                    {po.supplier.name}
                  </p>
                  <p className="text-text-muted text-xs">
                    Ref: {po.id.slice(0, 8)} · {po.status} · Created{" "}
                    {new Date(po.createdAt).toLocaleDateString()}
                    {po.expectedDeliveryDate
                      ? ` · Expected ${new Date(po.expectedDeliveryDate).toLocaleDateString()}`
                      : ""}
                  </p>
                </div>
                {po.status !== "RECEIVED" && (
                  <Button size="sm" onClick={() => startReceive(po)}>
                    Receive
                  </Button>
                )}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-secondary border-b text-left">
                    <th className="py-2 pr-4">Ingredient</th>
                    <th className="py-2 pr-4">Qty</th>
                    <th className="py-2 pr-4">Received</th>
                    <th className="py-2 pr-4">Outstanding</th>
                    <th className="py-2 pr-4">Unit Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {po.items.map((it) => (
                    <tr key={it.id} className="border-border border-b">
                      <td className="py-2 pr-4">{it.ingredient.name}</td>
                      <td className="py-2 pr-4">{it.quantity}</td>
                      <td className="py-2 pr-4">{it.receivedQty}</td>
                      <td className="py-2 pr-4">
                        {Math.max(0, it.quantity - it.receivedQty)}
                      </td>
                      <td className="py-2 pr-4">${it.unitCost.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-2">
                <button
                  type="button"
                  className="text-text-secondary hover:text-text-primary text-xs underline"
                  onClick={() =>
                    setExpandedPo((prev) => (prev === po.id ? null : po.id))
                  }
                >
                  {expandedPo === po.id ? "Hide" : "View"} receipt history (
                  {(receipts[po.id] as unknown[] | undefined)?.length ?? 0})
                </button>
                {expandedPo === po.id && (
                  <div className="border-border rounded-md border p-3 text-xs">
                    <p className="text-text-primary mb-2 font-medium">
                      Receipt history
                    </p>
                    {((receipts[po.id] as unknown[]) ?? []).length === 0 ? (
                      <p className="text-text-muted">No receipts yet.</p>
                    ) : (
                      <ul className="space-y-2">
                        {(receipts[po.id] ?? []).map((rc) => {
                          const r = rc as Record<string, unknown>;
                          const ritems = (r.items ?? []) as Record<
                            string,
                            unknown
                          >[];
                          return (
                            <li
                              key={String(r.id)}
                              className="border-border border-b pb-2"
                            >
                              <p className="text-text-primary font-medium">
                                Receipt {String(r.id).slice(0, 8)} ·{" "}
                                {new Date(String(r.createdAt)).toLocaleString()}
                              </p>
                              <p className="text-text-muted">
                                Received by: {String(r.receivedByRole ?? "—")}
                              </p>
                              <ul className="mt-1 space-y-1">
                                {ritems.map((ri) => (
                                  <li key={String(ri.id)}>
                                    {(ri.poItem as Record<string, unknown>)
                                      ?.ingredient
                                      ? String(
                                          (
                                            (
                                              ri.poItem as Record<
                                                string,
                                                unknown
                                              >
                                            ).ingredient as Record<
                                              string,
                                              unknown
                                            >
                                          ).name,
                                        )
                                      : "Item"}{" "}
                                    : received {String(ri.receivedQty)}, damaged{" "}
                                    {String(ri.damagedQty ?? 0)}, rejected{" "}
                                    {String(ri.rejectedQty ?? 0)}
                                  </li>
                                ))}
                              </ul>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    <div className="mt-3">
                      <p className="text-text-primary mb-1 font-medium">
                        Audit history
                      </p>
                      {(audits[po.id] ?? []).length === 0 ? (
                        <p className="text-text-muted">No audit entries.</p>
                      ) : (
                        <ul className="space-y-1">
                          {(audits[po.id] ?? []).map((a) => (
                            <li key={a.id}>
                              {a.action} · {a.actorRole ?? "—"} ·{" "}
                              {new Date(a.createdAt).toLocaleString()}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {receivingId === po.id && (
                <div className="border-border space-y-3 rounded-md border p-4">
                  <h3 className="text-text-primary text-sm font-semibold">
                    Receive items
                  </h3>
                  {po.items.map((it) => (
                    <div
                      key={it.id}
                      className="grid grid-cols-3 items-center gap-2 text-sm"
                    >
                      <span>{it.ingredient.name}</span>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Received"
                        value={receiveDraft[it.id]?.receivedQty ?? ""}
                        onChange={(e) =>
                          setReceiveDraft((prev) => ({
                            ...prev,
                            [it.id]: {
                              ...prev[it.id],
                              receivedQty: e.target.value,
                            },
                          }))
                        }
                        className="border-border bg-surface h-9 rounded-md border px-2"
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Damaged"
                        value={receiveDraft[it.id]?.damagedQty ?? ""}
                        onChange={(e) =>
                          setReceiveDraft((prev) => ({
                            ...prev,
                            [it.id]: {
                              ...prev[it.id],
                              damagedQty: e.target.value,
                            },
                          }))
                        }
                        className="border-border bg-surface h-9 rounded-md border px-2"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => submitReceive(po)}>
                      Submit receipt
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setReceivingId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                  {receipts[po.id] && (
                    <div className="text-text-muted text-xs">
                      Receipts: {(receipts[po.id] as unknown[]).length}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
