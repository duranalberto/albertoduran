import { projectStack } from "@data/icons";
import { featuredProjects, projectCatalog } from "@data/projects";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("project page routing", () => {
  it("exposes eight unique project landing-page summaries", () => {
    expect(projectCatalog).toHaveLength(8);

    const routes = projectCatalog.map(({ href }) => href);
    expect(new Set(routes).size).toBe(8);
    expect(routes).toEqual([
      "/projects/ravnary/",
      "/projects/serverless-vod/",
      "/projects/pressroom/",
      "/projects/equilyze/",
      "/projects/mlscraper/",
      "/projects/sin-pluma/",
      "/projects/equity-valuation-engine/",
      "/projects/albertoduran/",
    ]);
  });

  it("features four catalog projects in a fixed order", () => {
    expect(featuredProjects.map(({ href }) => href)).toEqual([
      "/projects/ravnary/",
      "/projects/serverless-vod/",
      "/projects/sin-pluma/",
      "/projects/equity-valuation-engine/",
    ]);
  });

  it("gives every project media and a stack whose icons resolve", () => {
    for (const project of projectCatalog) {
      expect(project.media.length).toBeGreaterThan(0);
      for (const tech of project.stack) {
        if (tech.icon) {
          expect(projectStack[tech.icon]?.content, tech.label).toBeTruthy();
        } else {
          expect(tech.monogram, tech.label).toMatch(/^\w{1,2}$/);
        }
      }
    }
  });

  it("never shows a language's logo for a tool written in it", () => {
    const pages = "src/pages/projects";
    const sources = [
      "src/data/projects.ts",
      ...readdirSync(pages).map((file) => `${pages}/${file}`),
    ].map((file) => readFileSync(file, "utf8"));
    const entries = sources.flatMap((source) => [
      ...source.matchAll(/\{ label: "([^"]+)", icon: "(\w+)" \}/g),
    ]);
    expect(entries.length).toBeGreaterThan(50);

    // asyncio is part of Python itself.
    const owners: Record<string, string[]> = {
      python: ["Python", "asyncio"],
      ts: ["TypeScript"],
      js: ["JavaScript"],
      go: ["Go"],
      markdown: ["Markdown"],
    };
    const wrong = entries
      .filter(([, label, icon]) => owners[icon!]?.includes(label!) === false)
      .map(([, label, icon]) => `${label} shows the ${icon} logo`);
    expect(wrong).toEqual([]);
  });
});
