export const TAX_RATE = 0.08;
export const DELIVERY_FEE = 3.0;

export type CartSelection = {
  groupId: string;
  groupName: string;
  modifierId: string;
  modifierName: string;
  priceDelta: number;
};

export type CartItem = {
  cartItemId: string;
  dishId: string;
  slug: string;
  name: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string | null;
  selections: CartSelection[];
  notes?: string;
};

export function cartLineTotal(
  item: Pick<CartItem, "unitPrice" | "quantity" | "selections">,
) {
  const modifiersTotal = item.selections.reduce((s, m) => s + m.priceDelta, 0);
  return (item.unitPrice + modifiersTotal) * item.quantity;
}

export function computeTotals(
  items: Pick<CartItem, "unitPrice" | "quantity" | "selections">[],
  fulfillment: "PICKUP" | "DELIVERY",
) {
  const subtotal = round2(items.reduce((s, i) => s + cartLineTotal(i), 0));
  const fees = fulfillment === "DELIVERY" ? round2(DELIVERY_FEE) : 0;
  const tax = round2(subtotal * TAX_RATE);
  const total = round2(subtotal + fees + tax);
  return { subtotal, fees, tax, total };
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

export function canTransition(from: string, to: string) {
  const allowed: Record<string, string[]> = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["ACCEPTED", "PREPARING", "CANCELLED"],
    ACCEPTED: ["PREPARING", "CANCELLED"],
    PREPARING: ["READY"],
    READY: ["COMPLETED", "CANCELLED"],
    COMPLETED: [],
    CANCELLED: [],
  };
  return (allowed[from] ?? []).includes(to);
}
