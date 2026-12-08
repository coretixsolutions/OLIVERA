import { test, expect } from "@playwright/test";

test.describe("Customer ordering", () => {
  test("add item to cart and checkout pickup", async ({ page }) => {
    await page.goto("/menu/citrus-herb-salmon");
    await page
      .getByLabel(/Standard/i)
      .check()
      .catch(async () => {
        await page
          .getByText(/Standard/i)
          .first()
          .click();
      });
    await page.getByRole("button", { name: /add to cart/i }).click();
    await page.goto("/cart");
    await expect(page.getByText(/Citrus Herb Salmon/i).first()).toBeVisible();
    await page.getByRole("link", { name: /proceed to checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);

    await page.getByLabel(/name/i).fill("Test Guest");
    await page.getByLabel(/phone/i).fill("555-0101");
    await page.getByLabel(/email/i).fill("test@demo.example");
    await page.getByRole("button", { name: /place order|pay/i }).click();

    await expect(page).toHaveURL(/\/orders\//, { timeout: 15000 });
    await expect(page.getByText(/order/i).first()).toBeVisible();
  });
});
