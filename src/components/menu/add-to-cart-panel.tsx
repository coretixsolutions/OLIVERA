"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useCart } from "@/components/cart/cart-provider";
import type { CartSelection } from "@/components/cart/cart-provider";

type Modifier = {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
};
type Group = {
  id: string;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  modifiers: Modifier[];
};

type Props = {
  dish: {
    id: string;
    slug: string;
    name: string;
    price: number;
    imageUrl: string | null;
    isAvailable: boolean;
  };
  groups: Group[];
};

export function AddToCartPanel({ dish, groups }: Props) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState(false);

  function toggleModifier(
    groupId: string,
    modifierId: string,
    maxSelect: number,
  ) {
    setSelected((prev) => {
      const current = prev[groupId] ?? [];
      if (current.includes(modifierId)) {
        return {
          ...prev,
          [groupId]: current.filter((id) => id !== modifierId),
        };
      }
      if (current.length >= maxSelect) {
        return prev;
      }
      return { ...prev, [groupId]: [...current, modifierId] };
    });
  }

  const unitTotal = useMemo(() => {
    let delta = 0;
    for (const g of groups) {
      for (const modId of selected[g.id] ?? []) {
        const mod = g.modifiers.find((m) => m.id === modId);
        if (mod) delta += mod.priceDelta;
      }
    }
    return dish.price + delta;
  }, [dish.price, groups, selected]);

  function handleAdd() {
    // validate required groups
    for (const g of groups) {
      const count = (selected[g.id] ?? []).length;
      if (g.required && count < g.minSelect) {
        setError(`Please select an option for ${g.name}.`);
        return;
      }
    }
    setError(null);

    const selections: CartSelection[] = [];
    for (const g of groups) {
      for (const modId of selected[g.id] ?? []) {
        const mod = g.modifiers.find((m) => m.id === modId);
        if (mod) {
          selections.push({
            groupId: g.id,
            groupName: g.name,
            modifierId: mod.id,
            modifierName: mod.name,
            priceDelta: mod.priceDelta,
          });
        }
      }
    }

    addItem({
      dishId: dish.id,
      slug: dish.slug,
      name: dish.name,
      unitPrice: dish.price,
      quantity,
      imageUrl: dish.imageUrl,
      selections,
      notes: notes.trim() || undefined,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  if (!dish.isAvailable) {
    return (
      <p className="text-text-muted text-sm">
        This dish is currently unavailable.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((g) => (
        <div key={g.id} className="space-y-2">
          <p className="text-text-primary text-sm font-medium">
            {g.name} {g.required ? <span className="text-error">*</span> : null}
          </p>
          <div className="space-y-1">
            {g.modifiers
              .filter((m) => m.isAvailable)
              .map((m) => {
                const checked = (selected[g.id] ?? []).includes(m.id);
                return (
                  <label
                    key={m.id}
                    className="text-text-secondary flex items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={checked}
                      onChange={() => toggleModifier(g.id, m.id, g.maxSelect)}
                    />
                    <span>
                      {m.name}{" "}
                      {m.priceDelta !== 0
                        ? `(+${m.priceDelta.toFixed(2)})`
                        : ""}
                    </span>
                  </label>
                );
              })}
          </div>
        </div>
      ))}

      <div className="space-y-2">
        <label className="text-text-primary text-sm font-medium" htmlFor="qty">
          Quantity
        </label>
        <input
          id="qty"
          type="number"
          min={1}
          value={quantity}
          onChange={(e) =>
            setQuantity(Math.max(1, Number(e.target.value) || 1))
          }
          className="border-border bg-surface text-text-primary focus-visible:ring-focus-ring flex h-10 w-20 rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:outline-none"
        />
      </div>

      <div className="space-y-2">
        <label
          className="text-text-primary text-sm font-medium"
          htmlFor="notes"
        >
          Special instructions
        </label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional"
        />
      </div>

      {error ? <p className="text-error text-xs">{error}</p> : null}
      {added ? (
        <p className="text-success text-xs" role="status">
          Added to cart.
        </p>
      ) : null}

      <div className="flex items-center justify-between text-sm">
        <span className="text-text-secondary">Unit total</span>
        <span className="text-text-primary font-semibold">
          ${unitTotal.toFixed(2)}
        </span>
      </div>

      <Button onClick={handleAdd} className="w-full">
        Add to cart
      </Button>
    </div>
  );
}
