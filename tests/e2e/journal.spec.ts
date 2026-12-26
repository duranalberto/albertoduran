import { expect, test, type Locator } from "@playwright/test";
import {
  collectConsoleProblems,
  expectLocatorHorizontallyInViewport,
  expectNoPageHorizontalOverflow,
  waitForPageScrollToSettle,
} from "./support/helpers";

const vaultArticle = "/thejournal/equity_valuation_engine/dcf_and_reverse_dcf/";

test("article rails appear once the reading column keeps its width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(vaultArticle);

  await expect(page.locator(".sidebar-left")).toBeHidden();
  await expect(page.locator(".sidebar-right")).toBeHidden();
  await expect(page.locator(".dock-wrapper")).toBeVisible();
  await expectNoPageHorizontalOverflow(page);

  await page.setViewportSize({ width: 1440, height: 900 });

  await expect(page.locator(".sidebar-left")).toBeVisible();
  await expect(page.locator(".sidebar-right")).toBeVisible();
  await expect(page.locator(".dock-wrapper")).toBeHidden();
  await expectNoPageHorizontalOverflow(page);

  const prose = (await page.locator(".prose-journal").boundingBox())!;
  const firstParagraph = (await page
    .locator(".prose-journal p")
    .first()
    .boundingBox())!;
  expect(Math.abs(prose.width - 720)).toBeLessThanOrEqual(1);
  expect(firstParagraph.y).toBeLessThan(900);
});

test("a rail header highlights as one area, with an arrow beside its text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(vaultArticle);

  for (const side of ["left", "right"]) {
    const header = page.locator(`details[data-rail="${side}"] > summary`);
    const background = () =>
      header.evaluate((node) => getComputedStyle(node).backgroundColor);
    const idle = await background();

    for (const part of ["span", "svg"]) {
      await header.locator(part).hover();
      expect(await background()).not.toBe(idle);
      await page.mouse.move(720, 600);
      expect(await background()).toBe(idle);
    }

    const rail = (await page.locator(`.sidebar-${side}`).boundingBox())!;
    expect((await header.boundingBox())!.width).toBeCloseTo(rail.width, 0);
    const arrow = (await header.locator("svg").boundingBox())!;
    expect(arrow.width).toBeCloseTo(20, 0);
    expect(arrow.height).toBeCloseTo(20, 0);
  }
});

test("folding a rail narrows it and gives the article the width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  // Record the rails before module scripts run: only parsing has happened.
  await page.addInitScript(() => {
    document.addEventListener("readystatechange", () => {
      if (document.readyState !== "interactive") return;
      document.documentElement.dataset["railsAtParse"] = Array.from(
        document.querySelectorAll<HTMLDetailsElement>("details[data-rail]"),
        (rail) => String(rail.open),
      ).join();
    });
  });
  await page.goto(vaultArticle);

  const vaultRail = page.locator('details[data-rail="left"]');
  const contentsRail = page.locator('details[data-rail="right"]');
  const width = async (locator: Locator) =>
    (await locator.boundingBox())!.width;
  const prose = page.locator(".prose-journal");
  const image = page.locator(".article-image-container");

  await expect.poll(() => width(prose)).toBeCloseTo(720, 0);

  await vaultRail.locator("> summary").click();
  await expect(vaultRail).not.toHaveAttribute("open");
  await expect.poll(() => width(vaultRail)).toBeLessThan(60);
  await expect.poll(() => width(prose)).toBeCloseTo(848, 0);
  await expect.poll(() => width(image)).toBeCloseTo(848, 0);

  await contentsRail.locator("> summary").click();
  await expect(contentsRail).not.toHaveAttribute("open");
  await expect.poll(() => width(contentsRail)).toBeLessThan(60);
  await expect.poll(() => width(prose)).toBeCloseTo(976, 0);
  await expectNoPageHorizontalOverflow(page);

  // Both buttons stay reachable by name once their labels are gone.
  await expect(
    vaultRail.locator("> summary", { hasText: "In this vault" }),
  ).toBeInViewport();

  // The narrowest width with rails must not overflow or overlap.
  await page.setViewportSize({ width: 1376, height: 900 });
  await expectNoPageHorizontalOverflow(page);

  // Reopen one, so the two sides are remembered separately.
  await contentsRail.locator("> summary").click();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("journal-rails")))
    .toBe('{"left":false,"right":true}');
  await expect.poll(() => width(prose)).toBeCloseTo(848, 0);
  await expectNoPageHorizontalOverflow(page);
  const article = (await prose.boundingBox())!;
  const left = (await vaultRail.boundingBox())!;
  const right = (await contentsRail.boundingBox())!;
  expect(left.x + left.width).toBeLessThanOrEqual(article.x);
  expect(article.x + article.width).toBeLessThanOrEqual(right.x);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-rails-at-parse",
    "false,true",
  );

  await page
    .getByRole("navigation", { name: "Journal entry navigation" })
    .getByRole("link")
    .first()
    .click();
  await expect(page).not.toHaveURL(new RegExp(`${vaultArticle}$`));
  await expect(vaultRail).not.toHaveAttribute("open");
  await expect(contentsRail).toHaveAttribute("open");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the article changes width gradually, unless motion is reduced (${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(vaultArticle);

    const between = await page.evaluate(async () => {
      const prose = document.querySelector(".prose-journal")!;
      const widths = new Set<number>();
      document
        .querySelector<HTMLElement>('details[data-rail="left"] > summary')!
        .click();
      for (const end = performance.now() + 600; performance.now() < end;) {
        await new Promise(requestAnimationFrame);
        widths.add(Math.round(prose.getBoundingClientRect().width));
      }
      return [...widths].filter((width) => width > 721 && width < 847).length;
    });

    if (reducedMotion === "reduce") expect(between).toBe(0);
    else expect(between).toBeGreaterThan(2);
  });
}

for (const { from, link } of [
  {
    from: "/thejournal/building_albertoduran/rendering/echarts/",
    link: 'nav[aria-label="Journal entry navigation"] a:last-of-type',
  },
  { from: "/thejournal/", link: 'a[href="/thejournal/sin_pluma/"]' },
]) {
  test(`a folded rail never shows while an article loads from ${from}`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("journal-rails", '{"left":false,"right":false}');
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(from);

    const next = page.locator(link).first();
    const target = (await next.getAttribute("href"))!;

    const seen = await next.evaluate(async (link: HTMLAnchorElement) => {
      const problems = new Set<string>();
      let swapped = false;
      document.addEventListener("astro:after-swap", () => (swapped = true));
      link.click();
      for (const end = performance.now() + 1500; performance.now() < end;) {
        await new Promise(requestAnimationFrame);
        for (const animation of document.getAnimations()) {
          const { pseudoElement, target } = animation.effect as KeyframeEffect;
          if (pseudoElement?.includes("vault-active-line")) {
            problems.add("marker takes part in the page transition");
          }
          if (
            (target?.closest("[data-rail]") ||
              target?.matches(".journal-shell")) &&
            swapped
          ) {
            problems.add(
              `rail animates: ${pseudoElement ?? target.getAttribute("class")}`,
            );
          }
        }
        if (document.querySelector("details[data-rail][open]")) {
          problems.add("rail is open");
        }
      }
      return [...problems];
    });

    await expect(page).toHaveURL(new RegExp(`${target}$`));
    await expect(page.locator("details[data-rail]")).not.toHaveCount(0);
    expect(seen).toEqual([]);
  });
}

test("an article without a vault stays centred", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/thejournal/ai_ops_agent/");

  await expect(page.locator(".sidebar-left")).toHaveCount(0);
  const prose = (await page.locator(".prose-journal").boundingBox())!;
  const viewport = await page.evaluate(
    () => document.documentElement.clientWidth,
  );
  expect(Math.abs(prose.x + prose.width / 2 - viewport / 2)).toBeLessThan(8);
});

test("journal catalog links to generated article routes", async ({ page }) => {
  const problems = collectConsoleProblems(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/thejournal/");

  const journalStatistics = page.getByRole("group", {
    name: "Journal statistics",
  });
  const publicationCount = journalStatistics.locator(
    "[data-journal-publication-count]",
  );
  const catalogCards = page.locator('a[href^="/thejournal/"] > .card');

  await expect(journalStatistics.getByText("Publications")).toBeVisible();
  await expect(journalStatistics.getByText("Total read time")).toBeVisible();
  await expect(publicationCount).toHaveText(/^\s*\d+\s*$/);
  await expect(journalStatistics).toContainText(/\d+h(?: \d+m)?/);
  await expect(publicationCount).toHaveText(String(await catalogCards.count()));
  await expectNoPageHorizontalOverflow(page);
  await expectLocatorHorizontallyInViewport(journalStatistics);

  await expect(
    page.locator('a[href="/thejournal/ai_ops_agent/"]').first(),
  ).toBeVisible();
  await expect(
    page.locator('a[href="/thejournal/building_albertoduran/"]').first(),
  ).toBeVisible();
  await expect(
    page.locator('a[href="/thejournal/aws_serverless_vod_manager/"] > .card'),
  ).toBeVisible();
  await expect(page.locator('a[href^="/projects/"] > .card')).toHaveCount(0);

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto("/thejournal/");

  await expect(journalStatistics).toBeVisible();
  await expectNoPageHorizontalOverflow(page);
  await expectLocatorHorizontallyInViewport(journalStatistics);
  expect(problems).toEqual([]);
});

test("article pages expose article navigation, headings, and vault context", async ({
  page,
}) => {
  const problems = collectConsoleProblems(page);

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto("/thejournal/sin_pluma/architecture/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Journal entry navigation" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "On this page" }).first(),
  ).toBeVisible();
  await expect(page.getByText("In this vault").first()).toBeVisible();

  const h2 = page.locator("h2#logical-layers");
  const h3 = page.locator("h3#saving-a-draft-notebook");

  await expect(h2).toBeVisible();
  await expect(h3).toBeVisible();
  await expect(h2.locator("[data-anchor-trigger]")).toBeVisible();
  await expect(h3.locator("[data-anchor-trigger]")).toBeVisible();
  await expect(page.locator("h2#saving-a-draft-notebook")).toHaveCount(0);

  expect(problems).toEqual([]);
});

test("a multi-level vault opens only the current section", async ({ page }) => {
  const problems = collectConsoleProblems(page);
  const vault = "/thejournal/building_albertoduran/";
  const activeHref = `${vault}authoring/routing/`;

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto(activeHref);

  const sidebar = page.locator(".sidebar-left");
  const current = sidebar.locator(`a[href="${activeHref}"]`);
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toBeInViewport();
  await expect(sidebar.locator(".vault-active-line")).toHaveCount(1);
  await expect(sidebar.locator(".vault-group[open]")).toHaveCount(1);
  await expect(
    sidebar.locator(`a[href="${vault}rendering/echarts/"]`),
  ).toBeHidden();

  await expect(sidebar.locator(`a[href="${vault}"]`)).toBeVisible();

  // The toggle only expands; the section's title goes to its publication.
  const section = "Nothing renders in the reader's browser";
  await sidebar.getByLabel(`Publications in ${section}`).click();
  await expect(
    sidebar.locator(`a[href="${vault}rendering/echarts/"]`),
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${activeHref}$`));
  await sidebar.getByRole("link", { name: section }).click();
  await expect(page).toHaveURL(new RegExp(`${vault}rendering/$`));
  await expect(sidebar.locator('a[aria-current="page"]')).toHaveText(section);
  await page.goto(activeHref);

  // Same tree in the mobile overlay, keyboard included.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open Vault Explorer" }).click();

  const dialog = page.getByRole("dialog", { name: "Vault Explorer" });
  await expect(dialog.locator(`a[href="${activeHref}"]`)).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(dialog.locator(".vault-group[open]")).toHaveCount(1);
  await expect(dialog.locator(".vault-active-line")).toHaveCount(0);

  const lastSummary = dialog.locator("summary").last();
  for (let press = 0; press < 40; press += 1) {
    await page.keyboard.press("Tab");
    if (await lastSummary.evaluate((node) => node === document.activeElement)) {
      break;
    }
  }
  await expect(lastSummary).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog.locator(".vault-group[open]")).toHaveCount(2);

  expect(problems).toEqual([]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("rails and vault sections still fold", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/thejournal/building_albertoduran/authoring/routing/");

    const sidebar = page.locator(".sidebar-left");
    const hidden = sidebar.locator(
      'a[href="/thejournal/building_albertoduran/rendering/echarts/"]',
    );
    await expect(hidden).toBeHidden();
    await sidebar
      .getByLabel("Publications in Nothing renders in the reader's browser")
      .click();
    await expect(hidden).toBeVisible();

    const rail = page.locator('details[data-rail="left"]');
    await rail.locator("> summary").click();
    await expect
      .poll(async () => (await rail.boundingBox())!.width)
      .toBeLessThan(60);
  });
});

test("On This Page keeps tracking after client-side navigation", async ({
  page,
}) => {
  const problems = collectConsoleProblems(page);

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto("/thejournal/mlscraper/first_price_watch/");
  await expect(page.locator("on-this-page")).toHaveCount(1);

  // Astro's ClientRouter swaps the page without a full reload.
  await page
    .getByRole("navigation", { name: "Journal entry navigation" })
    .getByRole("link", { name: /Next/ })
    .click();
  await expect(page).not.toHaveURL(/first_price_watch/);
  await expect(page.locator("on-this-page")).toHaveCount(1);

  const sidebarLinks = page.locator(".sidebar-right .onthispage-link");
  const lastLink = sidebarLinks.last();
  const lastTarget = await lastLink.getAttribute("href");
  expect(lastTarget).toMatch(/^#/);

  await page.locator(lastTarget!).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 5000);
  await expect(
    page.locator('.sidebar-right .onthispage-link[aria-current="location"]'),
  ).toHaveCount(1);

  expect(problems).toEqual([]);
});

test("mobile On This Page panel preserves selected heading scroll after close", async ({
  page,
}) => {
  const problems = collectConsoleProblems(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/thejournal/sin_pluma/architecture/");

  await page.evaluate(() => window.scrollTo(0, 0));
  const pageScrollBeforeOpen = await page.evaluate(() => window.scrollY);

  const trigger = page.getByRole("button", { name: "Open On This Page" });
  await expect(trigger).toHaveAttribute(
    "aria-controls",
    "otp-modal-toggle-dialog",
  );
  await trigger.click();

  const dialog = page.getByRole("dialog", { name: "On This Page" });
  await expect(dialog).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute(
    "data-overlay-scroll-locked",
    "true",
  );

  const focusableDialogControls = await dialog
    .locator("[data-modal-close], a[href]")
    .count();
  expect(focusableDialogControls).toBeGreaterThan(1);

  for (let index = 0; index < focusableDialogControls + 2; index += 1) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() =>
        Boolean(document.activeElement?.closest("[role='dialog']")),
      ),
    ).toBe(true);
  }

  await page.keyboard.press("Shift+Tab");
  expect(
    await page.evaluate(() =>
      Boolean(document.activeElement?.closest("[role='dialog']")),
    ),
  ).toBe(true);

  await dialog
    .getByRole("link", { name: "Deployment and local runtime" })
    .click();
  await expect(page).toHaveURL(/#deployment-and-local-runtime$/);
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(pageScrollBeforeOpen + 500);
  await waitForPageScrollToSettle(page);

  const selectedHeadingScroll = await page.evaluate(() => window.scrollY);

  await dialog.getByRole("button", { name: "Close Table of Contents" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-overlay-scroll-locked",
    "true",
  );
  await expect
    .poll(() =>
      page.evaluate(
        (expectedScrollY) => Math.abs(window.scrollY - expectedScrollY),
        selectedHeadingScroll,
      ),
    )
    .toBeLessThan(4);

  expect(problems).toEqual([]);
});
