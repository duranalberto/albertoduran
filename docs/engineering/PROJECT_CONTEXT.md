# albertoduran Project Context

This repository is a static-first Astro publishing site for albertoduran.com. It combines a personal portfolio, profile pages, and a long-form MDX journal with directory-driven vault navigation.

## Goals

- Static HTML with strong SEO and performance.
- Smooth internal navigation with Astro view transitions, without becoming a single-page app.
- Standalone publications and nested journal vaults, driven by the directory layout.
- Content and generated routes validated at build time.

The rules for JavaScript, dependencies and editing are in [`AGENTS.md`](../../AGENTS.md).

## Tech Stack

| Area              | Implementation                                                            |
| :---------------- | :------------------------------------------------------------------------ |
| Framework         | Astro 7, `output: "static"`                                               |
| Content           | Astro content collections and MDX                                         |
| Styling           | Tailwind CSS 4 and DaisyUI 5                                              |
| Diagrams & charts | `bloomwright-mdx` fence extraction and `bloomwright-ui` themed static SVG |
| Tests             | Astro Check, ESLint, Vitest, and Playwright                               |
| Hosting           | Cloudflare Workers Static Assets, configured in `wrangler.json`           |

## Project Structure

```text
albertoduran/
├─ .agents/                 # Project-local AI skills and local context
├─ .github/workflows/       # Quality workflow
├─ docs/                    # Project documentation
├─ public/                  # Static files and headers
├─ scripts/                 # Build, journal and font checks and helpers
├─ src/
│  ├─ assets/               # Images, icons and fonts
│  ├─ components/           # Astro components by feature area
│  ├─ content/              # Journal schema, links and manifest processors
│  ├─ data/                 # Site, profile, project and icon data
│  ├─ integrations/         # Build guards: keep-alive, pending work, diagram gate
│  ├─ layouts/              # Shared Astro layouts
│  ├─ mermaid/              # Diagram drawing in a headless Chromium
│  ├─ pages/                # File-based routes
│  ├─ runtime/              # Browser-side progressive enhancement
│  ├─ styles/               # Global CSS, themes, utilities and page styles
│  ├─ thejournal/           # Published MDX articles and vaults
│  ├─ types/                # Shared TypeScript types
│  └─ utils/                # Shared helpers
├─ tests/                   # unit, component, e2e and setup
├─ astro.config.mjs
└─ wrangler.json
```

## Architecture

### Static-First Rendering

All routes are static pages. The build processes content, draws diagrams, optimizes images and compresses HTML.

Client-side scripts load only where they improve a page:

- `src/runtime/managers/theme_manager.ts` keeps the light/dark theme in sync.
- `src/runtime/elements/` enhances article navigation and rails, project media, video and folded sections.
- `bloomwright-ui/runtime/mermaid-diagram-shell` and `echart-shell` handle diagram expansion, theme assets and interactive charts.

The Atlas schedule loader and components are parked: the data collection is defined, but no page renders the schedule.

### Diagrams

`bloomwright-ui` owns the render pipeline. The app injects the render backend in `src/mermaid/`, which draws diagrams in a headless Chromium during the build, and `src/integrations/` fails the build when a diagram is missing or the build stalls. Read [Mermaid Rendering](../components/MERMAID_RENDERING.md) before changing the pipeline, theme output, diagram shell or diagram styles.

### View Transitions

`BaseLayout.astro` owns the document shell, view-transition setup, theme bootstrap and runtime imports.

## Routes

Routing is file-based, in `src/pages/`, with `trailingSlash: "always"`.

| Route                         | File                              | Description                                         |
| :---------------------------- | :-------------------------------- | :-------------------------------------------------- |
| `/`                           | `index.astro`                     | Home                                                |
| `/profile/`                   | `profile.astro`                   | Professional profile                                |
| `/projects/`                  | `projects/index.astro`            | Projects index                                      |
| `/projects/<slug>/`           | `projects/<slug>.astro`           | Hand-authored project landing pages                 |
| `/thejournal/`                | `thejournal.astro`                | Journal index                                       |
| `/thejournal/[...slug]/`      | `thejournal/[...slug].astro`      | Standalone articles, vault roots and vault articles |
| `/thejournal/rss.xml`         | `thejournal/rss.xml.ts`           | Journal RSS feed                                    |
| `/404.html`                   | `404.astro`                       | Not-found page                                      |
| `/sitemap.xml`, `/robots.txt` | `sitemap.xml.ts`, `robots.txt.ts` | Search engine files                                 |
| `/site.webmanifest`, icons    | `site.webmanifest.ts`, `*.png.ts` | Web app manifest and icons                          |
| `/fixtures/<name>/`           | `fixtures/[fixture].astro`        | Component fixtures, generated in test mode only     |

Project pages use `ProjectLayout.astro` and a typed `ProjectPageConfig`. Cards and the projects index link to them through `projectCatalog` in `src/data/projects.ts`; journal cards always open the publication. See the [Project Page Guide](../content/PROJECT_PAGE_GUIDE.md).

## theJournal Content Model

`src/content.config.ts` defines the `thejournal` collection over `src/thejournal/` (`**/[^_]*.{md,mdx}`). The frontmatter schema is [`src/content/journal_schema.ts`](../../src/content/journal_schema.ts). It is strict: an unknown or misspelled field fails the build.

| Field           | Required                                                               | Description                                                             |
| :-------------- | :--------------------------------------------------------------------- | :---------------------------------------------------------------------- |
| `title`         | Yes                                                                    | Display title                                                           |
| `author`        | No                                                                     | Author name                                                             |
| `pubDate`       | Yes                                                                    | Publication date used for sorting                                       |
| `updatePubDate` | No                                                                     | Last update date                                                        |
| `description`   | No                                                                     | Card and metadata summary; defaults when omitted                        |
| `image`         | Required by manifest rules for standalone publications and vault roots | Publication image; child vault entries can inherit the vault root image |
| `github`        | No                                                                     | Related GitHub repository URL                                           |
| `tags`          | No                                                                     | Tag list; defaults to `[]`                                              |
| `order`         | No                                                                     | Manual ordering value; defaults to `100`                                |
| `draft`         | No                                                                     | Set `draft: true` to exclude a publication from all generated output    |

A vault is any first-level folder under `src/thejournal/` with an `index.mdx`. Nested folders can form sub-vault sections when they also include an `index.mdx`.

Vaults and nested vault sections must contain at least one child publication
beyond their own index file. Do not create a vault or subdirectory that contains
only `index.md` or `index.mdx`; use a standalone root-level publication file
instead.

The schema accepts `image` as optional because vault child entries can inherit the vault root image. The manifest builder enforces images for standalone publications and vault roots during build-time processing.

Draft filtering is handled before manifest generation and static path generation. A standalone entry with `draft: true` is excluded from `entryManifest`, journal indexes, navigation, pagination, and generated pages. A draft `index.md` or `index.mdx` excludes that index and every entry below its path, so a vault root draft hides the whole vault and a nested section draft hides that section subtree.

The manifest builder, `src/content/processors/thejournal-manifest.ts`, produces the standalone and vault contexts, the nested vault trees, previous and next links, inherited vault images, and the read time (`ceil(proseWords / 200 + codeLines / 40)`, at least 1). Articles are written for readers; see the [Publication Guide](../content/THEJOURNAL_PUBLICATION_GUIDE.md).

## Deployment

Cloudflare Workers Builds builds the site into `dist/`. `wrangler.json` sets the Worker name (`albertoduran`), the asset directory (`dist`) and the 404 handling (`404-page`). `public/_headers` sets cache and security headers. DNS, SSL and traffic are managed in Cloudflare.

Tests and CI are described in [Testing Strategy](TESTING_STRATEGY.md).
