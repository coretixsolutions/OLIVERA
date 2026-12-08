"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCart } from "@/components/cart/cart-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { parseJsonArray } from "@/lib/utils";

type Category = { id: string; name: string; slug: string };
type Item = {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  allergens: string;
  dietaryTags: string;
  category: { name: string; slug: string };
  modifierGroups?: {
    id: string;
    name: string;
    required: boolean;
    modifiers: { id: string; isAvailable: boolean }[];
  }[];
};

export function MenuBrowser({
  categories,
  items,
}: {
  categories: Category[];
  items: Item[];
}) {
  const { addItem } = useCart();
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const categoryMatch =
        activeCategory === "all" || item.category.slug === activeCategory;
      const searchMatch =
        q === "" ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.name.toLowerCase().includes(q);
      return categoryMatch && searchMatch;
    });
  }, [items, activeCategory, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu..."
            aria-label="Search menu"
          />
        </div>
        <p className="text-text-secondary text-sm">
          {filtered.length} {filtered.length === 1 ? "item" : "items"}
        </p>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Menu categories"
      >
        <Button
          variant={activeCategory === "all" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setActiveCategory("all")}
        >
          All
        </Button>
        {categories.map((c) => (
          <Button
            key={c.id}
            variant={activeCategory === c.slug ? "primary" : "secondary"}
            size="sm"
            onClick={() => setActiveCategory(c.slug)}
          >
            {c.name}
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="text-text-secondary py-12 text-center">
          No menu items match your search.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const dietary = parseJsonArray(item.dietaryTags);
            return (
              <Card
                key={item.id}
                className="group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="bg-brand-background relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={item.imageUrl ?? "/images/main.jpg"}
                    alt={item.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  {item.isFeatured ? (
                    <Badge className="absolute top-3 left-3" variant="default">
                      Signature
                    </Badge>
                  ) : null}
                </div>
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{item.name}</CardTitle>
                    <span className="text-text-primary shrink-0 text-sm font-semibold">
                      ${item.price.toFixed(2)}
                    </span>
                  </div>
                  <CardDescription>{item.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {dietary.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                    {!item.isAvailable ? (
                      <Badge variant="error">Unavailable</Badge>
                    ) : null}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {item.modifierGroups &&
                    item.modifierGroups.some((g) => g.required) ? (
                      <Link href={`/menu/${item.slug}`}>
                        <Button size="sm" disabled={!item.isAvailable}>
                          Customize &amp; add
                        </Button>
                      </Link>
                    ) : (
                      <Button
                        size="sm"
                        disabled={!item.isAvailable}
                        onClick={() =>
                          addItem({
                            dishId: item.id,
                            slug: item.slug,
                            name: item.name,
                            unitPrice: item.price,
                            quantity: 1,
                            imageUrl: item.imageUrl,
                            selections: [],
                          })
                        }
                      >
                        Add to cart
                      </Button>
                    )}
                    <Link
                      href={`/menu/${item.slug}`}
                      className="text-text-primary text-sm font-medium underline-offset-4 hover:underline"
                    >
                      Details
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
