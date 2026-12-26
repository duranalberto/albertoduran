import { expect, test } from "@playwright/test";
import { contrastFailures } from "./support/contrast";

const ROUTES = [
  "/",
  "/profile/",
  "/projects/",
  "/projects/ravnary/",
  "/thejournal/",
  "/thejournal/ai_ops_agent/",
];

for (const theme of ["light", "dark"]) {
  test.describe(`${theme} theme contrast`, () => {
    for (const route of ROUTES) {
      test(`${route} text meets AA`, async ({ page }) => {
        // Wide enough for the article rails.
        await page.setViewportSize({ width: 1440, height: 900 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.addInitScript(
          (name) => localStorage.setItem("theme", name),
          theme,
        );
        await page.goto(route);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await page.evaluate(async () => {
          await document.fonts.ready;
        });

        expect(await contrastFailures(page)).toEqual([]);
      });
    }
  });
}

test("logo shows keyboard focus", async ({ page }) => {
  await page.goto("/");

  const logo = page.locator('header a[href="/"]').first();
  const isFocused = () =>
    logo.evaluate((element) => element === document.activeElement);

  for (let press = 0; press < 10 && !(await isFocused()); press += 1) {
    await page.keyboard.press("Tab");
  }

  await expect(logo).toBeFocused();
  await expect(logo).not.toHaveCSS("outline-style", "none");
  expect(
    await logo.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).outlineWidth),
    ),
  ).toBeGreaterThanOrEqual(2);
});
