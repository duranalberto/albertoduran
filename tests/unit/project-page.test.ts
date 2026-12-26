import type { ProjectFact, ProjectLanding } from "@appTypes/project";
import {
  assertProjectJournalLink,
  buildSiteManifest,
  defineProjectPage,
} from "@data/project_page";
import { projectCatalog } from "@data/projects";
import { describe, expect, it } from "vitest";

const fact = (label: string): ProjectFact => ({ label, value: label });
const mlscraper = projectCatalog.find(
  ({ href }) => href === "/projects/mlscraper/",
)!;

const figure = { kind: "visual", visual: "mlscraper-alerts" } as never;
const feature = { title: "t", body: "b", figure };
const step = { title: "s", body: "b" };
const landing = (over: Record<string, unknown> = {}): ProjectLanding =>
  ({
    promise: "p".repeat(120),
    hero: figure,
    problem: { title: "t", body: "b" },
    features: [feature, feature, feature],
    steps: [step, step, step],
    proof: [fact("a")],
    ...over,
  }) as ProjectLanding;

describe("defineProjectPage", () => {
  it("takes the title, cover image and alt text from the catalog", () => {
    const page = defineProjectPage("/projects/mlscraper/", {
      description: "Page description.",
      landing: landing(),
    });

    expect(page.title).toBe(mlscraper.title);
    expect(page.image).toBe(mlscraper.image);
    expect(page.imageAlt).toBe(mlscraper.imageAlt);
    expect(page.description).toBe("Page description.");
  });

  it("lets the page override the title only", () => {
    const page = defineProjectPage("/projects/mlscraper/", {
      title: "Short name",
      description: "d",
      landing: landing(),
    });

    expect(page.title).toBe("Short name");
    expect(page.image).toBe(mlscraper.image);
  });

  it("rejects a route that is not in the catalog", () => {
    expect(() =>
      defineProjectPage("/projects/missing/" as "/projects/mlscraper/", {
        description: "d",
        landing: landing(),
      }),
    ).toThrow("/projects/missing/ is not in projectCatalog.");
  });

  it("rejects more than four hero facts", () => {
    const facts = [fact("a"), fact("b"), fact("c"), fact("d"), fact("e")];

    expect(() =>
      defineProjectPage("/projects/mlscraper/", {
        description: "d",
        landing: landing(),
        facts: facts as unknown as readonly [],
      }),
    ).toThrow("has 5 hero facts. Project pages support at most 4 facts.");
  });
});

describe("defineProjectPage landing", () => {
  const define = (over?: Record<string, unknown>) =>
    defineProjectPage("/projects/mlscraper/", {
      description: "d",
      landing: landing(over),
    });

  it("accepts the limits", () => {
    expect(define().landing.promise).toHaveLength(120);
    expect(() =>
      define({
        steps: Array(5).fill(step),
        proof: [fact("a"), fact("b"), fact("c")],
      }),
    ).not.toThrow();
  });

  it("rejects a promise over 120 characters", () => {
    expect(() => define({ promise: "p".repeat(121) })).toThrow(
      /^\[projects\] .*promise.*121.*120/,
    );
  });

  it.each([2, 6])("rejects %i steps", (count) => {
    expect(() => define({ steps: Array(count).fill(step) })).toThrow(
      /^\[projects\] .*3 to 5 steps/,
    );
  });

  it.each([0, 4])("rejects %i proof facts", (count) => {
    expect(() => define({ proof: Array(count).fill(fact("a")) })).toThrow(
      /^\[projects\] .*1 to 3 proof/,
    );
  });
});

describe("assertProjectJournalLink", () => {
  it("accepts standalone publications and vault roots", () => {
    expect(() =>
      assertProjectJournalLink({ id: "post", vaultId: "" }, "P"),
    ).not.toThrow();
    expect(() =>
      assertProjectJournalLink({ id: "vault", vaultId: "vault" }, "P"),
    ).not.toThrow();
  });

  it("rejects a vault child", () => {
    expect(() =>
      assertProjectJournalLink({ id: "vault/child", vaultId: "vault" }, "P"),
    ).toThrow('"P" references Journal child entry "vault/child".');
  });
});

describe("buildSiteManifest", () => {
  it("uses the title as label and page title", () => {
    expect(buildSiteManifest({ title: "T", description: "D" })).toEqual({
      label: "T",
      pageTitle: "T",
      description: "D",
    });
  });
});
