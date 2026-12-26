/**
 * open-details-target.ts
 *
 * A link to a collapsed section, or to anything inside one, opens it first.
 */
import { firstRun } from "@runtime/once";

export function openDetailsTarget(
  hash: string,
  root: Document = document,
): void {
  let id: string;
  try {
    id = decodeURIComponent(hash.replace(/^#/, ""));
  } catch {
    return;
  }

  const target = id ? root.getElementById(id) : null;
  let details = target?.closest("details");
  if (!target || !details) return;

  while (details) {
    details.open = true;
    details = details.parentElement?.closest("details");
  }
  target.scrollIntoView();
}

/**
 * Opens the target once per visit to a page. Astro fires `astro:page-load` on
 * the first window load too, by which time the reader may have moved on.
 */
export function init(): void {
  const run = () => openDetailsTarget(location.hash);
  if (!firstRun("open-details-target")) return;

  run();
  document.addEventListener("astro:after-swap", () => {
    document.addEventListener("astro:page-load", run, { once: true });
  });
  window.addEventListener("hashchange", run);
  // The router follows same-page links with pushState, which fires no
  // hashchange. Opening here also covers a second click on the same link.
  document.addEventListener("click", (event) => {
    const link =
      event.target instanceof Element ? event.target.closest("a") : null;
    if (link?.hash && link.pathname === location.pathname) {
      openDetailsTarget(link.hash);
    }
  });
}
