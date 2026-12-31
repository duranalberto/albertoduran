# albertoduran — Agent Instructions

> Canonical always-on guide for Antigravity, Claude Code, Codex CLI, and OpenCode.
> `CLAUDE.md` points here via `@AGENTS.md`. Detailed guides live under `docs/` (indexed in `docs/README.md`); on-demand skills live in `.agents/skills/` (symlinked at `.claude/skills`).

## Mission & Core Boundaries

- **Purpose:** Static-first personal portfolio, profile, and MDX journal for `albertoduran.com` (Astro 7, Tailwind CSS 4, DaisyUI 5, Cloudflare Workers Assets via `wrangler.json`).
- **Core layout:** `src/pages/` (file-based routes, `trailingSlash: "always"`), `src/layouts/`, `src/components/`, `src/content/processors/` (journal manifest), `src/mermaid/` (app-owned Mermaid render backend), `src/integrations/` (build guards), `src/runtime/` (progressive enhancement JS), `src/thejournal/` (MDX publications & vaults), `src/styles/`, `scripts/`.
- **Bloomwright boundary:** Dependency direction is strictly one-way (`albertoduran` → `bloomwright-mdx` → `bloomwright-ui`). Never introduce reverse or package → host-app imports. Both packages read no ambient env; `albertoduran` injects render pipelines, caches, and themes.

## Non-Negotiable Rules

1. **Do not edit journal articles in `src/thejournal/`:** Even when asked for a content change, make it in the private `albertoduran-journal` repo (see "Where Articles Are Edited" in `docs/content/THEJOURNAL_PUBLICATION_GUIDE.md`). The site's own files listed there change only when explicitly asked.
2. **Code fences over Astro component imports:** Inside MDX journal content, default to `mermaid`, `echart`, and `daisyui` code fences (`docs/components/MARKDOWN_MDX_CODE_FENCES.md`). Fall back to Astro component imports only for Astro's image pipeline, named slots, custom icons, or build-time ECharts option functions.
3. **Static-first & view transitions:** Keep `output: "static"` in `astro.config.mjs`. Avoid SSR assumptions. Prefer solutions that need no JavaScript. JavaScript is allowed when it improves the page and a working no-JavaScript version exists. Where none is possible, show a `<noscript>` notice that says what is missing and links to the closest alternative (`NoScriptNotice.astro`). Preserve Astro view transitions (`BaseLayout.astro`).
4. **Task sizing, TDD & verification:** Classify first (`Trivial` → direct check only; `Standard` → Red-Green-Refactor TDD via `tdd-workflow`; `Complex` → gated 4-Agent Pipeline via `dev-pipeline`). Pick the smallest meaningful check instead of the full suite (`docs/engineering/TESTING_STRATEGY.md`), state exact checks run, and never weaken or skip assertions to force a pass.
5. **Dependency guardrail:** Avoid adding new npm packages by default. If one seems required, explain why the current stack cannot handle it and document the tradeoff first.
6. **Code beats docs:** When docs and implementation disagree, verify from `package.json`, `astro.config.mjs`, `wrangler.json`, test configs, and source files. Treat `.agents/context/` as optional clone-local notes, never a portable source of truth.
7. **Git safety:** Follow Conventional Commits (enforced by `.git/hooks/commit-msg`) and `<type>/<kebab-slug>` branches. Never run destructive Git commands or force pushes without approval; stop and explain rebase/merge conflicts rather than resolving destructively.

## Environment & Commands

Native macOS Node 22 runtime pinned via `mise.toml` and `.nvmrc` (Linux Playwright E2E runs in GitHub Actions CI). Run all commands from the repo root:

```bash
npm run dev          # Astro dev server at localhost:4321 (dev:bg / dev:stop / dev:status)
npm run check        # Astro + TypeScript diagnostics (src + tests/e2e)
npm run lint         # ESLint (Astro + TypeScript)
npm test             # Vitest unit & integration tests
npm run build        # Production static build -> dist/ (+ postbuild check)
npm run build:test   # Deterministic build (Atlas + Mermaid local fixtures)
npm run preview      # Preview production build locally
npm run test:e2e     # build:test + bundle check + Playwright (non-@visual)
```

## Task → Doc Routing (Read Selectively)

Do **not** read `docs/` in bulk. Read only the guide matching your task:

| Read | When the task |
| :--- | :--- |
| `docs/README.md` | needs to find another guide or browse all living docs |
| `docs/engineering/PROJECT_CONTEXT.md` | changes routes, layouts, content manifest, or deployment config |
| `docs/engineering/TESTING_STRATEGY.md` | selects scoped verification gates or updates Vitest/Playwright tests |
| `docs/engineering/GIT_WORKFLOW.md` | handles release verification, branching, or PR expectations |
| `docs/engineering/DEV_ENVIRONMENT.md` | updates local Node/tooling or editor setup |
| `docs/engineering/ROADMAP.md` | checks planned features or upcoming integrations |
| `docs/components/UI_STYLE_GUIDE.md` | modifies components, DaisyUI styling, themes, or typography |
| `docs/components/MARKDOWN_MDX_CODE_FENCES.md` | changes Bloomwright fence extraction or MDX component authoring |
| `docs/components/MERMAID_RENDERING.md` | touches `src/mermaid/`, Mermaid caches, or diagram shell styling |
| `docs/components/ECHARTS_MDX_CHARTS.md` | works on `echart` code fences or ECharts option handling |
| `docs/content/THEJOURNAL_PUBLICATION_GUIDE.md` | publishes, revises, or restructures journal entries |
| `docs/content/PROJECT_PAGE_GUIDE.md` | adds or updates `/projects/<slug>/` showcase pages |
| `docs/ai/AI_SKILLS.md` | updates or audits project-local skills in `.agents/skills/` |

## Context Discipline

- Search selectively (`rg`/`fd`), batch reads, bound line ranges, and keep test output concise (`vitest run --reporter=dot`, Playwright `--reporter=line`).
- Never read whole: `node_modules/`, `dist/`, `.astro/`, `.pipeline/`, `coverage/`, `playwright-report/`, `test-results/`, `package-lock.json`, `src/assets/` media/fonts, or `.agents/context/archive/`.
- Activate project skills on demand: `mdx-blog-writer` (MDX drafting for the `albertoduran-journal` repo; never for editing `src/thejournal/` here) and `design-doc-mermaid` (Mermaid diagrams).
