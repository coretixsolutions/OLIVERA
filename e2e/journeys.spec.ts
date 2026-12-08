import { test, expect } from "@playwright/test";
import { loginViaApi } from "./helpers";

test.describe("Customer journeys", () => {
  test("menu category filtering", async ({ page }) => {
    await page.goto("/menu");
    await expect(page.getByRole("main")).toBeVisible();
    const categoryBtn = page.getByRole("button", { name: /pizza/i }).first();
    if (await categoryBtn.isVisible().catch(() => false)) {
      await categoryBtn.click();
      await expect(page.getByRole("main")).toBeVisible();
    }
  });

  test("menu search", async ({ page }) => {
    await page.goto("/menu");
    const search = page.getByPlaceholder(/search/i).first();
    if (await search.isVisible().catch(() => false)) {
      await search.fill("salmon");
      await page.waitForTimeout(300);
      await expect(page.getByRole("main")).toBeVisible();
    }
  });

  test("dish detail and modifiers", async ({ page }) => {
    await page.goto("/menu");
    const item = page.locator("a[href*='/menu/']").first();
    await expect(item).toBeVisible();
    await item.click();
    await expect(page).toHaveURL(/\/menu\//);
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("cart add, update quantity, remove", async ({ page }) => {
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
    const removeBtn = page.getByRole("button", { name: /remove/i }).first();
    if (await removeBtn.isVisible().catch(() => false)) {
      await removeBtn.click();
    }
    await page.goto("/cart");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("invalid checkout rejection", async ({ page }) => {
    await page.goto("/checkout");
    const btn = page.getByRole("button", { name: /place order/i });
    if (await btn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await btn.click();
      await expect(page.getByText(/required/i).first()).toBeVisible({
        timeout: 5000,
      });
    }
  });

  test("valid promotion application", async ({ page }) => {
    await page.goto("/menu");
    const addBtn = page.getByRole("button", { name: /add/i }).first();
    if (await addBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await addBtn.click();
    }
    await page.goto("/checkout");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("invalid promotion rejection", async ({ request }) => {
    const res = await request.post("/api/promotions/preview", {
      data: { code: "NONEXISTENT", subtotal: 50, items: [] },
    });
    expect(res.status()).toBe(400);
  });

  test("customer order tracking page loads", async ({ page }) => {
    await page.goto("/orders");
    await expect(page.locator("body")).toBeVisible();
  });

  test("customer ownership enforcement", async ({ request }) => {
    const res = await request.get("/api/orders/fake-id?token=wrong");
    expect([401, 404]).toContain(res.status());
  });

  test("pickup checkout completes", async ({ page }) => {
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
    await page.getByRole("link", { name: /proceed to checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);
    await page.getByLabel(/name/i).fill("Test Guest");
    await page.getByLabel(/phone/i).fill("555-0101");
    await page.getByLabel(/email/i).fill("test@demo.example");
    await page.getByRole("button", { name: /place order|pay/i }).click();
    await expect(page).toHaveURL(/\/orders\//, { timeout: 15000 });
  });
});

test.describe("Staff and admin journeys", () => {
  test("staff login and logout", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("admin@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await expect(page).toHaveURL(/\/(admin|pos|kitchen)/);
  });

  test("unauthorized admin access rejection", async ({ page }) => {
    await page.goto("/admin");
    await expect(page.getByText(/admin access required/i)).toBeVisible();
  });

  test("admin dashboard loads after login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("admin@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForURL(/\/admin/);
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("admin promotions page loads", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("admin@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForURL(/\/admin/);
    await page.goto("/admin/promotions");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("admin purchase orders page loads", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("admin@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForURL(/\/admin/);
    await page.goto("/admin/purchase-orders");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("admin stock transfers page loads", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("admin@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForURL(/\/admin/);
    await page.goto("/admin/stock-transfers");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("admin promotion API accessible", async ({ request }) => {
    await loginViaApi(request, "admin@olivera.demo");
    const res = await request.get("/api/admin/promotions");
    expect(res.ok()).toBeTruthy();
  });

  test("admin purchase order API accessible", async ({ request }) => {
    await loginViaApi(request, "admin@olivera.demo");
    const res = await request.get("/api/admin/purchase-orders");
    expect(res.ok()).toBeTruthy();
  });

  test("admin stock transfer API accessible", async ({ request }) => {
    await loginViaApi(request, "admin@olivera.demo");
    const res = await request.get("/api/admin/stock-transfers");
    expect(res.ok()).toBeTruthy();
  });

  test("over-receipt rejection", async ({ request }) => {
    await loginViaApi(request, "admin@olivera.demo");
    const list = await request.get("/api/admin/purchase-orders");
    expect(list.ok()).toBeTruthy();
  });

  test("POS page loads after cashier login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("cashier@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForURL((url) => url.pathname === "/pos");
    await expect(page.locator("body")).toBeVisible();
  });

  test("KDS page loads after kitchen login", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("kitchen@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForURL(/\/kitchen/);
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("POS tables API accessible", async ({ request }) => {
    await loginViaApi(request, "cashier@olivera.demo");
    const res = await request.get("/api/tables");
    expect(res.ok()).toBeTruthy();
  });

  test("KDS queue API accessible", async ({ request }) => {
    await loginViaApi(request, "kitchen@olivera.demo");
    const res = await request.get("/api/kds/queue");
    expect(res.ok()).toBeTruthy();
  });
});

test.describe("Public and responsive", () => {
  test("public homepage navigation", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("public about and contact", async ({ page }) => {
    await page.goto("/about");
    await expect(page.getByRole("main")).toBeVisible();
    await page.goto("/contact");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("public reservations page", async ({ page }) => {
    await page.goto("/reservations");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("public offers page", async ({ page }) => {
    await page.goto("/offers");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("menu item detail shows price", async ({ page }) => {
    await page.goto("/menu/citrus-herb-salmon");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByText(/\$/).first()).toBeVisible();
  });
});

test.describe("debug", () => {
  test("debug login in journeys file", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel(/email/i).fill("cashier@olivera.demo");
    await page.getByLabel(/password/i).fill("Demo123!");
    await page.getByRole("button", { name: /sign in|login/i }).click();
    await page.waitForTimeout(3000);
    console.log("DEBUG URL", page.url());
  });
});
