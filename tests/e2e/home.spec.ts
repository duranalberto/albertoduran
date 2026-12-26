import { expect, test } from "@playwright/test";
import {
  collectConsoleProblems,
  expectLocatorHorizontallyInViewport,
  expectNoPageHorizontalOverflow,
  wheelInside,
  wheelOutsideDialog,
} from "./support/helpers";

test("home hero panel is readable at once, on every width", async ({
  page,
}) => {
  for (const width of [390, 1024, 1536]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    const panel = page.locator(".hero-panel");
    await expect(panel).toBeVisible();

    const motion = await panel.evaluate((element) => ({
      running: element.getAnimations({ subtree: true }).length,
      opacities: [...element.querySelectorAll("li")].map(
        (item) => getComputedStyle(item).opacity,
      ),
    }));
    expect(motion.running).toBe(0);
    expect(motion.opacities).toHaveLength(9);
    expect(new Set(motion.opacities)).toEqual(new Set(["1"]));

    await expectNoPageHorizontalOverflow(page);
    await expectLocatorHorizontallyInViewport(page.locator(".hero-primary"));
    await expectLocatorHorizontallyInViewport(panel);
  }
});

test("home leads with the work and closes on the glass profile", async ({
  page,
}) => {
  await page.goto("/");

  const sections = [
    "Featured Projects",
    "Starred Publications",
    "My Professional Profile",
  ];
  const headings = await page
    .locator("main")
    .getByRole("heading", { level: 2 })
    .allInnerTexts();
  // Publication cards have headings of their own between these.
  expect(headings.filter((text) => sections.includes(text))).toEqual(sections);

  const profile = page.locator("main section").last();
  const cards = profile.locator(".profile-glass");
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    await expect(card).not.toHaveCSS("backdrop-filter", "none");
  }

  const wall = profile.locator('.ribbon-viewport[aria-hidden="true"]');
  const running = () =>
    wall.evaluate((element) => element.getAnimations({ subtree: true }).length);
  await expect.poll(running).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(running).toBe(0);
});

// Skipped: the home Atlas note currently renders as a static inline article
// (see src/components/index/AtlasNote.astro), not an interactive modal. Re-enable
// when the modal trigger + dialog are reintroduced.
test.skip("home Atlas note modal opens and closes", async ({ page }) => {
  const problems = collectConsoleProblems(page);

  await page.goto("/");

  const trigger = page.getByRole("button", {
    name: /If I explain it to you/,
  });
  const dialog = page.getByRole("dialog", {
    name: "Atlas championship story",
  });

  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute(
    "aria-controls",
    "atlas-story-modal-dialog",
  );
  await expect(dialog).toBeHidden();

  await trigger.scrollIntoViewIfNeeded();

  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Space");
  await expect(dialog).toBeHidden();

  await trigger.focus();
  await page.keyboard.press("Space");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close Atlas story" }).focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();

  const pageScrollBeforeOpen = await page.evaluate(() => window.scrollY);
  expect(pageScrollBeforeOpen).toBeGreaterThan(0);

  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Some stories take years")).toBeVisible();
  await expect(dialog.getByText("Si te lo explico")).toBeVisible();
  await expect(
    dialog.getByText("It was one of the most memorable days"),
  ).toBeVisible();

  await expect(page.locator("body")).toHaveAttribute(
    "data-overlay-scroll-locked",
    "true",
  );
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBe(pageScrollBeforeOpen);

  await wheelOutsideDialog(page);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBe(pageScrollBeforeOpen);

  const scrollArea = dialog.locator(".ui-panel-scroll");
  const panelScrollBefore = await scrollArea.evaluate(
    (element) => element.scrollTop,
  );
  await wheelInside(scrollArea, 700);
  await expect
    .poll(() => scrollArea.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(panelScrollBefore);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBe(pageScrollBeforeOpen);

  await scrollArea.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await wheelInside(scrollArea, 700);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBe(pageScrollBeforeOpen);

  await dialog.getByRole("button", { name: "Close Atlas story" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-overlay-scroll-locked",
    "true",
  );
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBe(pageScrollBeforeOpen);

  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(20, 20);
  await expect(dialog).toBeHidden();
  expect(problems).toEqual([]);
});

// Skipped: see note above — the Atlas note is a static inline article for now.
// Re-enable alongside the modal when it returns.
test.skip("home Atlas note modal works without JavaScript", async ({
  browser,
}) => {
  test.setTimeout(60_000);

  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  try {
    await page.goto("/");

    const trigger = page.getByRole("button", {
      name: /If I explain it to you/,
    });
    const dialog = page.getByRole("dialog", {
      name: "Atlas championship story",
    });

    await expect(trigger).toBeVisible();
    await expect(dialog).toBeHidden();

    await trigger.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Some stories take years")).toBeVisible();

    // No-JS keeps the checkbox modal usable. Outside-panel scroll locking is
    // script-enhanced so sticky headers and scroll-timeline parallax do not reset.

    await dialog.getByRole("button", { name: "Close Atlas story" }).click();
    await expect(dialog).toBeHidden();
  } finally {
    await context.close();
  }
});
