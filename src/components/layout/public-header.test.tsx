import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CartProvider } from "@/components/cart/cart-provider";
import { PublicHeader } from "./public-header";

describe("PublicHeader", () => {
  it("toggles mobile menu", () => {
    render(
      <CartProvider>
        <PublicHeader />
      </CartProvider>,
    );
    const button = screen.getByLabelText("Toggle menu");
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
  });
});
