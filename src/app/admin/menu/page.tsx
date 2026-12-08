"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Textarea } from "@/components/ui/textarea";

type Dish = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl?: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  allergens: string;
  dietaryTags: string;
  calories?: number | null;
  prepTimeMinutes?: number | null;
  category?: { name: string };
};
type Category = {
  id: string;
  name: string;
  slug: string;
};

const emptyForm = {
  categoryId: "",
  name: "",
  slug: "",
  description: "",
  price: "",
  imageUrl: "",
  isAvailable: true,
  isFeatured: false,
  allergens: "",
  dietaryTags: "",
  calories: "",
  prepTimeMinutes: "",
};

export default function AdminMenuPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("ALL");
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);
  const [editing, setEditing] = useState<Dish | null>(null);

  const load = () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (catFilter !== "ALL") params.set("categoryId", catFilter);
    Promise.all([
      fetch(`/api/admin/dishes?${params.toString()}`, {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      }),
      fetch("/api/admin/categories", {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      }),
    ])
      .then(async ([dRes, cRes]) => {
        const dData = await dRes.json();
        const cData = await cRes.json();
        setDishes(dData.dishes ?? []);
        setCategories(cData.categories ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catFilter]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      categoryId: form.categoryId,
      name: form.name,
      slug: form.slug,
      description: form.description,
      price: Number(form.price),
      imageUrl: form.imageUrl || null,
      isAvailable: form.isAvailable,
      isFeatured: form.isFeatured,
      allergens: form.allergens
        ? form.allergens
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [],
      dietaryTags: form.dietaryTags
        ? form.dietaryTags
            .split(",")
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [],
      calories: form.calories ? Number(form.calories) : null,
      prepTimeMinutes: form.prepTimeMinutes
        ? Number(form.prepTimeMinutes)
        : null,
    };
    if (editing) {
      await fetch(`/api/admin/dishes/${editing.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
    } else {
      await fetch("/api/admin/dishes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
    }
    setForm(emptyForm);
    setEditing(null);
    load();
  };

  const startEdit = (d: Dish) => {
    setEditing(d);
    setForm({
      categoryId: d.categoryId,
      name: d.name,
      slug: d.slug,
      description: d.description,
      price: String(d.price),
      imageUrl: d.imageUrl ?? "",
      isAvailable: d.isAvailable,
      isFeatured: d.isFeatured,
      allergens: JSON.parse(d.allergens || "[]").join(", "),
      dietaryTags: JSON.parse(d.dietaryTags || "[]").join(", "),
      calories: d.calories != null ? String(d.calories) : "",
      prepTimeMinutes:
        d.prepTimeMinutes != null ? String(d.prepTimeMinutes) : "",
    });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete dish?")) return;
    const res = await fetch(`/api/admin/dishes/${id}`, {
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

  const toggleAvail = async (d: Dish) => {
    await fetch(`/api/admin/dishes/${d.id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify({ isAvailable: !d.isAvailable }),
      credentials: "include",
    });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Management"
        description="Manage dishes (demo)."
        action={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setForm(emptyForm);
            }}
          >
            New Dish
          </Button>
        }
      />
      <Card>
        <CardContent className="pt-6">
          <div className="mb-4 flex flex-wrap gap-3">
            <Input
              placeholder="Search dishes"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
            />
            <Select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
            >
              <option value="ALL">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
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
          </div>

          <form onSubmit={submit} className="grid gap-3 md:grid-cols-3">
            <Select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              required
            >
              <option value="">Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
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
            <Textarea
              placeholder="Description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              required
              className="md:col-span-3"
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Price"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <Input
              placeholder="Image URL"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            />
            <Input
              placeholder="Allergens (comma)"
              value={form.allergens}
              onChange={(e) => setForm({ ...form, allergens: e.target.value })}
            />
            <Input
              placeholder="Dietary tags (comma)"
              value={form.dietaryTags}
              onChange={(e) =>
                setForm({ ...form, dietaryTags: e.target.value })
              }
            />
            <Input
              type="number"
              placeholder="Calories"
              value={form.calories}
              onChange={(e) => setForm({ ...form, calories: e.target.value })}
            />
            <Input
              type="number"
              placeholder="Prep minutes"
              value={form.prepTimeMinutes}
              onChange={(e) =>
                setForm({ ...form, prepTimeMinutes: e.target.value })
              }
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isAvailable}
                onChange={(e) =>
                  setForm({ ...form, isAvailable: e.target.checked })
                }
              />{" "}
              Available
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm({ ...form, isFeatured: e.target.checked })
                }
              />{" "}
              Featured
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
                    setForm(emptyForm);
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
      ) : dishes.length === 0 ? (
        <EmptyState title="No dishes" />
      ) : (
        <Card>
          <CardContent className="pt-6">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-text-secondary border-b text-left">
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Price</th>
                    <th className="py-2 pr-4">Available</th>
                    <th className="py-2 pr-4">Featured</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {dishes.map((d) => (
                    <tr key={d.id} className="border-border border-b">
                      <td className="py-2 pr-4">{d.name}</td>
                      <td className="py-2 pr-4">{d.category?.name}</td>
                      <td className="py-2 pr-4">${d.price.toFixed(2)}</td>
                      <td className="py-2 pr-4">
                        <button
                          onClick={() => toggleAvail(d)}
                          className="text-xs underline"
                        >
                          {d.isAvailable ? "Yes" : "No"}
                        </button>
                      </td>
                      <td className="py-2 pr-4">
                        {d.isFeatured ? "Yes" : "No"}
                      </td>
                      <td className="flex gap-2 py-2 pr-4">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => startEdit(d)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => remove(d.id)}
                        >
                          Delete
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
