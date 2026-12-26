/**
 * Remembers which article rails the reader folded. The rails are native
 * <details>, so showing and hiding them works without this script.
 */
import { firstRun } from "@runtime/once";

export const RAILS_KEY = "journal-rails";

/** true = open. */
export type RailState = { left: boolean; right: boolean };

export function readRailState(storage: Pick<Storage, "getItem">): RailState {
  try {
    const saved = JSON.parse(storage.getItem(RAILS_KEY) ?? "null") as
      Partial<RailState> | null;
    return { left: saved?.left !== false, right: saved?.right !== false };
  } catch {
    return { left: true, right: true };
  }
}

export function writeRailState(
  storage: Pick<Storage, "setItem">,
  state: RailState,
): void {
  try {
    storage.setItem(RAILS_KEY, JSON.stringify(state));
  } catch {
    // Storage is blocked or full: the choice lasts for this page only.
  }
}

/** Reading window.localStorage itself throws when cookies are blocked. */
const browserStorage: Pick<Storage, "getItem" | "setItem"> = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

function applyRailState(page: Document): void {
  const state = readRailState(browserStorage);
  page
    .querySelectorAll<HTMLDetailsElement>("details[data-rail]")
    .forEach((rail) => {
      rail.open = state[rail.dataset["rail"] as keyof RailState];
    });
}

export function initJournalRails(): void {
  if (!firstRun("journal-rails")) return;

  // Fold the incoming page's rails before it is shown; folding them after the
  // swap would show them open for a moment. SidebarBase covers a full load.
  document.addEventListener("astro:before-swap", (event) => {
    applyRailState(event.newDocument);
  });
  // `toggle` does not bubble, so listen while it travels down.
  document.addEventListener(
    "toggle",
    (event) => {
      const rail = event.target;
      if (!(rail instanceof HTMLDetailsElement) || !rail.dataset["rail"]) return;
      writeRailState(browserStorage, {
        ...readRailState(browserStorage),
        [rail.dataset["rail"]]: rail.open,
      });
    },
    true,
  );
}
