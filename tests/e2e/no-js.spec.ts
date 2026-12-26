import { expect, test, type Locator } from "@playwright/test";
import { contrastFailures } from "./support/contrast";

/** `--color-base-100` of the dark theme in `_daisyui-themes.css`. */
const DARK_BASE_100 = "oklch(0.15 0.0001 263.28)";

/** sRGB of the backgrounds painted behind an element, root first. */
async function paintedBackground(locator: Locator) {
  return locator.evaluate((element) => {
    const context = document.createElement("canvas").getContext("2d")!;
    const colors: string[] = [];

    for (let node: Element | null = element; node; node = node.parentElement) {
      colors.unshift(getComputedStyle(node).backgroundColor);
    }

    for (const color of ["#fff", ...colors]) {
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
    }

    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
  });
}

async function toSrgb(locator: Locator, color: string) {
  return locator.evaluate((_element, value) => {
    const context = document.createElement("canvas").getContext("2d")!;
    context.fillStyle = value;
    context.fillRect(0, 0, 1, 1);

    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3));
  }, color);
}

test.use({ javaScriptEnabled: false });

test.describe("system dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("system dark mode is respected", async ({ page }) => {
    await page.goto("/");
    const body = page.locator("body");

    expect(await paintedBackground(body)).toEqual(
      await toSrgb(body, DARK_BASE_100),
    );
  });

  test("diagrams and code stay readable in dark", async ({ page }) => {
    // Ravnary carries the diagrams; the journal entry adds highlighted blocks.
    for (const route of ["/projects/ravnary/", "/thejournal/ai_ops_agent/"]) {
      await page.goto(route);
      const body = page.locator("body");

      expect(await paintedBackground(body), route).toEqual(
        await toSrgb(body, DARK_BASE_100),
      );
      await expect(page.locator("main code").first()).toBeAttached();
      expect(
        await contrastFailures(page, "main pre, main code"),
        route,
      ).toEqual([]);
    }

    await page.goto("/projects/ravnary/#architecture");
    const diagram = page.locator(".mermaid-diagram-image:visible").first();
    await expect(diagram).toBeVisible();

    // Light-theme SVGs are shown without JavaScript, so they need a light base.
    for (const channel of await paintedBackground(diagram)) {
      expect(channel).toBeGreaterThanOrEqual(200);
    }
  });
});

test("video offers a direct link", async ({ page }) => {
  await page.goto("/projects/serverless-vod/");

  const stream = await page
    .locator("[data-video-src]")
    .first()
    .getAttribute("data-video-src");

  expect(stream).toBeTruthy();
  await expect(page.locator(`main a[href="${stream}"]`)).toBeVisible();
});

test("every project image is reachable", async ({ page }) => {
  await page.goto("/projects/");

  const later = page.locator("[data-media-slide]:not(:first-child)");
  const count = await later.count();
  expect(count).toBeGreaterThan(0);

  for (let index = 0; index < count; index += 1) {
    const slide = later.nth(index);

    await expect(slide).toBeVisible();
    await expect(slide).toHaveCSS("opacity", "1");

    const reached = await slide.evaluate((element) => {
      element.scrollIntoView({
        behavior: "instant",
        block: "center",
        inline: "center",
      });

      let scroller = element.parentElement;

      while (scroller && scroller.scrollWidth <= scroller.clientWidth) {
        scroller = scroller.parentElement;
      }

      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(
        box.x + box.width / 2,
        box.y + box.height / 2,
      );

      return {
        onTop: element.contains(hit),
        // A clipped box can be scrolled by script but not by a visitor.
        userScrollable: scroller
          ? ["auto", "scroll"].includes(getComputedStyle(scroller).overflowX)
          : false,
      };
    });

    expect(reached).toEqual({ onTop: true, userScrollable: true });
  }
});
