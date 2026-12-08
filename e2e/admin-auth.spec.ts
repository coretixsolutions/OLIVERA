import { test, expect } from "@playwright/test";

test.describe("Unauthorized access", () => {
  test("admin page blocks non-admin", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText(/admin access required/i)).toBeVisible();
  });

  test("admin API returns 401 without session", async ({ request }) => {
    const res = await request.get("/api/admin/dashboard");
    expect(res.status()).toBe(401);
  });
});
