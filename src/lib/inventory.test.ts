import { describe, it, expect } from "vitest";
import { convertQuantity } from "./inventory";

describe("inventory units", () => {
  it("converts kg to g", () => {
    expect(convertQuantity(1, "kg", "g")).toBe(1000);
  });
  it("converts ml to litre", () => {
    expect(convertQuantity(500, "ml", "litre")).toBe(0.5);
  });
  it("throws on incompatible units", () => {
    expect(() => convertQuantity(1, "kg", "ml")).toThrow();
  });
  it("identity", () => {
    expect(convertQuantity(2.5, "piece", "piece")).toBe(2.5);
  });
});
