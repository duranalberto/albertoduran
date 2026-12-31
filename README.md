# albertoduran - Portfolio and Journal

The source of [albertoduran.com](https://albertoduran.com): a static personal portfolio, profile, project pages and long-form journal. It uses Astro view transitions and keeps browser JavaScript to progressive enhancement.

## Stack

- Astro 7 with MDX
- Tailwind CSS 4 and DaisyUI 5
- Mermaid diagrams and ECharts charts, written as MDX code fences and drawn at build time (diagrams in a headless Chromium)
- Bloomwright: `bloomwright-mdx` turns the fences into markup, `bloomwright-ui` provides the components and publishes the diagram SVGs
- Cloudflare Workers Static Assets for hosting

## Getting Started

Node 22 runs natively. `mise.toml` and `.nvmrc` pin it.

```sh
mise install
npm install
npm run dev
```

The dev server listens on `localhost:4321`. A production build draws diagrams with Playwright's headless Chromium and installs it when it is missing. Before the first end-to-end run, install the browser with `npx playwright install chromium`.

## Commands

| Command                                                   | Action                                    |
| :-------------------------------------------------------- | :---------------------------------------- |
| `npm run dev`                                             | Start the dev server                      |
| `npm run dev:bg` / `dev:stop` / `dev:status` / `dev:logs` | Manage a detached dev server              |
| `npm run build`                                           | Build to `dist/` and verify the output    |
| `npm run build:test`                                      | Build in test mode                        |
| `npm run preview`                                         | Serve the build                           |
| `npm run check`                                           | Astro and TypeScript diagnostics          |
| `npm run lint`                                            | ESLint                                    |
| `npm run format`                                          | Prettier                                  |
| `npm test` / `test:watch` / `test:coverage`               | Vitest                                    |
| `npm run test:e2e`                                        | Test build, bundle budgets and Playwright |
| `npm run test:visual` / `test:visual:update`              | Compare or record visual snapshots        |
| `npm run check:bundle`                                    | Check the size budgets of `dist/`         |
| `npm run check:journal`                                   | Flag direct edits to journal articles     |
| `npm run font:subset`                                     | Regenerate the code font subset           |

Test mode (`build:test`) uses local fixtures for Atlas data and Mermaid SVGs, so it needs neither ESPN nor a diagram browser.

## Journal Articles

Articles are written in the private `albertoduran-journal` repo and published into `src/thejournal/`. See [Where Articles Are Edited](docs/content/THEJOURNAL_PUBLICATION_GUIDE.md#where-articles-are-edited).

## CI and Deployment

GitHub Actions runs the quality gate and a journal source check on pull requests and pushes to `main`; see [Testing Strategy](docs/engineering/TESTING_STRATEGY.md#ci).

Cloudflare Workers Builds builds the static site into `dist/`. `wrangler.json` configures the static assets.

## Documentation

- [Documentation index](docs/README.md)
- [Agent instructions and project rules](AGENTS.md)
- [Design system](DESIGN.md)
