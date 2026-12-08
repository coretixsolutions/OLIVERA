"use client";
import { getCsrfToken } from "@/lib/csrf-client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Dish = { id: string; name: string; slug: string };
type Ingredient = { id: string; name: string; unit: string };
type RecipeIng = {
  ingredientId: string;
  quantity: string;
  unit: string;
  optional: boolean;
};

export default function AdminRecipesPage() {
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [dishId, setDishId] = useState("");
  const [name, setName] = useState("");
  const [servings, setServings] = useState("1");
  const [ings, setIngs] = useState<RecipeIng[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    Promise.all([
      fetch("/api/admin/dishes?limit=100", {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      }).then((r) => r.json()),
      fetch("/api/admin/ingredients", {
        headers: { "x-csrf-token": getCsrfToken() },
        credentials: "include",
      }).then((r) => r.json()),
    ])
      .then(([dData, iData]) => {
        setDishes(dData.dishes ?? []);
        setIngredients(iData.ingredients ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const addIng = () => {
    setIngs([
      ...ings,
      { ingredientId: "", quantity: "", unit: "kg", optional: false },
    ]);
  };

  const updateIng = (
    idx: number,
    field: keyof RecipeIng,
    value: string | boolean,
  ) => {
    const next = [...ings];
    next[idx] = { ...next[idx], [field]: value };
    setIngs(next);
  };

  const removeIng = (idx: number) => {
    setIngs(ings.filter((_, i) => i !== idx));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishId) return;
    const payload = {
      dishId,
      name: name || "Recipe",
      servings: Number(servings || 1),
      ingredients: ings
        .filter((i) => i.ingredientId)
        .map((i) => ({
          ingredientId: i.ingredientId,
          quantity: Number(i.quantity || 0),
          unit: i.unit,
          optional: i.optional,
        })),
    };
    // try create, if exists update
    let res = await fetch("/api/admin/recipes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-csrf-token": getCsrfToken(),
      },
      body: JSON.stringify(payload),
      credentials: "include",
    });
    if (res.status === 409) {
      res = await fetch(`/api/admin/recipes/${dishId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-csrf-token": getCsrfToken(),
        },
        body: JSON.stringify(payload),
        credentials: "include",
      });
    }
    if (!res.ok) {
      alert((await res.json()).error ?? "Failed");
      return;
    }
    alert("Recipe saved");
  };

  if (loading) return <p className="text-text-secondary">Loading...</p>;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recipes"
        description="Map dishes to ingredients (demo)."
      />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-3 md:grid-cols-3">
              <Select
                value={dishId}
                onChange={(e) => setDishId(e.target.value)}
              >
                <option value="">Select dish</option>
                {dishes.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
              <Input
                placeholder="Recipe name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                type="number"
                placeholder="Servings"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              {ings.map((ing, idx) => (
                <div key={idx} className="grid gap-2 md:grid-cols-5">
                  <Select
                    value={ing.ingredientId}
                    onChange={(e) =>
                      updateIng(idx, "ingredientId", e.target.value)
                    }
                  >
                    <option value="">Ingredient</option>
                    {ingredients.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit})
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="Qty"
                    value={ing.quantity}
                    onChange={(e) => updateIng(idx, "quantity", e.target.value)}
                  />
                  <Input
                    placeholder="Unit"
                    value={ing.unit}
                    onChange={(e) => updateIng(idx, "unit", e.target.value)}
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={ing.optional}
                      onChange={(e) =>
                        updateIng(idx, "optional", e.target.checked)
                      }
                    />{" "}
                    Optional
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => removeIng(idx)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={addIng}
              >
                Add Ingredient
              </Button>
            </div>
            <Button type="submit" size="sm">
              Save Recipe
            </Button>
          </form>
        </CardContent>
      </Card>
      {dishes.length === 0 && <EmptyState title="No dishes" />}
    </div>
  );
}
