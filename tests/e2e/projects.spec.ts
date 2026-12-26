import { formatTitle } from "../../src/utils/seo";
import { expect, test } from "@playwright/test";
import { githubRepoUrl } from "../../src/data/identity";
import { STREAM_VAULT_CATALOG_URL } from "../../src/data/stream_vault";
import {
  collectConsoleProblems,
  expectNoPageHorizontalOverflow,
} from "./support/helpers";

test("projects index presents eight showcases with media and stack", async ({
  page,
}) => {
  const problems = collectConsoleProblems(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects/");

  await expect(page).toHaveTitle("My Projects | Alberto Duran");
  await expect(
    page.getByRole("heading", { level: 1, name: "My Projects" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

  const mainNavigation = page.getByRole("navigation", {
    name: "Main Navigation",
  });
  await expect(
    mainNavigation.getByRole("link", { name: "Professional profile" }),
  ).toBeVisible();
  await expect(
    mainNavigation.getByRole("link", { name: "Projects", exact: true }),
  ).toBeVisible();
  await expect(
    mainNavigation.getByRole("link", { name: "TheJournal." }),
  ).toBeVisible();
  await expect(
    mainNavigation.getByRole("link", { name: "Projects" }),
  ).toHaveAttribute("aria-current", "page");

  const expectedProjects = [
    ["Ravnary.com", "/projects/ravnary/"],
    ["Serverless VOD and StreamVault", "/projects/serverless-vod/"],
    ["Pressroom", "/projects/pressroom/"],
    ["Equilyze", "/projects/equilyze/"],
    ["MLScraper", "/projects/mlscraper/"],
    ["Sin Pluma", "/projects/sin-pluma/"],
    ["Equity Valuation Engine", "/projects/equity-valuation-engine/"],
    ["albertoduran.com", "/projects/albertoduran/"],
  ] as const;

  const showcases = page.locator("[data-project-showcase]");
  await expect(showcases).toHaveCount(8);

  for (const [title, href] of expectedProjects) {
    const showcase = page.locator(`[data-project-showcase="${href}"]`);
    await expect(
      showcase.getByRole("link", {
        name: `Open project showcase: ${title}`,
      }),
    ).toHaveAttribute("href", href);
    await expect(
      showcase.getByRole("heading", { level: 2, name: title }),
    ).toBeVisible();
    await expect(
      showcase.getByRole("group", { name: `${title} screenshots` }),
    ).toBeVisible();
    await expect(showcase.locator("[data-project-stat]")).toBeVisible();
    await expect(
      showcase
        .getByRole("list", { name: `${title} stack` })
        .getByRole("listitem"),
    ).not.toHaveCount(0);

    const height = await showcase.evaluate(
      (element) => element.getBoundingClientRect().height,
    );
    expect(height).toBeLessThan(1000);
  }

  const ravnaryMedia = page
    .locator('[data-project-showcase="/projects/ravnary/"]')
    .getByRole("group", { name: "Ravnary.com screenshots" });
  await ravnaryMedia.hover();
  await ravnaryMedia
    .getByRole("button", { name: "Next Ravnary.com screenshot" })
    .click();
  await expect(ravnaryMedia.locator("[data-media-counter]")).toHaveText(
    "2 / 3",
  );
  await expect(ravnaryMedia.locator("[data-media-caption]")).toHaveText(
    "A card and its diagram",
  );

  const firstShowcase = showcases.first();
  const secondShowcase = showcases.nth(1);
  await expect
    .poll(() =>
      firstShowcase.evaluate(
        (element) => getComputedStyle(element).borderTopWidth,
      ),
    )
    .toBe("0px");
  await expect
    .poll(() =>
      secondShowcase.evaluate(
        (element) => getComputedStyle(element).borderTopWidth,
      ),
    )
    .not.toBe("0px");

  const finalShowcaseBottom = await showcases
    .last()
    .evaluate((element) => element.getBoundingClientRect().bottom);
  const footerTop = await page
    .locator("body > footer")
    .evaluate((element) => element.getBoundingClientRect().top);
  expect(Math.abs(footerTop - finalShowcaseBottom)).toBeLessThanOrEqual(1);

  const lightBackground = await firstShowcase.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  await page.locator("#theme-toggle-input").check({ force: true });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect
    .poll(() =>
      firstShowcase.evaluate(
        (element) => getComputedStyle(element).backgroundColor,
      ),
    )
    .not.toBe(lightBackground);

  await expectNoPageHorizontalOverflow(page);
  expect(problems).toEqual([]);
});

for (const route of ["/", "/profile/"] as const) {
  test(`${route} presents four featured projects in a bento grid`, async ({
    page,
  }) => {
    const problems = collectConsoleProblems(page);
    const expectedProjects = [
      ["Ravnary.com", "Ravnary.com", "/projects/ravnary/"],
      [
        "Serverless VOD and StreamVault",
        "Serverless VOD",
        "/projects/serverless-vod/",
      ],
      ["Sin Pluma", "Sin Pluma", "/projects/sin-pluma/"],
      [
        "Equity Valuation Engine",
        "Equity Valuation Engine",
        "/projects/equity-valuation-engine/",
      ],
    ] as const;

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(route);

    const grid = page.locator("[data-project-grid]");
    const cards = grid.locator("[data-project-card]");
    await expect(cards).toHaveCount(4);
    await expect(
      page.getByRole("link", { name: "Browse all projects" }),
    ).toHaveAttribute("href", "/projects/");

    for (const [title, heading, href] of expectedProjects) {
      const card = grid.locator(`[data-project-card="${href}"]`);
      const link = card.getByRole("link", {
        name: `Explore the ${title} project`,
      });
      await expect(link).toHaveAttribute("href", href);
      await expect(
        card.getByRole("heading", { level: 3, name: heading }),
      ).toBeVisible();
      await expect(card.getByRole("img").first()).toBeVisible();
      await expect(card.locator("[data-project-stat]")).toBeVisible();
      await expect(
        card
          .getByRole("list", { name: `${title} stack` })
          .getByRole("listitem"),
      ).not.toHaveCount(0);
    }

    const desktopBoxes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top, width: rect.width };
      }),
    );
    expect(Math.abs(desktopBoxes[0]!.top - desktopBoxes[1]!.top)).toBeLessThan(
      2,
    );
    expect(desktopBoxes[1]!.left).toBeGreaterThan(desktopBoxes[0]!.left);
    expect(desktopBoxes[0]!.width).toBeGreaterThan(desktopBoxes[1]!.width);
    expect(desktopBoxes[2]!.top).toBeGreaterThan(desktopBoxes[0]!.top);
    expect(desktopBoxes[3]!.width).toBeGreaterThan(desktopBoxes[2]!.width);

    const stageHeights = await grid
      .locator("[data-media-stage]")
      .evaluateAll((elements) =>
        elements.map((element) =>
          Math.round(element.getBoundingClientRect().height),
        ),
      );
    expect(new Set(stageHeights).size).toBe(1);

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileBoxes = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { left: rect.left, top: rect.top };
      }),
    );
    expect(new Set(mobileBoxes.map(({ top }) => Math.round(top))).size).toBe(4);
    expect(new Set(mobileBoxes.map(({ left }) => Math.round(left))).size).toBe(
      1,
    );

    const firstCard = cards.first();
    const lightBackground = await firstCard.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    );
    await page.locator("#theme-toggle-input").check({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect
      .poll(() =>
        firstCard.evaluate(
          (element) => getComputedStyle(element).backgroundColor,
        ),
      )
      .not.toBe(lightBackground);

    await expectNoPageHorizontalOverflow(page);
    expect(problems).toEqual([]);
  });
}

/** Everything a project landing page promises, checked the same way on each. */
const landingPages = [
  {
    route: "/projects/serverless-vod/",
    title: "Serverless VOD and StreamVault",
    github: "stream-vault",
    live: "https://duranalberto.github.io/stream-vault/",
    jargon: /MediaConvert|Lambda|CloudFront|HLS|CORS|React/,
    openHeadings: [
      "Watch a real match",
      "Some videos played and others didn't",
    ],
    publications: [
      "/thejournal/aws_serverless_vod/",
      "/thejournal/aws_serverless_vod_manager/",
    ],
  },
  {
    route: "/projects/sin-pluma/",
    title: "Sin Pluma",
    github: "SinPluma",
    journal: "/thejournal/sin_pluma/",
    jargon: /Flask|MySQL|Docker|Redis|MinIO|React/,
    openHeadings: ["From first discovery to the next draft"],
    publications: ["/thejournal/sin_pluma/frontend/"],
  },
  {
    route: "/projects/albertoduran/",
    title: "albertoduran.com",
    github: "albertoduran",
    journal: "/thejournal/building_albertoduran/",
    jargon: /Astro|MDX|TypeScript|Cloudflare|Mermaid/,
    openHeadings: ["Choose how deep to read"],
    publications: [
      "/thejournal/building_albertoduran/authoring/content_model/",
    ],
  },
  {
    route: "/projects/equilyze/",
    title: "Equilyze",
    github: "equilyze",
    jargon: /Python|LangChain|Ollama|yfinance|JSON/,
    openHeadings: ["Case study, from Oracle analysis to article"],
    publications: [
      "/thejournal/is-oracle-stock-undervalued/",
      "/thejournal/three-projects-one-pipeline/",
    ],
  },
  {
    route: "/projects/pressroom/",
    title: "Pressroom",
    github: "pressroom",
    jargon: /LangGraph|Python|Ollama|JSON/,
    openHeadings: ["Case study, Oracle from analysis to article"],
    publications: ["/thejournal/three-projects-one-pipeline/"],
  },
  {
    route: "/projects/equity-valuation-engine/",
    title: "Equity Valuation Engine",
    github: "equity-valuation-engine",
    journal: "/thejournal/equity_valuation_engine/",
    jargon: /Python|yfinance|JSON/,
    openHeadings: ["What three scenarios mean"],
    publications: ["/thejournal/equity_valuation_engine/first_valuation_run/"],
  },
  {
    route: "/projects/mlscraper/",
    title: "MLScraper",
    github: "MLScraper",
    journal: "/thejournal/mlscraper/",
    jargon: /FastAPI|Python|JSON/,
    openHeadings: ["Start with one price watch, then open the service"],
    publications: ["/thejournal/mlscraper/first_price_watch/"],
  },
] as const;

for (const landing of landingPages) {
  test(`${landing.title} works as a landing page`, async ({ page }) => {
    const problems = collectConsoleProblems(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(landing.route);

    await expect(page).toHaveTitle(formatTitle(landing.title));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      landing.title,
    );

    // The whole pitch fits the first screen.
    const hero = page.locator(".project-hero");
    const links = hero.getByRole("navigation", { name: "Project links" });
    for (const part of [links, hero.locator("figure").first()]) {
      const box = (await part.boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(900);
    }

    // One filled action: the live site, else the article, else the code.
    const source = links.getByRole("link", {
      name: `Repository of ${landing.title} on GitHub`,
    });
    await expect(source).toHaveAttribute("href", githubRepoUrl(landing.github));
    await expect(source).toHaveAttribute("target", "_blank");
    await expect(source).toHaveAttribute("rel", "noopener noreferrer");
    await expect(links.locator(".btn-primary")).toHaveCount(1);
    const live = links.getByRole("link", { name: /, the live site$/ });
    if ("live" in landing) {
      await expect(live).toHaveAttribute("href", landing.live);
    } else {
      await expect(live).toHaveCount(0);
    }
    const journal = links.getByRole("link", {
      name: `Technical details of ${landing.title} in The Journal`,
    });
    if ("journal" in landing) {
      await expect(journal).toHaveAttribute("href", landing.journal);
      await expect(journal).not.toHaveAttribute("target", "_blank");
      await expect(
        page
          .locator("#project-vault")
          .getByRole("link", { name: /^Start reading/ }),
      ).toHaveAttribute("href", landing.journal);
    } else {
      await expect(journal).toHaveCount(0);
      await expect(page.locator("#project-vault")).toHaveCount(0);
    }

    // The pitch stays free of jargon; the engineering follows, in the open.
    const pitch = await page.locator("main").evaluate((main) => {
      // An inert copy: a live clone would load the player's stream again.
      const copy = new DOMParser().parseFromString(
        main.innerHTML,
        "text/html",
      ).body;
      copy
        .querySelectorAll(
          "details, figure, #built-with, #project-vault, #go-deeper, script, style, noscript, video-player-shell",
        )
        .forEach((section) => section.remove());
      return copy.textContent ?? "";
    });
    expect(pitch).not.toMatch(landing.jargon);
    const built = page.locator("#built-with");
    expect(
      await built.locator('[data-tech-stack="tile"] > li').count(),
    ).toBeGreaterThan(1);
    await expect(
      built.locator('dl[aria-label="Project facts"] dd'),
    ).toHaveCount(4);
    await expect(
      built.locator(".mermaid-diagram-container").first(),
    ).toBeVisible();

    // What matters is open; the long explanations are closed.
    for (const name of landing.openHeadings) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    for (const href of landing.publications) {
      await expect(
        page.locator(`main a[href="${href}"]:visible`).first(),
      ).toBeVisible();
    }
    const sections = page.locator("main details");
    expect(await sections.count()).toBeGreaterThan(2);
    await expect(page.locator("main details[open]")).toHaveCount(0);

    // Labelled sections and in-page links point at something that exists.
    const dangling = await page
      .locator("main")
      .evaluate((main) => [
        ...[...main.querySelectorAll("section[aria-labelledby]")]
          .map((section) => section.getAttribute("aria-labelledby")!)
          .filter(
            (id) =>
              !/^H[1-6]$/.test(document.getElementById(id)?.tagName ?? ""),
          ),
        ...[...main.querySelectorAll('a[href^="#"]')]
          .map((link) => link.getAttribute("href")!.slice(1))
          .filter((id) => !document.getElementById(id)),
      ]);
    expect(dangling).toEqual([]);

    // Everything opened at once, on a phone, in dark: nothing sticks out.
    await page.locator("#theme-toggle-input").check({ force: true });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoPageHorizontalOverflow(page);
    await sections.evaluateAll((all) => {
      for (const section of all) (section as HTMLDetailsElement).open = true;
    });
    await expectNoPageHorizontalOverflow(page);
    expect(problems).toEqual([]);
  });
}

test("a wide project diagram stays readable on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/pressroom/");

  // Test builds draw small placeholders, so give this one a real width.
  const frame = page.locator("#built-with .mermaid-diagram-container").first();
  await frame.locator(".mermaid-diagram-image").evaluate((image) => {
    (image as HTMLElement).style.setProperty("--diagram-w", "1000px");
  });

  // It keeps 85% of its size and scrolls in its own frame, not the page.
  const sizes = await frame.evaluate((element) => ({
    drawn: element.firstElementChild!.getBoundingClientRect().width,
    frame: element.clientWidth,
  }));
  expect(sizes.drawn).toBeCloseTo(850, 0);
  expect(sizes.frame).toBeLessThan(390);
  await expectNoPageHorizontalOverflow(page);
});

test("the Serverless VOD page loads its player safely", async ({ page }) => {
  const problems = collectConsoleProblems(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projects/serverless-vod/");

  await expect(page.locator("video").first()).toBeAttached();
  // hls.js is injected once, pinned and integrity-checked; a hash mismatch
  // would block it and leave window.Hls undefined.
  const hlsScript = page.locator('script[src*="cdn.jsdelivr.net/npm/hls.js@"]');
  await expect(hlsScript).toHaveCount(1);
  await expect(hlsScript).toHaveAttribute("integrity", /^sha384-/);
  await expect(hlsScript).toHaveAttribute("crossorigin", "anonymous");
  await expect
    .poll(() => page.evaluate(() => typeof (window as { Hls?: unknown }).Hls))
    .toBe("function");

  await expect(page.locator('a[href*="aws-serverless-vod"]')).toHaveCount(0);

  await expectNoPageHorizontalOverflow(page);
  expect(problems).toEqual([]);
});

test("video player shows catalog metadata for its stream", async ({ page }) => {
  const problems = collectConsoleProblems(page);

  await page.route(STREAM_VAULT_CATALOG_URL, async (route) => {
    const src = await page
      .locator("video-player-shell")
      .first()
      .getAttribute("data-video-src");
    await route.fulfill({
      json: {
        videos: [
          { playbackUrl: "https://example.test/other.m3u8", title: "Other" },
          {
            playbackUrl: src,
            title: "Mocked match",
            description: "From the catalog",
            tags: ["splatoon", 3],
          },
        ],
      },
    });
  });

  await page.goto("/projects/serverless-vod/");
  const player = page.locator("video-player-shell").first();

  await expect(player).toHaveAttribute(
    "data-catalog-url",
    STREAM_VAULT_CATALOG_URL,
  );
  await expect(player.locator("[data-video-metadata-title]")).toHaveText(
    "Mocked match",
  );
  await expect(player.locator("[data-video-metadata-description]")).toHaveText(
    "From the catalog",
  );
  await expect(player.locator("[data-video-metadata-tags] span")).toHaveText([
    "#splatoon",
  ]);
  expect(problems).toEqual([]);
});

const ravnarySections = [
  "architecture",
  "content-model",
  "publishing",
  "reading",
  "quiz",
  "privacy",
  "review",
];

test("ravnary opens as a landing page and keeps its technical detail", async ({
  page,
}) => {
  const problems = collectConsoleProblems(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/projects/ravnary/");

  // The whole pitch fits the first screen.
  const hero = page.locator(".project-hero");
  for (const part of [
    hero.getByText(/^Short, checked cards/),
    hero.getByRole("link", { name: /^Visit Ravnary/ }),
    hero.locator("figure"),
  ]) {
    const box = (await part.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(900);
  }

  const height = await page.evaluate(
    () => document.documentElement.scrollHeight,
  );
  expect(height).toBeLessThan(8000);

  // The pitch stays free of jargon; the engineering follows it, in the open.
  const pitch = await page.locator("main").evaluate((main) => {
    const copy = main.cloneNode(true) as HTMLElement;
    copy
      .querySelectorAll("details, #built-with")
      .forEach((section) => section.remove());
    return copy.textContent ?? "";
  });
  expect(pitch).not.toMatch(/DynamoDB|IAM|CDK|SSR|GetItem/);
  const built = page.locator("#built-with");
  await expect(built.locator('[data-tech-stack="tile"] > li')).toHaveCount(6);
  await expect(
    built.locator(".mermaid-diagram-container").first(),
  ).toBeVisible();

  // A decision opens the section that explains it.
  await built.getByRole("link", { name: /You cannot peek/ }).click();
  await expect(page.locator("details#quiz")).toHaveAttribute("open");
  await page.goto("/projects/ravnary/");

  for (const id of ravnarySections) {
    await expect(page.locator(`details#${id}`)).toHaveCount(1);
    await expect(page.locator(`details#${id}`)).not.toHaveAttribute("open");
  }

  // Everything opened at once, on a phone: nothing may push the page sideways.
  await page.setViewportSize({ width: 390, height: 844 });
  await expectNoPageHorizontalOverflow(page);
  await page.locator("main details").evaluateAll((sections) => {
    for (const section of sections) (section as HTMLDetailsElement).open = true;
  });
  await expect(
    page.locator("main .mermaid-diagram-container").first(),
  ).toBeVisible();
  await expectNoPageHorizontalOverflow(page);
  expect(problems).toEqual([]);
});

for (const javaScriptEnabled of [true, false]) {
  test(`a link to a collapsed section shows it, JavaScript ${javaScriptEnabled ? "on" : "off"}`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled });
    const page = await context.newPage();
    await page.goto("/projects/ravnary/#publishing");

    await expect(
      page.getByRole("heading", { name: "Safe to interrupt, safe to race" }),
    ).toBeVisible();
    await context.close();
  });
}

test("a section the reader closed stays closed when loading ends", async ({
  page,
}) => {
  // Hold one image back so the load event comes after the reader's click.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  let holding = false;
  await page.route(/\.(avif|webp)$/, async (route) => {
    if (!holding) {
      holding = true;
      await held;
    }
    await route.continue();
  });

  await page.goto("/projects/ravnary/#publishing", { waitUntil: "commit" });
  const section = page.locator("details#publishing");
  await expect(section).toHaveAttribute("open");
  await section.locator("summary").click();
  await expect(section).not.toHaveAttribute("open");
  expect(await page.evaluate(() => document.readyState)).not.toBe("complete");

  release();
  await page.waitForLoadState("load");
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(resolve)),
  );
  await expect(section).not.toHaveAttribute("open");
});

test("collapsed sections have headings and are printed", async ({ page }) => {
  await page.goto("/projects/ravnary/");

  await expect(
    page.getByRole("heading", {
      level: 3,
      name: "The answer stays on the server",
    }),
  ).toBeVisible();
  const detail = page.getByRole("heading", {
    level: 4,
    name: "Safe to interrupt, safe to race",
    includeHidden: true,
  });
  await expect(detail).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(detail).toBeVisible();
});
