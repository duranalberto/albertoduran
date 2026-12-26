import type { ProjectLanding, ProjectPageConfig } from "@appTypes/project";
import ProjectHero from "@components/projects/ProjectHero.astro";
import LandingFigure from "@components/projects/landing/LandingFigure.astro";
import NextStep from "@components/projects/landing/NextStep.astro";
import UnderTheHood from "@components/projects/landing/UnderTheHood.astro";
import { defineProjectPage } from "@data/project_page";
import { projectCatalog } from "@data/projects";
import ProjectLayout from "@layouts/ProjectLayout.astro";
import { openDetailsTarget } from "@runtime/elements/open-details-target";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it, vi } from "vitest";
import { render } from "./helpers/render";

const cover = projectCatalog.find(
  ({ href }) => href === "/projects/mlscraper/",
)!.image;
const figure = { kind: "image", image: cover, alt: "Shot" } as const;
const visual = { kind: "visual", visual: "mlscraper-alerts" } as never;
const feature = (title: string) => ({ title, body: "Body", figure: visual });
const landing: ProjectLanding = {
  promise: "The promise.",
  hero: figure,
  problem: { title: "The problem", body: "It costs time." },
  features: [feature("One"), feature("Two"), feature("Three")],
  steps: [1, 2, 3].map((n) => ({ title: `Step ${n}`, body: "Body" })),
  proof: [{ label: "Proof label", value: "42" }],
  tour: [feature("Four")],
  engineering: {
    body: "Engineering body.",
    decisions: [{ title: "A decision", body: "Why.", href: "#runtime" }],
  },
  accent: { light: "#111111", dark: "#eeeeee" },
};
const project = defineProjectPage("/projects/mlscraper/", {
  title: "Scraper",
  description: "Description text.",
  facts: [{ label: "Fact label", value: "Fact value" }],
  stack: [{ label: "Python", monogram: "Py" }],
  links: {
    liveUrl: "https://example.com/",
    githubUrl: "https://github.com/example/repo",
  },
  landing,
});
const request = new Request("https://albertoduran.com/projects/mlscraper/");
const slots = {
  default: "<p>slot content</p>",
  inside: "<p>inside slot</p>",
  diagram: "<p>diagram slot</p>",
};

// The layout needs Astro.site, which the shared container does not set.
const renderPage = async (page: ProjectPageConfig) =>
  (
    await AstroContainer.create({
      astroConfig: { site: "https://albertoduran.com" },
    })
  ).renderToString(ProjectLayout, {
    props: { project: page },
    slots,
    request,
  });

const positions = (html: string, needles: readonly string[]) =>
  needles.map((needle) => html.indexOf(needle));

describe("ProjectLayout", () => {
  it("keeps the pitch and the engineering open, above the collapsed detail", async () => {
    const html = await renderPage(project);
    const found = positions(html, [
      'id="project-title"',
      "Proof label",
      "The problem",
      "What it does",
      "How it works",
      "inside slot",
      "A look around",
      'id="built-with"',
      "Engineering body.",
      'data-tech-stack="tile"',
      "diagram slot",
      'href="#runtime"',
      "Under the hood",
      "slot content",
      'id="project-next-title"',
    ]);

    expect(found).not.toContain(-1);
    expect(found).toEqual([...found].sort((a, b) => a - b));
    expect(html).toContain("--project-accent: light-dark(#111111, #eeeeee)");
  });
});

describe("ProjectHero", () => {
  it("shows the promise and a primary first link, without the facts", async () => {
    const html = await render(ProjectHero, { props: { project } });

    expect(html).toContain("The promise.");
    expect(html).toContain('fetchpriority="high"');
    expect(html).toMatch(/<a[^>]*btn-primary[^>]*>[\s\S]*?Visit Scraper/);
    expect(html.match(/btn-primary/g)).toHaveLength(1);
    expect(html).toContain("Repository");
    expect(html).not.toContain("Fact value");
    expect(html).not.toContain("Description text.");
  });

  it("makes the repository primary when it is the only link", async () => {
    const html = await render(ProjectHero, {
      props: {
        project: { ...project, links: { githubUrl: "https://g.test/r" } },
      },
    });

    expect(html).toMatch(/<a[^>]*btn-primary[^>]*>[\s\S]*?Repository/);
  });
});

describe("NextStep", () => {
  const repo = { githubUrl: "https://g.test/r" };

  it.each([
    [
      "live site",
      { ...repo, liveUrl: "https://l.test/" },
      undefined,
      "See Scraper for yourself",
    ],
    ["article", repo, "/thejournal/a/", "Read how Scraper works"],
    ["repository", repo, undefined, "See the code behind Scraper"],
  ])(
    "promises what its first button gives: %s",
    async (_, links, journalHref, title) => {
      const html = await render(NextStep, {
        props: { project: { ...project, links }, journalHref },
      });

      expect(html).toContain(title);
    },
  );
});

describe("LandingFigure", () => {
  it.each([
    [undefined, true],
    [true, false],
  ])("shows the site address unless offSite is %s", async (offSite, shown) => {
    const html = await render(LandingFigure, {
      props: {
        figure: { ...figure, ...(offSite && { offSite }) },
        label: "Shot",
        sizes: "100vw",
        host: "example.com",
      },
    });

    expect(html.includes("example.com")).toBe(shown);
  });
});

describe("UnderTheHood", () => {
  it("is a closed details with its title and summary", async () => {
    const html = await render(UnderTheHood, {
      props: { id: "runtime", title: "Runtime", summary: "How it runs" },
      slots,
    });
    const details = html.match(/<details[^>]*>/)![0];

    expect(details).toContain('id="runtime"');
    expect(details).not.toMatch(/\sopen\b/);
    expect(html).toMatch(
      /<summary[\s\S]*Runtime[\s\S]*How it runs[\s\S]*<\/summary>/,
    );
    expect(html).toContain("slot content");
  });
});

describe("openDetailsTarget", () => {
  interface Node {
    open: boolean;
    parentElement: Node | null;
    closest(selector: string): Node | null;
    scrollIntoView(): void;
  }
  const node = (isDetails: boolean, parent: Node | null): Node => {
    const self: Node = {
      open: false,
      parentElement: parent,
      closest: () => (isDetails ? self : (parent?.closest("details") ?? null)),
      scrollIntoView: vi.fn(),
    };
    return self;
  };
  const doc = (ids: Record<string, Node>) =>
    ({
      getElementById: (id: string) => ids[id] ?? null,
    }) as unknown as Document;

  it("opens every ancestor details and scrolls to the target", () => {
    const outer = node(true, null);
    const inner = node(true, outer);
    const target = node(false, inner);

    openDetailsTarget("#a%20b", doc({ "a b": target }));

    expect([inner.open, outer.open]).toEqual([true, true]);
    expect(target.scrollIntoView).toHaveBeenCalledOnce();
  });

  it("opens the target itself when it is a details", () => {
    const target = node(true, null);
    openDetailsTarget("#x", doc({ x: target }));
    expect(target.open).toBe(true);
  });

  it.each(["", "#", "#missing", "#%E0%A4%A"])("ignores %j", (hash) => {
    expect(() => openDetailsTarget(hash, doc({}))).not.toThrow();
  });
});
