import {
  RAILS_KEY,
  readRailState,
  writeRailState,
} from "@runtime/elements/journal-rails";
import { describe, expect, it } from "vitest";

const holding = (value: string | null) => ({ getItem: () => value });
const open = { left: true, right: true };

describe("readRailState", () => {
  it.each([null, "", "not json", "null", "[]", '{"left":"no"}'])(
    "opens both rails for %j",
    (value) => {
      expect(readRailState(holding(value))).toEqual(open);
    },
  );

  it("opens both rails when storage is blocked", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readRailState(blocked)).toEqual(open);
  });
});

describe("writeRailState", () => {
  it("round-trips", () => {
    const saved = new Map<string, string>();
    const state = { left: false, right: true };
    writeRailState({ setItem: (key, value) => saved.set(key, value) }, state);
    expect(readRailState(holding(saved.get(RAILS_KEY) ?? null))).toEqual(state);
  });

  it("ignores blocked storage", () => {
    const blocked = {
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => writeRailState(blocked, open)).not.toThrow();
  });
});
