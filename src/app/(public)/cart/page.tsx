"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { computeTotals } from "@/lib/order";

export default function CartPage() {
  const { items, updateQuantity, removeItem, clear } = useCart();
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">(
    "PICKUP",
  );

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-text-primary text-2xl font-semibold">
          Your cart is empty
        </h1>
        <p className="text-text-secondary mt-2">
          Add dishes from the menu to begin.
        </p>
        <Link href="/menu" className="mt-6 inline-block">
          <Button>Browse menu</Button>
        </Link>
      </div>
    );
  }

  const totals = computeTotals(items, fulfillment);

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-text-primary text-3xl font-semibold">Cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.cartItemId}
              className="border-border bg-surface flex gap-4 rounded-lg border p-4"
            >
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md">
                <Image
                  src={item.imageUrl ?? "/images/main.jpg"}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="80px"
                />
              </div>
              <div className="flex-1">
                <p className="text-text-primary font-medium">{item.name}</p>
                <p className="text-text-secondary text-sm">
                  ${item.unitPrice.toFixed(2)} each
                </p>
                {item.selections.length > 0 ? (
                  <p className="text-text-muted text-xs">
                    {item.selections.map((s) => s.modifierName).join(", ")}
                  </p>
                ) : null}
                {item.notes ? (
                  <p className="text-text-muted text-xs">Note: {item.notes}</p>
                ) : null}
                <div className="mt-2 flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    value={item.quantity}
                    onChange={(e) =>
                      updateQuantity(
                        item.cartItemId,
                        Number(e.target.value) || 1,
                      )
                    }
                    className="w-16"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeItem(item.cartItemId)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              <p className="text-text-primary font-semibold">
                {(
                  (item.unitPrice +
                    item.selections.reduce((s, m) => s + m.priceDelta, 0)) *
                  item.quantity
                ).toFixed(2)}
              </p>
            </div>
          ))}
          <Button variant="ghost" size="sm" onClick={clear}>
            Clear cart
          </Button>
        </div>

        <aside className="border-border bg-surface h-fit rounded-lg border p-6">
          <h2 className="text-text-primary text-lg font-semibold">Summary</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Subtotal</span>
              <span className="text-text-primary">
                ${totals.subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Tax (8%)</span>
              <span className="text-text-primary">
                ${totals.tax.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Delivery fee</span>
              <span className="text-text-primary">
                ${totals.fees.toFixed(2)}
              </span>
            </div>
            <div className="border-border flex justify-between border-t pt-2 font-semibold">
              <span>Total</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            <label className="text-text-primary text-sm font-medium">
              Fulfillment
            </label>
            <select
              value={fulfillment}
              onChange={(e) =>
                setFulfillment(e.target.value as "PICKUP" | "DELIVERY")
              }
              className="border-border bg-surface text-text-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm"
            >
              <option value="PICKUP">Pickup</option>
              <option value="DELIVERY">Delivery</option>
            </select>
          </div>
          <Link
            href={`/checkout?fulfillment=${fulfillment}`}
            className="mt-6 block"
          >
            <Button className="w-full">Proceed to checkout</Button>
          </Link>
        </aside>
      </div>
    </div>
  );
}
