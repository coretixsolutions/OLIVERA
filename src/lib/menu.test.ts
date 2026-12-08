import { describe, it, expect } from "vitest";
import { getCategories, getMenuItems, getMenuItemBySlug } from "./menu";

describe("menu data", () => {
  it("returns categories", async () => {
    const categories = await getCategories();
    expect(categories.length).toBeGreaterThanOrEqual(5);
  });

  it("returns ~30 available items", async () => {
    const items = await getMenuItems();
    expect(items.length).toBeGreaterThanOrEqual(25);
    expect(items.length).toBeLessThanOrEqual(35);
  });

  it("filters by category slug", async () => {
    const items = await getMenuItems({ categorySlug: "desserts" });
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((i) => i.category.slug === "desserts")).toBe(true);
  });

  it("searches by name", async () => {
    const items = await getMenuItems({ search: "salmon" });
    expect(items.some((i) => i.name.toLowerCase().includes("salmon"))).toBe(
      true,
    );
  });

  it("returns item detail by slug", async () => {
    const item = await getMenuItemBySlug("citrus-herb-salmon");
    expect(item).not.toBeNull();
    expect(item?.name).toBe("Citrus Herb Salmon");
  });
});
