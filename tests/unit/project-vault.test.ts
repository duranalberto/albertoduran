import type { EntryContext, VaultContext } from "@appTypes/content_context";
import { outlineProjectVault } from "@utils/project_vault";
import { describe, expect, it } from "vitest";

const entry = (id: string, readTime = 2) =>
  ({ id, title: id, order: 0, readTime }) as EntryContext;
const group = (id: string, items: VaultContext["items"]) => ({
  id,
  title: id,
  order: 0,
  index: entry(id),
  items,
});

describe("outlineProjectVault", () => {
  it("lists a flat vault without groups", () => {
    const outline = outlineProjectVault({
      ...group("v", [entry("v/a", 5)]),
      itemCount: 2,
    });

    expect(outline).toMatchObject({ groups: [], count: 2, readTime: 7 });
    expect(outline.entries.map(({ id }) => id)).toEqual(["v/a"]);
  });

  it("follows each section with the sections inside it, counting every page once", () => {
    const outline = outlineProjectVault({
      ...group("v", [
        entry("v/a"),
        group("v/s", [group("v/s/t", [entry("v/s/t/c")]), entry("v/s/b")]),
      ]),
      itemCount: 6,
    });

    expect(
      outline.groups.map(({ title, ancestors, entries }) => [
        title,
        ancestors,
        entries.map(({ id }) => id),
      ]),
    ).toEqual([
      ["v/s", [], ["v/s/b"]],
      ["v/s/t", ["v/s"], ["v/s/t/c"]],
    ]);
    expect(outline).toMatchObject({ count: 6, readTime: 12 });
  });
});
