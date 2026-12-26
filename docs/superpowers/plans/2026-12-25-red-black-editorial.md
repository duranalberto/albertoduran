# Red-and-black Editorial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the site a red-and-black editorial identity, readable article pages and project pages that work as landing pages.

**Architecture:** Five phases, each its own branch and pull request, in order. Phase 1 fixes tokens and rules, Phase 2 upgrades dependencies, and Phases 3-5 redesign one surface each on top of them.

**Tech Stack:** Astro 7, Tailwind CSS 4, daisyUI 5, Vitest, Playwright, Node 22.

**Spec:** `docs/superpowers/specs/2026-12-25-red-black-editorial-design.md`

## Global Constraints

- Do not edit anything in `src/thejournal/`. Assets in `src/assets/thejournal/` are allowed.
- `output: "static"`; Astro view transitions keep working; no new npm packages.
- Every feature works with JavaScript off, or shows `NoScriptNotice`.
- Never invent metrics, claims or photo credits. New copy needs the owner's approval before merge.
- Text contrast is at least 4.5:1 in both themes; no text under 12px; touch targets are 44px at 390px wide.
- App code never changes `node_modules/bloomwright-*`.
- Conventional Commits, no `Co-Authored-By`. Read impeccable's `reference/craft-floor.md` before UI edits.
- Local e2e: `npm run build:test`, then `npx playwright test <file>`. If local browsers are unavailable, say so and rely on CI.

## Review Focus

1. A photo whose author is unknown: no credit line, no empty gap. (Task 7)
2. An article with no headings, or no vault: no empty rail, text still centred. (Task 6)
3. `localStorage` blocked: rails and theme still work. (Task 6)
4. System dark mode with JavaScript off: page, code blocks and diagrams stay readable. (Task 3)
5. A link to a heading inside a collapsed "Under the hood" section: it opens and scrolls there. (Task 8)

---

## Phase 1: `fix/design-foundations`

### Task 1: Tokens that take effect

**Files:** Modify `src/styles/themes/_daisyui-themes.css`, `src/styles/themes/_tailwind-theme.css`, `src/styles/global.css`. Test: `tests/e2e/theme.spec.ts`.

**Interfaces:** Produces utilities `text-brand-text`, `text-muted`, `text-subtle`, and variables `--duration-state: 200ms`, `--z-rail: 10`, `--z-dock: 30`, `--z-header: 50`.

- [ ] **Step 1: Failing test** `theme tokens resolve in both themes`: for `light` and `dark`, set `data-theme` and assert computed `--radius-selector` is `1rem`, and `--color-brand-text`, `--color-muted`, `--color-subtle` are non-empty.
- [ ] **Step 2:** Run `npm run build:test && npx playwright test tests/e2e/theme.spec.ts`. Expect FAIL: `0.5rem`.
- [ ] **Step 3:** Move `--radius-*`, `--size-*`, `--border`, `--depth`, `--noise` from `@theme` into both daisyUI theme blocks. Add the three colour tokens with the spec's values and register them through `@theme inline`. Delete the unused `--shadow-lg-opacity`. Point `--font-reading` at Inter.
- [ ] **Step 4:** Add `select`, `stat`, `status` to the `include:` list in `global.css`. In `src/components/ui/mdx/VideoPlayer.astro` replace `rounded-btn` with `rounded-field`.
- [ ] **Step 5:** Rerun Step 2; expect PASS. Check badges and toggles by eye: 1rem selectors are rounder than what shipped. If that looks wrong, set both the token and the test to `0.5rem`.
- [ ] **Step 6:** Commit `fix(theme): move shape tokens into the daisyui themes`.

### Task 2: Contrast, focus and targets

**Files:** Modify the 33 `.astro` files matching `rg -l 'text-primary\b' src --glob '*.astro'`, the 12 CSS uses of `color: var(--color-primary)` in `src/styles`, `src/styles/thejournal/article/_typography.css`, `astro.config.mjs`, `AlbertoDuran.astro`, `Footer.astro`, `JournalCard.astro`, `SocialTire.astro`, `Pagination.astro`, `ThemeToggle.astro`. Create `tests/e2e/contrast.spec.ts`, `tests/e2e/support/contrast.ts`.

**Interfaces:** Produces `contrastFailures(page: Page): Promise<{ text: string; ratio: number; needed: number }[]>`. It ignores `aria-hidden` nodes and `.ui-panel` descendants (owned by bloomwright-ui).

- [ ] **Step 1: Failing test** for `/`, `/profile/`, `/projects/`, `/projects/ravnary/`, `/thejournal/`, `/thejournal/ai_ops_agent/` in each theme: `expect(await contrastFailures(page)).toEqual([])`.
- [ ] **Step 2: Failing test** `logo shows keyboard focus`: Tab to the header logo; computed `outline-style` is not `none`.
- [ ] **Step 3:** Run both; expect FAIL with red text and light code listed.
- [ ] **Step 4:** Use `text-brand-text` wherever red is text; leave fills, borders and icons on `primary`. Hero eyebrows become `text-subtle`, per the spec's red rule. Replace `text-base-content/NN` with `text-muted` (70 and above) or `text-subtle` (below 70). Raise text under 12px to `text-xs`.
- [ ] **Step 5:** Inline code: `color: var(--color-base-content)` on `var(--color-base-200)`. Shiki light theme: `github-light-high-contrast`.
- [ ] **Step 6:** Replace the logo's `focus-visible:outline-none` with a 2px `brand-text` outline, offset 4px. Give the theme toggle, carousel dots and footer links a 44px hit area under `md`.
- [ ] **Step 7:** Change the footer `h6` elements to `h2` with unchanged styling. Remove `aria-hidden` from the eyebrow wrapper in `PageHero.astro` and put it on the line only.
- [ ] **Step 8:** Align the desktop navbar logo with the content edge (it sits 20-25px left on `/profile/`, `/projects/` and `/thejournal/`). In `ProjectsCatalog.astro`, `ProjectCard.astro` and `ArrowLink.astro`, animate the arrow with `transform` instead of `gap`, so hovering never changes the link's width.
- [ ] **Step 9:** Rerun, plus `npm test`; expect PASS. Commit `fix(a11y): meet aa contrast and restore logo focus`.

### Task 3: JavaScript rule and no-JS gaps

**Files:** Create `src/components/ui/primitive/NoScriptNotice.astro`, `src/styles/base/_no-js-dark.css`, `tests/e2e/no-js.spec.ts`. Modify `BaseLayout.astro`, `_daisyui-themes.css`, `VideoPlayer.astro`, `_project-media.css`, `AGENTS.md`, `docs/engineering/PROJECT_CONTEXT.md`, `docs/engineering/GIT_WORKFLOW.md`, `docs/ai/AI_PROTOCOL.md`.

**Interfaces:** Produces `NoScriptNotice` with props `{ message: string; href?: string; linkLabel?: string }`, rendering `<noscript>` around a daisyUI `alert`.

- [ ] **Step 1: Failing tests** with `javaScriptEnabled: false`:
  - `system dark mode is respected`: `colorScheme: "dark"`, home body background equals dark `base-100`.
  - `diagrams and code stay readable in dark`: on `/projects/ravnary/`, code text on its background is at least 4.5:1 and the diagram container background is light.
  - `video offers a direct link`: `/projects/serverless-vod/` shows a link whose `href` is the stream URL.
  - `every project image is reachable`: on `/projects/`, slides after the first are visible after scrolling the strip.
- [ ] **Step 2:** Run; expect all four to FAIL.
- [ ] **Step 3:** Remove `data-theme="light"` from `<html>`; set `default: true` on `light` and `prefersdark: true` on `dark`. The inline script still sets `data-theme` when JavaScript runs.
- [ ] **Step 4:** `_no-js-dark.css`: under `@media (prefers-color-scheme: dark)` and `html:not([data-theme])`, repeat the package's dark `.mockup-code` rules and give diagram containers a light surface, since their SVGs switch on `[data-theme="dark"]`.
- [ ] **Step 5:** Under `.no-js`, make project media a horizontal scroll-snap strip. Hide the heading copy-link buttons, which do nothing without JavaScript. Add the notice to `VideoPlayer`: "This player needs JavaScript. You can open the stream directly."
- [ ] **Step 6:** Replace the JavaScript rule in the four docs with the spec's wording.
- [ ] **Step 7:** Rerun with `theme.spec.ts`; expect PASS. Commit `feat(no-js): respect system dark mode and add script notices`.

### Task 4: CI on main

- [ ] **Step 1:** In `.github/workflows/quality.yml` change push branches to `main`.
- [ ] **Step 2:** Confirm no other workflow names `master`: `rg -n 'master|dev$' .github`. Commit `ci: run quality checks on main`.

---

## Phase 2: `chore/upgrade-dependencies`

### Task 5: Upgrade in four commits

**Files:** `package.json`, `package-lock.json`, `astro.config.mjs` if a deprecation requires it.

- [ ] **Step 1:** Baseline: `npm run check && npm run lint && npm test && npm run build`. Save `dist/thejournal` outside the repo for comparison.
- [ ] **Step 2:** eslint 10.17.0, typescript-eslint 8.77.0, eslint-plugin-astro 3.2.3, globals 17.15.1. Run `lint`, `check`. Commit `chore(deps): update lint tooling`.
- [ ] **Step 3:** vite 8.4.6. Run `build:test`. Commit `chore(deps): update vite`.
- [ ] **Step 4:** Together: astro 7.5.3, @astrojs/mdx 8.2.1, @astrojs/markdown-satteri 0.5.1, satteri `^0.11.7` (not 0.12). Keep `overrides`. Rename `headingAttributes` to `attributes` if the build warns. Run `check`, `test`, `test:e2e`, then `npm run build` and diff `dist/thejournal` text against the baseline. Expected differences: asset hashes, and text after colons such as `16:9` that used to vanish. Anything else stops the task. Commit `chore(deps): update astro and markdown pipeline`.
- [ ] **Step 5:** tailwindcss and @tailwindcss/vite 4.3.5, daisyui 5.8.3, vitest pair 5.1.2, @playwright/test 1.66.1, sharp 0.35.6, @types/node `^22`, prettier 3.10.3. Do not run `format`. Remove the stale `esbuild@0.28.2` entry from `allowScripts`. Run `test`, `test:e2e`, `test:visual`. Commit `chore(deps): update styling and test tooling`.
- [ ] **Step 6:** Run `npm audit`; put what remains in the pull request. Do not use `--force`.

---

## Phase 3: `feat/journal-reading-layout`

### Task 6: Fixed centre column and quiet rails

**Files:** Modify `src/pages/thejournal/[...slug].astro`, `src/styles/thejournal/article/_layout.css`, `_header.css`, `_nav.css`, `SidebarBase.astro`, `OnThisPage.astro`, `VaultExplorer.astro`, `Article.astro`, `Pagination.astro`, `PublicationHeader.astro`. Create `src/runtime/elements/journal-rails.ts`, `tests/unit/journal-rails.test.ts`. Test: `tests/e2e/journal.spec.ts`.

**Interfaces:** Produces `--breakpoint-rails: 86rem`, `--prose-width: 45rem`, `--rail-width: 15rem`, and

```ts
export const RAILS_KEY = "journal-rails";
export type RailState = { left: boolean; right: boolean }; // true = open
export function readRailState(storage: Pick<Storage, "getItem">): RailState;
export function writeRailState(storage: Pick<Storage, "setItem">, state: RailState): void;
```

- [ ] **Step 1: Failing unit tests:** no value, invalid JSON, or a throwing `getItem` returns `{ left: true, right: true }`; `{"left":false,"right":true}` round-trips; a throwing `setItem` does not throw.
- [ ] **Step 2: Failing e2e tests** (replace the existing 1536px sidebar test):
  - At 1440x900 on `/thejournal/equity_valuation_engine/dcf_and_reverse_dcf/`: both rails visible, dock hidden, prose 720px wide (±1), first paragraph top under 900.
  - Closing either rail changes neither the prose nor the image bounding box, and the rail title stays visible.
  - Reload keeps the closed rail closed; client-side navigation does too.
  - At 1280px: rails hidden, dock visible. At 390px: no horizontal overflow.
  - An entry without a vault: prose centre equals viewport centre (±8px). An entry without headings: no right rail and no "On this page" dock button.
- [ ] **Step 3:** Run; expect FAIL.
- [ ] **Step 4:** From `rails` up, lay the shell out as `grid-template-columns: minmax(0,1fr) var(--prose-width) minmax(0,1fr)` with a 3rem gap; the left rail aligns to the end of its column, the right rail to the start. The centre is always column 2.
- [ ] **Step 5:** Rebuild `SidebarBase` as `<details open data-rail={side}>`: title row with chevron, hairline below, no border, shadow, badge, width animation or `will-change`. The title is a `<span>`. Delete the `:has(details:not([open]))`, `--sidebar-width` and `.content-container` rules.
- [ ] **Step 6:** Set the article, header and pagination to `--prose-width`. Header image: 16:9, then 21:9 from `md`; `sizes="(min-width: 768px) 720px, 100vw"`, `widths={[480, 720, 1080, 1440]}`. Remove `contain-paint`.
- [ ] **Step 7:** Implement `journal-rails.ts`: apply state on `astro:page-load`, save on the `toggle` event.
- [ ] **Step 8:** Run `npm test` and the journal e2e; expect PASS. Review one chart-heavy, one table-heavy and one plain article in both themes. Commit `feat(journal): centre the reading column and simplify rails`.

### Task 7: Photo credits

**Files:** Create `src/data/image_credits.ts`, `src/components/thejournal/article/ImageCredit.astro`, `tests/unit/image-credits.test.ts`, `tests/component/image-credit.test.ts`. Modify `PublicationHeader.astro`, `docs/content/THEJOURNAL_PUBLICATION_GUIDE.md`.

**Interfaces:**

```ts
export type ImageCredit =
  | { status: "verified"; author: string; authorUrl: string; source: string; sourceUrl: string }
  | { status: "own" }
  | { status: "unknown" };
export const stockCredits: Record<string, ImageCredit>; // key: "01.avif"
export function findImageCredit(image: ImageMetadata): ImageCredit; // match by .src, else "unknown"
```

- [ ] **Step 1: Failing tests:** every file in `src/assets/thejournal/stock/` has a register key and there are no extra keys; verified URLs start with `https://`; an image outside the folder returns `unknown`. Component: verified renders both links and "Photo by"; own renders "Photo by Alberto Duran"; unknown renders an empty string.
- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Fill the register with all 18 files as `unknown`. Build the lookup with an eager `import.meta.glob` of the folder.
- [ ] **Step 4:** Wrap the header image in `<figure>` and render the credit as a `<figcaption>`: `text-xs text-subtle`, right-aligned, 0.5rem above. No figcaption for `unknown`.
- [ ] **Step 5:** Document that a new stock image needs a verified credit. Run tests; expect PASS. Commit `feat(journal): credit header photos`.
- [ ] **Step 6: Owner:** send photo page links for the 18 files. Add them in a follow-up commit; do not block the merge.

---

## Phase 4: `feat/project-landing-pages`

### Task 8: Landing components

**Files:** Create in `src/components/projects/landing/`: `ProblemSection.astro`, `FeatureRow.astro`, `HowItWorks.astro`, `ProofStrip.astro`, `UnderTheHood.astro`, `NextStep.astro`; also `src/components/ui/display/Stripe.astro`, `src/runtime/elements/open-details-target.ts`, `tests/component/project-landing.test.ts`. Modify `src/types/project.ts`, `src/data/project_page.ts`, `ProjectHero.astro`, `ProjectLayout.astro`.

**Interfaces:** `ProjectPageConfig` gains optional `landing?: ProjectLanding`. Pages without it render as today.

```ts
export type ProjectFigure =
  | { kind: "image"; image: ImageMetadata; alt: string }
  | { kind: "visual"; visual: ProjectVisualId };
export interface ProjectLanding {
  promise: string;                       // max 120 characters
  hero: ProjectFigure;
  problem: { title: string; body: string };
  features: readonly [ProjectFeature, ProjectFeature, ProjectFeature];
  steps: readonly { title: string; body: string }[]; // 3 to 5
  proof: readonly ProjectFact[];         // 1 to 3
  accent?: { light: string; dark: string };
}
export interface ProjectFeature { title: string; body: string; figure: ProjectFigure }
```

`UnderTheHood` takes `{ id: string; title: string; summary: string }` and a slot, and renders a closed `<details>`.

- [ ] **Step 1: Failing tests:** `defineProjectPage` throws when the promise exceeds 120 characters, steps are outside 3-5, or proof is outside 1-3. Rendered layout order is hero, problem, features, steps, proof, slot, next. `UnderTheHood` has no `open` attribute and shows its summary.
- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Implement. Features alternate image side from `lg`. Steps and proof use 48px numerals in `var(--project-accent, var(--color-brand-text))`. With `landing`, the hero drops facts and stack, which move to the first "Under the hood" block, and its first link becomes a filled primary button.
- [ ] **Step 4:** `open-details-target.ts` opens any `<details>` containing `location.hash` on load and `hashchange`. Without JavaScript, current browsers open the section when the target is inside it; confirm this in Task 9's no-JS test and record any browser that does not.
- [ ] **Step 5:** `Stripe`: three 6px bars, red, base-content, red, `aria-hidden`. Used by `NextStep` and the home hero only.
- [ ] **Step 6:** Run; expect PASS. Commit `feat(projects): add landing page components`.

### Task 9: Ravnary pilot

**Files:** Modify `src/pages/projects/ravnary.astro`, `tests/e2e/projects.spec.ts`.

- [ ] **Step 1:** Put the drafted copy for all seven parts in the pull request, each line tied to the existing sentence it came from. **Owner approves it before Step 3.**
- [ ] **Step 2: Failing e2e tests:** at 1440x900 the promise, primary button and product image are inside the first viewport; page height with details closed is under 7,000px (15,000px today); no text outside "Under the hood" contains `DynamoDB`, `IAM`, `CDK`, `SSR` or `GetItem`; `/projects/ravnary/#publishing` opens its section, with and without JavaScript; all existing section ids still exist.
- [ ] **Step 3:** Fill `landing`: hero `ravnary_home.png`, features from `ravnary_card.png`, `ravnary_quiz_explanation.png` and `ravnary_path.png`. Move today's sections, unchanged, into `UnderTheHood` blocks with the same ids.
- [ ] **Step 4:** Run; expect PASS. Screenshot at 1440 and 390 in both themes. Commit `feat(projects): turn ravnary into a landing page`.
- [ ] **Step 5: Owner gate:** Ravnary's design is approved before Task 10 starts.

### Task 10: The other seven

**Order:** serverless-vod, sin-pluma, albertoduran, equilyze, pressroom, equity-valuation-engine, mlscraper. One commit each: `feat(projects): turn <slug> into a landing page`.

- [ ] **Step 1:** For each, repeat Task 9 Steps 1-4 with the same first-viewport, id and closed-details assertions, and a jargon list taken from that page's `stack` labels.
- [ ] **Step 2:** Figures: serverless-vod uses `vod_catalog.png`, `streamvault_home.png`, `streamvault_video.png`; sin-pluma uses `sinpluma_01`, `03`, `06`; albertoduran uses its three shots in `src/assets/projects/`; the last four use their catalog visuals.
- [ ] **Step 3:** Move the repeated Mermaid `classDef` colours into `src/data/diagram_palette.ts` as `export const DIAGRAM_CLASSES: string`, and use it in all eight pages. Diagram output must not change.
- [ ] **Step 4:** Once all eight have it, make `landing` required, delete `OutcomeBanner` and unused hero branches, and update `docs/content/PROJECT_PAGE_GUIDE.md`. Run `check`, `test`, `test:e2e`. Commit `refactor(projects): require the landing structure`.

---

## Phase 5: `feat/editorial-home`

### Task 11: Home page

**Files:** Modify `src/pages/index.astro`, `IndexHero.astro`, `IndexHeroPanel.astro`, `_hero-panel.css`, `ProfileView.astro`, `AtlasStats.astro`, `Footer.astro`, `tests/e2e/home.spec.ts`. Delete `Quote.astro`, plus `StripBackground.astro` with its CSS and test if `rg` shows no other use.

- [ ] **Step 1: Failing e2e tests:** hero panel items have opacity 1 at `DOMContentLoaded` and no running animations; the panel is visible at 390px (replaces the "waits for wide desktop" test); section order is projects, publications, profile; no `main` element has a `backdrop-filter` other than media controls.
- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Delete the hero panel keyframes, delays and pulse; use a static daisyUI `status` dot. Stack the panel under the text below `xl`, interests in two columns. Add `Stripe` above it.
- [ ] **Step 4:** Reorder the sections. Rebuild `ProfileView` as one `bg-base-200` band with a standard `SectionHeader`. Replace `GlassPanel` in `AtlasStats` with a `border-base-300` surface and its metric rows with daisyUI `stat`. Import the existing `atlas-schedule.ts` and delete the inline copy.
- [ ] **Step 5:** Replace the footer filler with the approved positioning line. **Owner approves the wording.**
- [ ] **Step 6:** Run; expect PASS. Commit `feat(home): adopt the editorial layout`.

### Task 12: Close out

- [ ] **Step 1:** Update `docs/components/UI_STYLE_GUIDE.md` with the spec's visual rules; remove its glass section.
- [ ] **Step 2:** Run `/impeccable document` to record `DESIGN.md`, then rerun `/impeccable critique` and `/impeccable audit`. Targets: heuristics at least 26/32, audit at least 16/20, each project page at least 8/10.
- [ ] **Step 3:** Run Lighthouse on `/`, one article and `/projects/ravnary/` against `npm run preview`. Accessibility at least 95; record performance as the baseline.
- [ ] **Step 4:** Run `npm run test:visual:update`, review every changed snapshot, and commit `docs: record the editorial design system`.
