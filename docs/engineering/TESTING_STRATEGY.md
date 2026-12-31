# Testing Strategy

This project is static-first, content-heavy, and uses a small amount of browser JavaScript for progressive enhancement. The test suite focuses on the parts most likely to break production behavior: build-time content processing, the injected Mermaid render backend and content selection (the render engine's own internals are tested in `bloomwright-ui`), external Atlas data loading, generated routes, theme persistence, and journal navigation.

## Testing Pyramid

| Layer              | Tool                    | Purpose                                                                            |
| :----------------- | :---------------------- | :--------------------------------------------------------------------------------- |
| Static diagnostics | `npm run check`         | Astro and TypeScript diagnostics for `.astro`, content, and TS files.              |
| Unit and component | `npm test`              | Pure logic, mocked integrations and Astro components with Vitest.                  |
| Production E2E     | `npm run test:e2e`      | Builds in test mode, checks bundle budgets, serves `dist`, and runs Playwright.    |
| Visual             | `npm run test:visual`   | Screenshot comparison against local baselines (`test:visual:update` records them). |
| Coverage           | `npm run test:coverage` | Vitest coverage report for TypeScript logic.                                       |

`npm run lint` (ESLint, `eslint.config.mjs`) is required alongside `check`, `test`, and `test:e2e`.

## Test Mode

`build:test` sets deterministic fixture flags:

- `ALBERTODURAN_TEST_MODE=true` makes the Atlas content loader use local data instead of ESPN.
- `MERMAID_RENDERER_FIXTURE=true` makes Mermaid use local SVG fixtures instead of drawing in a headless Chromium.

Vitest syncs the content collections in test mode before the tests run (`tests/setup/content-store.ts`).

## Required Tests by Change Type

Run the smallest meaningful set of checks for the change. Do not run every test
suite just because tests exist. Full `npm test` plus `npm run test:e2e` is for
shared logic, routing, runtime behavior, layout changes, or release confidence,
not for every documentation or journal-content edit.

| Change type                                          | Required coverage                                                                                                                                                                                                                                                                                          |
| :--------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Documentation-only changes                           | No automated tests required unless the docs include generated examples or command output that should be validated.                                                                                                                                                                                         |
| Journal content-only changes under `src/thejournal/` | Content validation with `npm run check` or a focused build/route check when frontmatter, images, Mermaid, vault shape, or generated paths are affected. Avoid the full unit and E2E suites by default. Articles are edited in the `albertoduran-journal` repo; `npm run check:journal` flags direct edits. |
| Content manifest, journal routing, vault logic       | Vitest tests for manifest shape, required images, draft filtering, sorting, child inheritance, and previous/next links.                                                                                                                                                                                    |
| Mermaid rendering or SVG handling                    | Vitest tests for the render backend, Chromium setup, and the undrawn-diagram gate; Playwright check for rendered diagram shell behavior. Engine internals are tested in `bloomwright-ui`. Follow `docs/components/MERMAID_RENDERING.md` for cache version checks.                                          |
| Runtime browser behavior                             | Playwright tests against production preview.                                                                                                                                                                                                                                                               |
| External data loaders                                | Vitest tests with mocked `fetch`; no live network dependency in tests.                                                                                                                                                                                                                                     |
| Layout, navigation, or route changes                 | Playwright smoke coverage for affected routes and semantic navigation assertions.                                                                                                                                                                                                                          |

## Test Layout

| Directory          | Covers                                                                                                                          |
| :----------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| `tests/unit/`      | Journal schema and manifest, vault rules, routes, SEO files, data, loaders, scripts, build integrations and the diagram backend |
| `tests/component/` | Astro components rendered in isolation                                                                                          |
| `tests/e2e/`       | Smoke routes, journal and project pages, MDX components and diagrams, theme, no-JavaScript, contrast, SEO and visual snapshots  |
| `tests/setup/`     | Vitest global setup                                                                                                             |

The diagram backend tests use a fake browser and fake child processes. The render engine (sanitation, registry, asset emission, theming) is tested in `bloomwright-ui`.

## CI

`.github/workflows/quality.yml` runs on pull requests and pushes to `main`. The `Check and test` job runs:

1. `npm ci`
2. `npm run check`
3. `npm run lint`
4. `npm test`
5. `npx playwright install --with-deps chromium`
6. `npm run test:e2e`

The Playwright report is uploaded as an artifact when there is one.

The `Journal source` job runs `scripts/check-journal-source.mjs` on the pushed or proposed commits. See "Where Articles Are Edited" in `docs/content/THEJOURNAL_PUBLICATION_GUIDE.md`.

## Lighthouse Baseline

Measured 2026-12-25 with Lighthouse 13.9 on a production build served by
`astro preview`. Lighthouse is not a project dependency; run it with `npx`.

| Page                        | Performance (mobile / desktop) | Largest paint (mobile) | Accessibility |
| :-------------------------- | :----------------------------- | :--------------------- | :------------ |
| `/`                         | 100 / 100                      | 1.1 s                  | 100           |
| `/thejournal/ai_ops_agent/` | 97 / 100                       | 2.6 s                  | 100           |
| `/projects/ravnary/`        | 98 / 100                       | 2.3 s                  | 100           |

Accessibility must stay at 95 or above. Best practices and SEO score 100 on all
three pages.
