import { Page, APIRequestContext, expect } from "@playwright/test";

export async function loginAs(
  page: Page,
  email: string,
  password = "Demo123!",
) {
  await page.goto("/login");
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  await page.getByRole("button", { name: /sign in|login/i }).click();
}

export async function loginViaApi(
  request: APIRequestContext,
  email: string,
  password = "Demo123!",
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const res = await request.post("/api/auth/login", {
      data: { email, password },
    });
    if (res.ok()) return res;
    if (res.status() === 429 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      continue;
    }
    expect(
      res.ok(),
      `loginViaApi failed for ${email}: ${res.status()}`,
    ).toBeTruthy();
  }
  throw new Error("unreachable");
}

export async function getCsrfFromPage(page: Page) {
  return page.evaluate(() => {
    const m = document.cookie.match(/olivera_csrf=([^;]+)/);
    return m ? decodeURIComponent(m[1]) : "";
  });
}
