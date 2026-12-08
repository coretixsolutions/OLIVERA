"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/textarea";

type Promo = {
  id: string;
  title: string;
  description?: string | null;
  code?: string | null;
  type: string;
  value: number;
  minOrderValue?: number;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

export default function AdminPromotionsPage() {
  const [promos, setPromos] = useState<Promo[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    description: "",
    code: "",
    type: "PERCENT",
    value: "",
    minOrderValue: "0",
    usageLimit: "",
    perCustomerLimit: "",
    startsAt: "",
    endsAt: "",
    isActive: true,
  });
  const [editing, setEditing] = useState<Promo | null>(null);

  function getCsrfToken() {
    const match = document.cookie.match(/(?:^|; *)olivera_csrf=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  }

  const csrfHeaders = () => ({
    "x-csrf-token": getCsrfToken(),
  });

  const load = () => {
    fetch("/api/admin/promotions", {
      headers: csrfHeaders(),
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setPromos(data.promotions ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      description: form.description || null,
      code: form.code || null,
      type: form.type,
      value: Number(form.value),
      minOrderValue: Number(form.minOrderValue || 0),
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perCustomerLimit: form.perCustomerLimit
        ? Number(form.perCustomerLimit)
        : null,
      startsAt: form.startsAt,
      endsAt: form.endsAt,
      isActive: form.isActive,
    };
    if (editing) {
      const res = await fetch(`/api/admin/promotions/${editing.id}`, {
        method: "PATCH",
        headers: { ...csrfHeaders(), "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        alert((await res.json()).error ?? "Failed");
        return;
      }
    } else {
      const res = await fetch("/api/admin/promotions", {
        method: "POST",
        headers: { ...csrfHeaders(), "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        alert((await res.json()).error ?? "Failed");
        return;
      }
    }
    setForm({
      title: "",
      description: "",
      code: "",
      type: "PERCENT",
      value: "",
      minOrderValue: "0",
      usageLimit: "",
      perCustomerLimit: "",
      startsAt: "",
      endsAt: "",
      isActive: true,
    });
    setEditing(null);
    load();
  };

  const startEdit = (p: Promo) => {
    setEditing(p);
    setForm({
      title: p.title,
      description: p.description ?? "",
      code: p.code ?? "",
      type: p.type,
      value: String(p.value),
      minOrderValue: String(p.minOrderValue ?? 0),
      usageLimit: p.usageLimit ? String(p.usageLimit) : "",
      perCustomerLimit: p.perCustomerLimit ? String(p.perCustomerLimit) : "",
      startsAt: new Date(p.startsAt).toISOString().slice(0, 16),
      endsAt: new Date(p.endsAt).toISOString().slice(0, 16),
      isActive: p.isActive,
    });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete promotion?")) return;
    await fetch(`/api/admin/promotions/${id}`, {
      method: "DELETE",
      headers: csrfHeaders(),
      credentials: "include",
    });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promotions & Offers"
        description="Manage demo promotions (demo)."
      />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="grid gap-3 md:grid-cols-3">
            <Input
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <Select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
            >
              <option value="PERCENT">Percentage</option>
              <option value="AMOUNT">Fixed Amount</option>
            </Select>
            <Input
              type="number"
              step="0.01"
              placeholder="Value"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              required
            />
            <Input
              placeholder="Code (optional)"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Min order value"
              value={form.minOrderValue}
              onChange={(e) =>
                setForm({ ...form, minOrderValue: e.target.value })
              }
            />
            <Input
              type="number"
              placeholder="Usage limit"
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Per-customer limit"
              value={form.perCustomerLimit}
              onChange={(e) =>
                setForm({ ...form, perCustomerLimit: e.target.value })
              }
            />
            <Input
              type="datetime-local"
              placeholder="Starts"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              required
            />
            <Input
              type="datetime-local"
              placeholder="Ends"
              value={form.endsAt}
              onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              required
            />
            <Textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
              />{" "}
              Active
            </label>
            <div className="flex gap-2">
              <Button type="submit" size="sm">
                {editing ? "Update" : "Create"}
              </Button>
              {editing && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(null);
                    setForm({
                      title: "",
                      description: "",
                      code: "",
                      type: "PERCENT",
                      value: "",
                      minOrderValue: "0",
                      usageLimit: "",
                      perCustomerLimit: "",
                      startsAt: "",
                      endsAt: "",
                      isActive: true,
                    });
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <p className="text-text-secondary">Loading...</p>
      ) : promos.length === 0 ? (
        <EmptyState title="No promotions" />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b text-left">
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Value</th>
                  <th className="py-2 pr-4">Active</th>
                  <th className="py-2 pr-4">Dates</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {promos.map((p) => (
                  <tr key={p.id} className="border-border border-b">
                    <td className="py-2 pr-4">{p.title}</td>
                    <td className="py-2 pr-4">{p.type}</td>
                    <td className="py-2 pr-4">
                      {p.type === "PERCENT" ? `${p.value}%` : `$${p.value}`}
                    </td>
                    <td className="py-2 pr-4">{p.isActive ? "Yes" : "No"}</td>
                    <td className="py-2 pr-4">
                      {new Date(p.startsAt).toLocaleDateString()} →{" "}
                      {new Date(p.endsAt).toLocaleDateString()}
                    </td>
                    <td className="flex gap-2 py-2 pr-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEdit(p)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => remove(p.id)}
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
