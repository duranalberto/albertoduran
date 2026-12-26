import { findImageCredit, stockCredits } from "@data/image_credits";
import type { ImageMetadata } from "astro";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const stockFolder = join(process.cwd(), "src/assets/thejournal/stock");
const files = readdirSync(stockFolder).filter((name) => !name.startsWith("."));

describe("stock photo credits", () => {
  it("lists every stock file and nothing else", () => {
    expect(Object.keys(stockCredits).sort()).toEqual(files.sort());
  });

  it("links verified credits over https", () => {
    for (const credit of Object.values(stockCredits)) {
      if (credit.status !== "verified") continue;
      expect(credit.authorUrl).toMatch(/^https:\/\//);
      expect(credit.sourceUrl).toMatch(/^https:\/\//);
      expect(credit.author.trim()).not.toBe("");
    }
  });
});

describe("findImageCredit", () => {
  it("finds the credit of an imported stock photo", async () => {
    const { default: image } = (await import(
      "@assets/thejournal/stock/01.avif"
    )) as { default: ImageMetadata };
    expect(findImageCredit(image)).toBe(stockCredits["01.avif"]);
  });

  it("treats any other image as unknown", () => {
    const image: ImageMetadata = {
      src: "/elsewhere.png",
      width: 1,
      height: 1,
      format: "png",
    };
    expect(findImageCredit(image)).toEqual({ status: "unknown" });
  });
});
