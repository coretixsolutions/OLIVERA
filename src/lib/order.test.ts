import { describe, it, expect } from "vitest";
import { computeTotals, cartLineTotal, canTransition } from "./order";

describe("order pricing", () => {
  it("computes line total with modifiers", () => {
    expect(
      cartLineTotal({
        unitPrice: 10,
        quantity: 2,
        selections: [
          {
            groupId: "g",
            groupName: "g",
            modifierId: "m",
            modifierName: "m",
            priceDelta: 2,
          },
        ],
      }),
    ).toBe(24);
  });

  it("computes totals for pickup", () => {
    const t = computeTotals(
      [{ unitPrice: 10, quantity: 1, selections: [] }],
      "PICKUP",
    );
    expect(t.subtotal).toBe(10);
    expect(t.fees).toBe(0);
    expect(t.tax).toBe(0.8);
    expect(t.total).toBe(10.8);
  });

  it("adds delivery fee", () => {
    const t = computeTotals(
      [{ unitPrice: 10, quantity: 1, selections: [] }],
      "DELIVERY",
    );
    expect(t.fees).toBe(3);
    expect(t.total).toBe(13.8);
  });
});

describe("status transitions", () => {
  it("allows valid transition", () => {
    expect(canTransition("PENDING", "CONFIRMED")).toBe(true);
  });
  it("rejects invalid transition", () => {
    expect(canTransition("PENDING", "COMPLETED")).toBe(false);
  });
});
