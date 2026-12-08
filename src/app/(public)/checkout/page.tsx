"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { computeTotals } from "@/lib/order";

function CheckoutInner() {
  const params = useSearchParams();
  const router = useRouter();
  const { items, clear } = useCart();
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">(
    params.get("fulfillment") === "DELIVERY" ? "DELIVERY" : "PICKUP",
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [requestedTime, setRequestedTime] = useState("");
  const [notes, setNotes] = useState("");
  const [promotionCode, setPromotionCode] = useState("");
  const [promoPreview, setPromoPreview] = useState<{
    discount: number;
    ok: boolean;
    reason?: string;
  } | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<
    "CASH" | "SIMULATED_ONLINE"
  >("CASH");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totals = computeTotals(items, fulfillment);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (items.length === 0) {
      setError("Your cart is empty.");
      return;
    }
    if (!name.trim() || !phone.trim()) {
      setError("Name and phone are required.");
      return;
    }
    if (fulfillment === "DELIVERY" && !address.trim()) {
      setError("Delivery address is required.");
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          fulfillmentMethod: fulfillment,
          contactName: name.trim(),
          contactPhone: phone.trim(),
          contactEmail: email.trim() || undefined,
          deliveryAddress:
            fulfillment === "DELIVERY" ? address.trim() : undefined,
          requestedTime: requestedTime || undefined,
          notes: notes.trim() || undefined,
          promotionCode: promotionCode.trim() || undefined,
          paymentMethod,
          items: items.map((i) => ({
            dishId: i.dishId,
            quantity: i.quantity,
            modifierIds: i.selections.map((s) => s.modifierId),
            notes: i.notes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Order failed");
        return;
      }
      // store reference for history
      try {
        const refs = JSON.parse(
          localStorage.getItem("olivera_order_refs") ?? "[]",
        );
        refs.push({ id: data.order.id, token: data.order.accessToken });
        localStorage.setItem("olivera_order_refs", JSON.stringify(refs));
      } catch {}
      if (paymentMethod === "SIMULATED_ONLINE") {
        // simulate payment success flow
        await fetch(`/api/orders/${data.order.id}/pay`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: data.order.accessToken,
            success: true,
          }),
        });
      }
      clear();
      router.push(`/orders/${data.order.id}?token=${data.order.accessToken}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <h1 className="text-text-primary text-2xl font-semibold">Checkout</h1>
        <p className="text-text-secondary mt-2">Your cart is empty.</p>
        <Link href="/menu" className="mt-6 inline-block">
          <Button>Browse menu</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-text-primary text-3xl font-semibold">Checkout</h1>
      <form
        onSubmit={handleSubmit}
        className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]"
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="checkout-name"
                className="text-text-primary text-sm font-medium"
              >
                Name *
              </label>
              <Input
                id="checkout-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label
                htmlFor="checkout-phone"
                className="text-text-primary text-sm font-medium"
              >
                Phone *
              </label>
              <Input
                id="checkout-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label
              htmlFor="checkout-email"
              className="text-text-primary text-sm font-medium"
            >
              Email
            </label>
            <Input
              id="checkout-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="text-text-primary text-sm font-medium">
              Order type
            </label>
            <select
              value={fulfillment}
              onChange={(e) =>
                setFulfillment(e.target.value as "PICKUP" | "DELIVERY")
              }
              className="border-border bg-surface text-text-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm"
            >
              <option value="PICKUP">Pickup</option>
              <option value="DELIVERY">Delivery (demo)</option>
            </select>
          </div>
          {fulfillment === "DELIVERY" ? (
            <div>
              <label
                htmlFor="checkout-address"
                className="text-text-primary text-sm font-medium"
              >
                Delivery address *
              </label>
              <Textarea
                id="checkout-address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </div>
          ) : null}
          <div>
            <label
              htmlFor="checkout-time"
              className="text-text-primary text-sm font-medium"
            >
              Requested time
            </label>
            <Input
              id="checkout-time"
              type="datetime-local"
              value={requestedTime}
              onChange={(e) => setRequestedTime(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="checkout-notes"
              className="text-text-primary text-sm font-medium"
            >
              Order notes
            </label>
            <Textarea
              id="checkout-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="checkout-promotion-code"
              className="text-text-primary text-sm font-medium"
            >
              Promotion code
            </label>
            <div className="flex gap-2">
              <Input
                id="checkout-promotion-code"
                placeholder="Enter promo code"
                value={promotionCode}
                onChange={(e) => {
                  setPromotionCode(e.target.value);
                  setPromoPreview(null);
                }}
              />
              <Button
                type="button"
                variant="secondary"
                disabled={applyingPromo || !promotionCode.trim()}
                onClick={async () => {
                  setApplyingPromo(true);
                  setError(null);
                  try {
                    const res = await fetch("/api/promotions/preview", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        code: promotionCode.trim(),
                        subtotal: totals.subtotal,
                        items: items.map((i) => ({
                          dishId: i.dishId,
                          lineTotal:
                            (i.unitPrice +
                              i.selections.reduce(
                                (s, m) => s + m.priceDelta,
                                0,
                              )) *
                            i.quantity,
                        })),
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok || !data.ok) {
                      setPromoPreview({
                        discount: 0,
                        ok: false,
                        reason: data.reason ?? "Invalid promotion",
                      });
                    } else {
                      setPromoPreview({
                        discount: data.discount,
                        ok: true,
                      });
                    }
                  } catch {
                    setPromoPreview({
                      discount: 0,
                      ok: false,
                      reason: "Network error",
                    });
                  } finally {
                    setApplyingPromo(false);
                  }
                }}
              >
                {applyingPromo ? "..." : "Apply"}
              </Button>
            </div>
            {promoPreview ? (
              promoPreview.ok ? (
                <p className="text-success mt-1 text-xs">
                  Discount of ${promoPreview.discount.toFixed(2)} applied.
                </p>
              ) : (
                <p className="text-error mt-1 text-xs">{promoPreview.reason}</p>
              )
            ) : null}
            <p className="text-text-muted mt-1 text-xs">
              Apply a valid promotion code to your order.
            </p>
          </div>
          <div>
            <label className="text-text-primary text-sm font-medium">
              Payment method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as "CASH" | "SIMULATED_ONLINE")
              }
              className="border-border bg-surface text-text-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm"
            >
              <option value="CASH">Pay at restaurant (cash on pickup)</option>
              <option value="SIMULATED_ONLINE">
                Simulated online payment (demo)
              </option>
            </select>
            <p className="text-text-muted mt-1 text-xs">
              Simulated online payment is a demonstration only and does not
              charge a real card.
            </p>
          </div>
          {error ? <p className="text-error text-sm">{error}</p> : null}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitting ? "Placing order..." : "Place order"}
          </Button>
        </div>

        <aside className="border-border bg-surface h-fit rounded-lg border p-6">
          <h2 className="text-text-primary text-lg font-semibold">
            Order summary
          </h2>
          <div className="mt-4 space-y-2 text-sm">
            {items.map((i) => (
              <div key={i.cartItemId} className="flex justify-between">
                <span className="text-text-secondary">
                  {i.name} x{i.quantity}
                </span>
                <span className="text-text-primary">
                  $
                  {(
                    (i.unitPrice +
                      i.selections.reduce((s, m) => s + m.priceDelta, 0)) *
                    i.quantity
                  ).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-border mt-4 space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-text-secondary">Subtotal</span>
              <span>${totals.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Tax (8%)</span>
              <span>${totals.tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Delivery fee</span>
              <span>${totals.fees.toFixed(2)}</span>
            </div>
            {promoPreview?.ok ? (
              <div className="text-success flex justify-between">
                <span>Discount</span>
                <span>-${promoPreview.discount.toFixed(2)}</span>
              </div>
            ) : null}
            <div className="border-border flex justify-between border-t pt-2 font-semibold">
              <span>Total</span>
              <span>
                $
                {promoPreview?.ok
                  ? Math.max(0, totals.total - promoPreview.discount).toFixed(2)
                  : totals.total.toFixed(2)}
              </span>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={<div className="container mx-auto px-4 py-12">Loading...</div>}
    >
      <CheckoutInner />
    </Suspense>
  );
}
