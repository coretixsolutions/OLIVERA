import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PosWorkspace } from "@/components/pos/pos-workspace";
import type { MenuItem } from "@/lib/menu";

const categories = [{ id: "cat-1", name: "Mains", slug: "mains" }];

const baseItem = {
  id: "dish-1",
  slug: "grilled-sea-bass",
  name: "Grilled Sea Bass",
  description: "Fresh fish",
  price: 28,
  imageUrl: "/images/sea-bass.jpg",
  isAvailable: true,
  isVegetarian: false,
  isVegan: false,
  isGlutenFree: true,
  isSpicy: false,
  calories: 500,
  protein: 40,
  carbs: 10,
  fat: 20,
  category: { id: "cat-1", name: "Mains", slug: "mains" },
  modifierGroups: [
    {
      id: "g-size",
      name: "Portion size",
      required: true,
      minSelect: 1,
      maxSelect: 1,
      modifiers: [
        { id: "m-regular", name: "Regular", priceDelta: 0 },
        { id: "m-large", name: "Large", priceDelta: 6 },
      ],
    },
    {
      id: "g-addon",
      name: "Add-ons",
      required: false,
      minSelect: 0,
      maxSelect: 2,
      modifiers: [
        { id: "m-sauce", name: "Lemon herb sauce", priceDelta: 2 },
        { id: "m-salad", name: "Side salad", priceDelta: 4 },
      ],
    },
  ],
} as unknown as MenuItem;

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);
}

describe("POS cart portion/modifier preservation (Execution 13C)", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes("/api/tables")) {
        return jsonResponse({
          tables: [
            { id: "t1", number: 1, capacity: 2, status: "AVAILABLE" },
            { id: "t2", number: 2, capacity: 4, status: "OCCUPIED" },
          ],
        });
      }
      if (url.includes("/api/orders") && init?.method === "POST") {
        return jsonResponse({ order: { id: "order-123" } }, 201);
      }
      return jsonResponse({}, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("crypto", { randomUUID: () => "uuid-1" });
    document.cookie = "csrf_token=test-csrf";
  });

  it("preserves selected portion/modifiers, names, and totals when quantity changes", async () => {
    const user = userEvent.setup();
    render(
      <PosWorkspace
        categories={
          categories as unknown as React.ComponentProps<
            typeof PosWorkspace
          >["categories"]
        }
        items={[
          baseItem as unknown as React.ComponentProps<
            typeof PosWorkspace
          >["items"][number],
        ]}
      />,
    );

    // open item modal
    await user.click(screen.getByRole("button", { name: /Grilled Sea Bass/i }));

    // select required portion (Large) and an optional addon
    await user.click(screen.getByLabelText(/Large/i));
    await user.click(screen.getByLabelText(/Lemon herb sauce/i));
    // add notes
    await user.type(screen.getByLabelText(/Notes/i), "No salt");

    // quantity in modal
    const qtyInput = screen.getByLabelText(/Quantity/i);
    fireEvent.change(qtyInput, { target: { value: "2" } });

    await user.click(screen.getByRole("button", { name: "Add" }));

    // cart shows selection names
    expect(
      screen.getAllByText("Grilled Sea Bass").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Large, Lemon herb sauce/)).toBeInTheDocument();

    // line total reflects (28 + 6 + 2) * 2 = 72.00
    expect(screen.getByText("Subtotal").parentElement).toHaveTextContent(
      "$72.00",
    );

    // change quantity in cart to 3 (only spinbutton after modal closes)
    const cartQty = screen.getByRole("spinbutton");
    fireEvent.change(cartQty, { target: { value: "3" } });

    // selections still visible
    expect(screen.getByText(/Large, Lemon herb sauce/)).toBeInTheDocument();
    // total updates to (36) * 3 = 108.00
    expect(screen.getByText("Subtotal").parentElement).toHaveTextContent(
      "$108.00",
    );

    // submit order
    await user.click(screen.getByRole("button", { name: /Submit order/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/orders",
        expect.objectContaining({ method: "POST" }),
      );
    });

    const orderCall = fetchMock.mock.calls.find(
      (c: unknown[]) =>
        String(c[0]) === "/api/orders" &&
        (c[1] as RequestInit)?.method === "POST",
    );
    expect(orderCall).toBeTruthy();
    const body = JSON.parse((orderCall![1] as RequestInit).body as string);
    expect(body.items).toHaveLength(1);
    expect(body.items[0]).toMatchObject({
      dishId: "dish-1",
      quantity: 3,
      notes: "No salt",
    });
    // modifierIds preserve both selected modifiers
    expect(body.items[0].modifierIds.sort()).toEqual(
      ["m-large", "m-sauce"].sort(),
    );
    // server-side pricing is authoritative: client does not send price
    expect(body.items[0].unitPrice).toBeUndefined();
    expect(body.items[0].price).toBeUndefined();
  });

  it("keeps distinct modifier combinations as separate cart lines (no accidental merge)", async () => {
    const user = userEvent.setup();
    render(
      <PosWorkspace
        categories={
          categories as unknown as React.ComponentProps<
            typeof PosWorkspace
          >["categories"]
        }
        items={[
          baseItem as unknown as React.ComponentProps<
            typeof PosWorkspace
          >["items"][number],
        ]}
      />,
    );

    // Add Regular
    await user.click(screen.getByRole("button", { name: /Grilled Sea Bass/i }));
    await user.click(screen.getByLabelText(/^Regular/i));
    await user.click(screen.getByRole("button", { name: "Add" }));
    await screen.findByText("Regular");

    // Add Large (different selection) - must be a separate line
    await user.click(screen.getByRole("button", { name: /Grilled Sea Bass/i }));
    await user.click(screen.getByLabelText(/^Large/i));
    await user.click(screen.getByRole("button", { name: "Add" }));

    // Two cart lines present (two Remove buttons / two qty inputs)
    const removeButtons = screen.getAllByRole("button", { name: "Remove" });
    expect(removeButtons).toHaveLength(2);
    expect(screen.getByText("Regular")).toBeInTheDocument();
    expect(screen.getByText("Large")).toBeInTheDocument();

    // Totals reflect both lines: 28 + 34 = 62
    expect(screen.getByText("Subtotal").parentElement).toHaveTextContent(
      "$62.00",
    );

    // Submit sends two items with their own modifierIds
    await user.click(screen.getByRole("button", { name: /Submit order/i }));
    await waitFor(() => {
      const orderCall = fetchMock.mock.calls.find(
        (c: unknown[]) =>
          String(c[0]) === "/api/orders" &&
          (c[1] as RequestInit)?.method === "POST",
      );
      expect(orderCall).toBeTruthy();
    });
    const orderCall = fetchMock.mock.calls.find(
      (c: unknown[]) =>
        String(c[0]) === "/api/orders" &&
        (c[1] as RequestInit)?.method === "POST",
    );
    const body = JSON.parse((orderCall![1] as RequestInit).body as string);
    expect(body.items).toHaveLength(2);
    const modSets = body.items
      .map((i: { modifierIds: string[] }) => i.modifierIds.sort().join(","))
      .sort();
    expect(modSets).toEqual(["m-large", "m-regular"]);
  });

  it("blocks add when required portion is missing (validation)", async () => {
    const user = userEvent.setup();
    render(
      <PosWorkspace
        categories={
          categories as unknown as React.ComponentProps<
            typeof PosWorkspace
          >["categories"]
        }
        items={[
          baseItem as unknown as React.ComponentProps<
            typeof PosWorkspace
          >["items"][number],
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Grilled Sea Bass/i }));
    // do not select required portion
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(
      await screen.findByText(/Please select an option for Portion size/i),
    ).toBeInTheDocument();
    // modal still open, no cart line
    expect(
      screen.queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
  });
});
