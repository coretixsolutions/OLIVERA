"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Ingredient = {
  id: string;
  name: string;
  sku: string;
  unit: string;
  quantityOnHand: number;
  reorderLevel: number;
  costPerUnit: number;
};
type Dashboard = {
  metrics: {
    totalIngredients: number;
    stockValue: number;
    lowStock: number;
    outOfStock: number;
    expiring: number;
    expired: number;
    pendingPOs: number;
  };
  movements: {
    id: string;
    createdAt: string;
    ingredient?: { name: string };
    type: string;
    quantity: number;
    newStock: number;
  }[];
  alerts: { type: string; message: string }[];
};

export default function AdminInventoryPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState<Ingredient | null>(null);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [op, setOp] = useState("RECEIVE");
  const [showForm, setShowForm] = useState(false);
  const [iform, setIform] = useState({
    name: "",
    sku: "",
    unit: "kg",
    quantityOnHand: "",
    reorderLevel: "",
    costPerUnit: "",
    storageLocation: "",
  });

  const submitIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/ingredients", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify({
        name: iform.name,
        sku: iform.sku,
        unit: iform.unit,
        quantityOnHand: Number(iform.quantityOnHand || 0),
        reorderLevel: Number(iform.reorderLevel || 0),
        costPerUnit: Number(iform.costPerUnit || 0),
        storageLocation: iform.storageLocation || null,
      }),
      credentials: "include",
    });
    if (!res.ok) {
      alert((await res.json()).error ?? "Failed");
      return;
    }
    setIform({
      name: "",
      sku: "",
      unit: "kg",
      quantityOnHand: "",
      reorderLevel: "",
      costPerUnit: "",
      storageLocation: "",
    });
    setShowForm(false);
    setLoading(true);
    load();
  };

  const load = () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status !== "ALL") params.set("status", status);
    Promise.all([
      fetch(`/api/admin/ingredients?${params.toString()}`, {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      }).then((r) => r.json()),
      fetch("/api/admin/inventory/dashboard", {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      }).then((r) => r.json()),
    ])
      .then(([ingData, dashData]) => {
        setIngredients(ingData.ingredients ?? []);
        setDashboard(dashData);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const submitStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch(`/api/admin/ingredients/${selected.id}/stock`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify({ type: op, quantity: Number(delta), reason }),
      credentials: "include",
    });
    if (!res.ok) {
      alert((await res.json()).error ?? "Failed");
      return;
    }
    setSelected(null);
    setDelta("");
    setReason("");
    setLoading(true);
    load();
  };

  if (loading) return <p className="text-text-secondary">Loading...</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Ingredients"
        description="Stock management (demo)."
        action={
          <Button size="sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "New Ingredient"}
          </Button>
        }
      />

      {showForm && (
        <Card>
          <CardContent className="pt-6">
            <form
              onSubmit={submitIngredient}
              className="grid gap-3 md:grid-cols-4"
            >
              <Input
                placeholder="Name"
                value={iform.name}
                onChange={(e) => setIform({ ...iform, name: e.target.value })}
                required
              />
              <Input
                placeholder="SKU"
                value={iform.sku}
                onChange={(e) => setIform({ ...iform, sku: e.target.value })}
                required
              />
              <Select
                value={iform.unit}
                onChange={(e) => setIform({ ...iform, unit: e.target.value })}
              >
                {["kg", "g", "litre", "ml", "piece", "packet", "bottle"].map(
                  (u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ),
                )}
              </Select>
              <Input
                type="number"
                step="0.01"
                placeholder="Qty on hand"
                value={iform.quantityOnHand}
                onChange={(e) =>
                  setIform({ ...iform, quantityOnHand: e.target.value })
                }
              />
              <Input
                type="number"
                step="0.01"
                placeholder="Reorder level"
                value={iform.reorderLevel}
                onChange={(e) =>
                  setIform({ ...iform, reorderLevel: e.target.value })
                }
              />
              <Input
                type="number"
                step="0.01"
                placeholder="Cost per unit"
                value={iform.costPerUnit}
                onChange={(e) =>
                  setIform({ ...iform, costPerUnit: e.target.value })
                }
              />
              <Input
                placeholder="Storage location"
                value={iform.storageLocation}
                onChange={(e) =>
                  setIform({ ...iform, storageLocation: e.target.value })
                }
              />
              <Button type="submit" size="sm">
                Create
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {dashboard && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-text-secondary text-sm font-medium">
                Total Ingredients
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">
                {dashboard.metrics.totalIngredients}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-text-secondary text-sm font-medium">
                Stock Value
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">
                ${dashboard.metrics.stockValue.toFixed(2)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-text-secondary text-sm font-medium">
                Low Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">
                {dashboard.metrics.lowStock}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-text-secondary text-sm font-medium">
                Out of Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">
                {dashboard.metrics.outOfStock}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardContent className="flex flex-wrap gap-3 pt-6">
          <Input
            placeholder="Search ingredients"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (setLoading(true), load())}
          />
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </Select>
          <Button
            size="sm"
            onClick={() => {
              setLoading(true);
              load();
            }}
          >
            Search
          </Button>
        </CardContent>
      </Card>

      {ingredients.length === 0 ? (
        <EmptyState title="No ingredients" />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b text-left">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">SKU</th>
                  <th className="py-2 pr-4">Unit</th>
                  <th className="py-2 pr-4">On Hand</th>
                  <th className="py-2 pr-4">Reorder</th>
                  <th className="py-2 pr-4">Cost</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map((i) => (
                  <tr key={i.id} className="border-border border-b">
                    <td className="py-2 pr-4">{i.name}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{i.sku}</td>
                    <td className="py-2 pr-4">{i.unit}</td>
                    <td className="py-2 pr-4">{i.quantityOnHand}</td>
                    <td className="py-2 pr-4">{i.reorderLevel}</td>
                    <td className="py-2 pr-4">${i.costPerUnit.toFixed(2)}</td>
                    <td className="py-2 pr-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelected(i)}
                      >
                        Stock
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {dashboard && dashboard.alerts?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1 text-sm">
              {dashboard.alerts.map((a, idx) => (
                <li key={idx}>
                  {a.type}: {a.message}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {dashboard && dashboard.movements?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Movements</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b text-left">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Ingredient</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Qty</th>
                  <th className="py-2 pr-4">New Stock</th>
                </tr>
              </thead>
              <tbody>
                {dashboard.movements.map((m) => (
                  <tr key={m.id} className="border-border border-b">
                    <td className="py-2 pr-4">
                      {new Date(m.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2 pr-4">{m.ingredient?.name}</td>
                    <td className="py-2 pr-4">{m.type}</td>
                    <td className="py-2 pr-4">{m.quantity}</td>
                    <td className="py-2 pr-4">{m.newStock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-surface w-full max-w-md rounded-lg p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-text-primary text-lg font-semibold">
                {selected.name}
              </h2>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelected(null)}
              >
                Close
              </Button>
            </div>
            <form onSubmit={submitStock} className="space-y-3">
              <Select value={op} onChange={(e) => setOp(e.target.value)}>
                <option value="RECEIVE">Receive</option>
                <option value="ADJUSTMENT">Adjustment</option>
                <option value="WASTE">Waste</option>
                <option value="DAMAGE">Damage</option>
                <option value="CORRECTION">Correction</option>
              </Select>
              <Input
                type="number"
                step="0.01"
                placeholder="Quantity (signed)"
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                required
              />
              <Input
                placeholder="Reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
              <Button type="submit" size="sm">
                Apply
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
