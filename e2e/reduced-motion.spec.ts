import { test, expect } from "@playwright/test";

test("reduced motion disables transitions", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/menu");
  const duration = await page
    .locator(".group")
    .first()
    .evaluate((el) => getComputedStyle(el).transitionDuration);
  // should be effectively zero
  expect(duration).toMatch(/^(0(\.0+)?s|0\.01ms|1e-05s)$/);
  await context.close();
});
