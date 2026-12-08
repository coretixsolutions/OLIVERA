"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Category = {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sortOrder: number;
  isActive: boolean;
  _count?: { dishes: number };
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    sortOrder: 0,
    isActive: true,
  });
  const [editing, setEditing] = useState<Category | null>(null);

  const load = () => {
    fetch("/api/admin/categories", {
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        setCategories(data.categories ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, sortOrder: Number(form.sortOrder) };
    if (editing) {
      await fetch(`/api/admin/categories/${editing.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
    } else {
      await fetch("/api/admin/categories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
    }
    setForm({
      name: "",
      slug: "",
      description: "",
      sortOrder: 0,
      isActive: true,
    });
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Delete category?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
      headers: { "x-csrf-token": getCsrfToken() },
      credentials: "include",
    });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error ?? "Failed");
      return;
    }
    load();
  };

  const startEdit = (c: Category) => {
    setEditing(c);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      sortOrder: c.sortOrder,
      isActive: c.isActive,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categories"
        description="Manage menu categories (demo)."
      />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="grid gap-3 md:grid-cols-5">
            <Input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              placeholder="Slug"
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
            <Input
              placeholder="Description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
            <Input
              type="number"
              placeholder="Sort"
              value={form.sortOrder}
              onChange={(e) =>
                setForm({ ...form, sortOrder: Number(e.target.value) })
              }
            />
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
                      name: "",
                      slug: "",
                      description: "",
                      sortOrder: 0,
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
      ) : categories.length === 0 ? (
        <EmptyState title="No categories" />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-text-secondary border-b text-left">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Slug</th>
                  <th className="py-2 pr-4">Dishes</th>
                  <th className="py-2 pr-4">Active</th>
                  <th className="py-2 pr-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id} className="border-border border-b">
                    <td className="py-2 pr-4">{c.name}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{c.slug}</td>
                    <td className="py-2 pr-4">{c._count?.dishes ?? 0}</td>
                    <td className="py-2 pr-4">{c.isActive ? "Yes" : "No"}</td>
                    <td className="flex gap-2 py-2 pr-4">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => startEdit(c)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => remove(c.id)}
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
