# theJournal Publication Guide

The rules for journal publications, which appear under `src/thejournal/`. They
apply to the source in `albertoduran-journal`.

`theJournal` is a blog-style publication area. Entries are for other readers, not
private notes, maintainer scratchpads or source-only checklists. A good
publication teaches something useful about a project, design decision, workflow
or lesson.

## Where Articles Are Edited

Journal articles are written and revised in the private `albertoduran-journal`
repo. The files in `src/thejournal/` are its published output, and the writing
rules in this guide apply to the source there.

1. Edit the article in the `albertoduran-journal` repo.
2. Run `uv run publications preview <id>` to review it.
3. Run `uv run publications publish <id>`. It commits the article to a branch of
   this site, and the commit message ends with `Content revision: <sha>`.
4. Merge that branch.

These files in `src/thejournal/` belong to the site and are edited here:

- `.markdownlint.json`
- `dummy_gallery.mdx`
- `my_first_publication.mdx`
- `test.mdx`

Images in `src/assets/thejournal/` are shared with the site's own pages. When an
image was changed in the site, `publish` stops instead of overwriting it.

`npm run check:journal` compares your branch with `origin/main`, and CI runs the
same check. It flags commits and uncommitted files that change an article
without the `Content revision:` line. To fix a flagged change, make it in the
`albertoduran-journal` repo and publish it. If a commit here has to stay, copy
the edit there, commit it, and add `Content revision: <that commit>` on its own
line in this commit's message.

A path here maps to the journal repository like this:
`src/thejournal/` is `journal/<id>/content/`, and `src/assets/thejournal/` is
`journal/<id>/media/`. Each publication also has a
`journal/<id>/publication.yaml` record; the journal repository's README explains
how to add one.

## Source of Truth

The executable publishing rules live in `src/content/`:

- `journal_schema.ts` is the frontmatter schema.
- `processors/thejournal-manifest.ts` and `processors/vault_rules.ts` define
  draft filtering, vault grouping, image requirements and inheritance, ordering,
  pagination and reading time.

If this guide and the code disagree, fix one so they match.

## Publication Length

There is no fixed reading-time band. Write dense, unpadded prose at the length the
material supports. A thin page is merged into a neighbour, not stretched.

Reading time is `ceil(proseWords / 200 + codeLines / 40)`. Treat it as a readout
of density, not a target.

## Required Frontmatter

```yaml
---
title: "Clear publication title"
description: "Reader-facing summary for cards and metadata."
image: "../assets/thejournal/stock/01.avif"
tags: ["project", "astro"]
pubDate: 2026-06-18
order: 100
---
```

The schema is strict: an unknown or misspelled key fails the build.

| Field           | Required                                    | Notes                                                 |
| :-------------- | :------------------------------------------ | :---------------------------------------------------- |
| `title`         | Yes                                         |                                                       |
| `pubDate`       | Yes                                         |                                                       |
| `image`         | For standalone publications and vault roots |                                                       |
| `description`   | No                                          | Has a default fallback                                |
| `author`        | No                                          |                                                       |
| `github`        | No                                          | Related repository; vault children inherit the root's |
| `tags`          | No                                          | Defaults to `[]`                                      |
| `order`         | No                                          | Defaults to `100`                                     |
| `updatePubDate` | No                                          | Set when a published entry changes materially         |
| `draft`         | No                                          | See [Draft Behavior](#draft-behavior)                 |

### Images

Image paths in articles are the site's, such as
`../assets/thejournal/stock/04.avif`. Every file in
`src/assets/thejournal/stock/` has an entry in `stockCredits` in
`src/data/image_credits.ts`, and every entry has a file; a unit test enforces
this. A new file needs a `verified` or `own` entry; `verified` needs the author and
`https` links. Never guess a photographer.

## Article and Vault Shape

A single article is one root-level file and becomes `/thejournal/<name>/`:

```text
src/thejournal/ai_ops_agent.mdx
```

A multi-page publication is a vault, a first-level folder:

```text
src/thejournal/mlscraper/index.mdx
src/thejournal/mlscraper/runtime_flow.mdx
src/thejournal/building_albertoduran/index.mdx
src/thejournal/building_albertoduran/platform/index.mdx
src/thejournal/building_albertoduran/platform/delivery.mdx
```

Vault rules:

- A vault and each nested section have an `index.md` or `index.mdx`.
- A vault and each section hold at least one page besides that index. A single
  page is a standalone article, not a folder.
- The vault root declares an `image`. Children inherit it when they omit one.

## Draft Behavior

- `draft: true` on a standalone entry hides that entry.
- On a vault root index it hides the whole vault.
- On a section index it hides the section and everything below it.

Drafts are left out of routes, indexes, navigation and pagination, in `astro dev`
as well as in a build. `publications preview` ignores the flag, and `publish`
refuses a publication that still has a `draft: true` page.

## Authoring Structure

- Keep implementation notes in `docs/` unless the article intentionally teaches
  that implementation to readers.
- Keep code, fixtures and data that serve one publication inside it, not in
  shared project directories.
- Prefer ordinary Markdown and confirmed local MDX components over custom page
  code.
- For writing, use `.agents/skills/mdx-blog-writer`; for diagrams,
  `.agents/skills/design-doc-mermaid`. Where their generic rules or frontmatter
  template differ from this guide, this guide wins.

## Components and Visuals

Author diagrams, charts and display components with `mermaid`, `echart` and
`daisyui` fences. [Markdown and MDX code fences](../components/MARKDOWN_MDX_CODE_FENCES.md)
has the syntax, and `src/thejournal/dummy_gallery.mdx` shows rendered examples.
Import an Astro component only when a fence cannot express the content:
[display components](../components/DISPLAY_COMPONENTS.md) and
[charts](../components/ECHARTS_MDX_CHARTS.md).

Components are presentation tools, not decoration. Introduce each in the prose and
say what the reader should notice.

| Publication needs to show                  | Component        | Prefer another format when                      |
| :----------------------------------------- | :--------------- | :---------------------------------------------- |
| Supporting context, risk or failure detail | `callout`        | It belongs in ordinary prose                    |
| A short exchange or message state          | `chat-bubble`    | It is a quotation; use a blockquote             |
| Peer items with more context than a bullet | `list`           | Readers compare exact fields; use a table       |
| A page where the route or browser matters  | `mockup-browser` | The URL adds nothing                            |
| A mobile screen or narrow layout           | `mockup-phone`   | The device frame adds nothing                   |
| A desktop surface or bounded output        | `mockup-window`  | Readers need to copy the code; use a code block |
| A linear sequence or current progress      | `steps`          | The flow branches or loops; use Mermaid         |

Use `caution` for a destructive or irreversible action, and `error` for a known
failure.

### Mermaid or ECharts

Mermaid explains structure: order, ownership, dependency, lifecycle,
relationship. ECharts explains measured values: trends, proportions,
distributions, correlations, flows with weights, market series. If an article
needs both, split the work.

The [diagram forms table](../components/MARKDOWN_MDX_CODE_FENCES.md#recommended-diagram-forms)
and the [chart types table](../components/MARKDOWN_MDX_CODE_FENCES.md#echarts-chart-types)
list the choices. Keep one concept per diagram, and give every chart a title and a
description.

## Publishing Checks

`publications publish` runs the site's check, lint, unit tests, test build and
bundle check before it creates the branch. Browser tests run in CI after the push.
