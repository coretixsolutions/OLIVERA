"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Table = {
  id: string;
  number: number;
  capacity: number;
  location?: string | null;
  status: string;
  orders?: { id: string }[];
};

export default function AdminTablesPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    number: "",
    capacity: "",
    location: "",
    status: "AVAILABLE",
  });
  const [editing, setEditing] = useState<Table | null>(null);

  const load = () => {
    fetch("/api/admin/tables", {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setTables(data.tables ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      number: Number(form.number),
      capacity: Number(form.capacity),
      location: form.location || null,
      status: form.status,
    };
    if (editing) {
      const res = await fetch(`/api/admin/tables/${editing.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      if (!res.ok) {
        alert((await res.json()).error ?? "Failed");
        return;
      }
    } else {
      const res = await fetch("/api/admin/tables", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      if (!res.ok) {
        alert((await res.json()).error ?? "Failed");
        return;
      }
    }
    setForm({ number: "", capacity: "", location: "", status: "AVAILABLE" });
    setEditing(null);
    load();
  };

  const startEdit = (t: Table) => {
    setEditing(t);
    setForm({
      number: String(t.number),
      capacity: String(t.capacity),
      location: t.location ?? "",
      status: t.status,
    });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete table?")) return;
    const res = await fetch(`/api/admin/tables/${id}`, {
      method: "DELETE",
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    });
    if (!res.ok) {
      alert((await res.json()).error ?? "Failed");
      return;
    }
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Tables" description="Manage dining tables (demo)." />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="grid gap-3 md:grid-cols-5">
            <Input
              type="number"
              placeholder="Number"
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
              required
            />
            <Input
              type="number"
              placeholder="Capacity"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              required
            />
            <Input
              placeholder="Location"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
            <Select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {["AVAILABLE", "OCCUPIED", "RESERVED", "CLEANING"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <div className="flex gap-2">
              <Button type="submit" size="sm">
                {editing ? "Update" : "Add"}
              </Button>
              {editing && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setEditing(null);
                    setForm({
                      number: "",
                      capacity: "",
                      location: "",
                      status: "AVAILABLE",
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
      ) : tables.length === 0 ? (
        <EmptyState title="No tables" />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b text-left">
                  <th className="py-2 pr-4">#</th>
                  <th className="py-2 pr-4">Capacity</th>
                  <th className="py-2 pr-4">Location</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Active Orders</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tables.map((t) => (
                  <tr key={t.id} className="border-border border-b">
                    <td className="py-2 pr-4">{t.number}</td>
                    <td className="py-2 pr-4">{t.capacity}</td>
                    <td className="py-2 pr-4">{t.location ?? "—"}</td>
                    <td className="py-2 pr-4">{t.status}</td>
                    <td className="py-2 pr-4">{t.orders?.length ?? 0}</td>
                    <td className="flex gap-2 py-2 pr-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEdit(t)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => remove(t.id)}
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
