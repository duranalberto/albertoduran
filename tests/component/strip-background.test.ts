import StripBackground from "@components/ui/display/StripBackground.astro";
import { describe, expect, it } from "vitest";
import { render } from "./helpers/render";

describe("StripBackground", () => {
  it("renders identical markup on every build", async () => {
    expect(await render(StripBackground)).toBe(await render(StripBackground));
  });

  it("defines the logo pattern once and fills both lanes with it", async () => {
    const html = await render(StripBackground);
    const ids = [...html.matchAll(/<pattern[^>]*\bid="([^"]+)"/g)].map(
      (match) => match[1],
    );

    expect(ids).toHaveLength(1);
    expect(html.split(`fill="url(#${ids[0]})"`)).toHaveLength(3);
  });
});
