import { test, expect } from "@playwright/test";

test.describe("Public website", () => {
  test("homepage loads and navigates to menu", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /A Taste of Something Beautiful/i }),
    ).toBeVisible();
    await page.getByRole("link", { name: /menu/i }).first().click();
    await expect(page).toHaveURL(/\/menu/);
  });

  test("menu page renders items", async ({ page }) => {
    await page.goto("/menu");
    await expect(page.getByText(/Citrus Herb Salmon/i).first()).toBeVisible();
    await page.goto("/menu/citrus-herb-salmon");
    await expect(page).toHaveURL(/\/menu\/citrus-herb-salmon/);
  });

  test("about and contact pages", async ({ page }) => {
    await page.goto("/about");
    await expect(page).toHaveURL(/\/about/);
    await page.goto("/contact");
    await expect(page).toHaveURL(/\/contact/);
  });

  test("reservations page", async ({ page }) => {
    await page.goto("/reservations");
    await expect(page).toHaveURL(/\/reservations/);
  });
});
