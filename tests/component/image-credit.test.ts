import ImageCredit from "@components/thejournal/article/ImageCredit.astro";
import { describe, expect, it } from "vitest";
import { render } from "./helpers/render";

describe("ImageCredit", () => {
  it("links the photographer and the source", async () => {
    const html = await render(ImageCredit, {
      props: {
        credit: {
          status: "verified",
          author: "Ada Example",
          authorUrl: "https://example.com/ada",
          source: "Unsplash",
          sourceUrl: "https://example.com/photo",
        },
      },
    });
    const text = html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");

    expect(text.trim()).toBe("Photo by Ada Example on Unsplash");
    expect(html).toContain('href="https://example.com/ada"');
    expect(html).toContain('href="https://example.com/photo"');
  });

  it("names the owner on their own photos", async () => {
    const html = await render(ImageCredit, {
      props: { credit: { status: "own" } },
    });
    expect(html).toContain("Photo by Alberto Duran");
  });

  it("renders nothing for an unknown photographer", async () => {
    const html = await render(ImageCredit, {
      props: { credit: { status: "unknown" } },
    });
    expect(html.trim()).toBe("");
  });
});
