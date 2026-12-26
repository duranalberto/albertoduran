# Project Showcase Page Guide

Project showcase pages are landing pages under `/projects/<slug>/`. They give a
reader a broad, compelling view of a project, then point toward its source, live
experience, and deeper Journal publications when those destinations exist.

The implementation is static-first. Each route is a hand-authored Astro page
using `ProjectLayout.astro`; project pages do not introduce a second content
collection or require browser JavaScript.

Every page tells a plain-language story first, shows how it is built, and folds
the long technical sections away. The `landing` object holds that story and is
required.

## Create a project page

Create `src/pages/projects/<slug>.astro`. Build the configuration with
`defineProjectPage` and pass it to the shared layout. The route must already be
in `projectCatalog`, which supplies the title and cover image:

```astro
---
import UnderTheHood from "@components/projects/landing/UnderTheHood.astro";
import { defineProjectPage } from "@data/project_page";
import ProjectLayout from "@layouts/ProjectLayout.astro";

const project = defineProjectPage("/projects/example/", {
  description:
    "A short hook that explains what the project does and why it is worth exploring.",
  facts: [
    { label: "Role", value: "Design & Engineering" },
    { label: "Status", value: "Active" },
  ],
  stack: [{ label: "Astro", icon: "astro" }],
  links: {
    githubUrl: "https://github.com/example/project",
    liveUrl: "https://example.com",
    journalId: "example_project",
  },
  landing: {
    // The plain-language story. See Landing pages.
  },
});
---

<ProjectLayout project={project}>
  <UnderTheHood id="architecture" title="How the parts fit" summary="What runs where">
    <!-- Project-specific Astro markup -->
  </UnderTheHood>
</ProjectLayout>
```

`ravnary.astro` is the reference page.

## Configuration contract

| Field             | Required | Purpose                                                                                     |
| :---------------- | :------- | :------------------------------------------------------------------------------------------ |
| `title`           | No       | Overrides the catalog title. Used for the heading, document title, and site label.          |
| `description`     | Yes      | SEO and social description.                         |
| `metaDescription` | Derived  | `defineProjectPage` uses `description` if it fits a search snippet, else the catalog tagline. |
| `facts`           | No       | Up to four compact `{ label, value }` facts.                                                |
| `stack`           | No       | `{ label, icon?, monogram? }` entries for the "Built with" grid.                            |
| `landing`         | Yes      | The plain-language story. See Landing pages.                                                |
| `links.githubUrl` | No       | Full external URL for the source repository.                                                |
| `links.liveUrl`   | No       | Full external URL for the running project.                                                  |
| `links.journalId` | No       | Existing standalone publication ID or vault-root ID from the Journal manifest.              |

The cover `image` and `imageAlt` come from the catalog entry, so the card and the
page cannot drift apart.

The layout renders only the supplied facts and actions. External actions open in
a new tab with `noopener noreferrer`; Journal actions stay within the site.

Journal references are validated during the build. A missing ID or a vault
child ID fails with an actionable error. A standalone publication adds only its
action links. A vault root also adds the grouped vault section after the custom
body.

## Landing pages

`landing` is typed as `ProjectLanding` in `src/types/project.ts`.

| Field      | Limit                              | Content                                  |
| :--------- | :--------------------------------- | :--------------------------------------- |
| `promise`  | One sentence, 120 characters       | What the reader gets.                    |
| `hero`     | One figure                         | The main product image.                  |
| `phone`    | Optional                           | A phone screenshot over the hero image.  |
| `problem`  | `{ title, body, note? }`           | Who has the problem and what it costs.   |
| `features` | Exactly three                      | `{ title, body, figure }` each.          |
| `steps`    | Three to five                      | `{ title, body }`, with no diagram.      |
| `proof`    | One to three                       | `{ label, value }` figures, in the hero. |
| `tour`     | Optional                           | More screens, `{ title, body, figure }`. |
| `engineering` | Optional                        | `{ body, decisions }` for How it is built. |
| `accent`   | Optional `{ light, dark }` colours | Colour of the large numerals.            |

A figure is `{ kind: "image", image, alt }` or `{ kind: "visual", visual }` for a
code-drawn visual. The frame is 16:10 and keeps the top of a tall screenshot;
`position: "bottom"` keeps the other end. The build fails when the promise, steps, or proof break their
limits.

The layout renders this order:

1. Hero: title, promise, actions, `proof`, and the `hero` figure on a red block.
2. Problem.
3. What it does: the three features.
4. How it works: the numbered steps, then the page's `inside` slot.
5. A look around: the `tour`.
6. How it is built: `stack`, `facts`, the page's `diagram` slot, and three
   decisions that link to the section explaining them.
7. Under the hood: the long technical sections, each closed.
8. Technical deep dives, when `journalId` is a vault root.
9. The closing red block with the actions again.

Live projects get a browser bar with their host over each screenshot. Set
`offSite: true` on a figure whose screen is not on that site.

Collapsed content is easy to miss. Anything a visitor should not miss goes in
steps 1 to 6; Under the hood holds only the long explanations.

The first available of live site, article, and repository is the filled button.

### Under the hood

Put each long technical section in the page slot, inside `UnderTheHood` from
`@components/projects/landing/UnderTheHood.astro`:

```astro
<UnderTheHood id="architecture" title="How it is built" summary="What runs where">
  <!-- Diagrams and technical copy -->
</UnderTheHood>
```

Each block is a native `<details>`. Keep its `id` stable, because a link to that
id, or to anything inside it, opens the block. Do not use `built-with` again.

### Copy rules

- Write everything above How it is built in plain language, for a reader with no
  technical background. How it is built may name technologies, but its decisions
  still say what the reader gains.
- Use only facts already verified on the page. Never invent figures.
- The owner approves new copy before merge.

## Journal actions

When `links.journalId` is present, the page shows an internal link labelled
`Technical details`, with an accessible name that says it explains how the
project works in The Journal. It is outlined beside a live site link. On a
landing page without one, it is the filled button. It must not open a new tab.

## Linking to the Journal

Never type a `/thejournal/...` URL in a project page. Declare every Journal link
once, near the top of the page frontmatter, with `defineJournalLinks`, and read
the resolved links in the markup:

```ts
import { defineJournalLinks } from "@content/define_journal_links";

const journal = await defineJournalLinks(
  {
    firstWatch: "first_price_watch",
    runtime: "runtime_flow",
    pipelineArticle: "three-projects-one-pipeline",
    backoff: { id: "fetching_and_backoff", anchor: "retry-budget" },
  },
  { owner: "MLScraper", vault: "mlscraper" },
);
```

```astro
<a href={journal.runtime.href}>Follow one scheduled scrape cycle &rarr;</a>
```

- **Ids.** With `vault`, ids are relative to it (`"runtime_flow"` means
  `mlscraper/runtime_flow`, and `"mlscraper"` is the vault root). Sections work
  the same way (`"rendering"` in `building_albertoduran`). A full id or a
  standalone article id still resolves when it isn't inside the vault.
- **What a link carries.** `href`, `title`, `description`, `readTime`,
  `pubDate`, and `updatedDate`, all read from the article's frontmatter. Use
  them for article facts, and keep curated card copy in the page.
- **Validation.** A missing or draft entry fails the build and suggests the
  closest id. An `anchor` must match a heading in the article. A mismatch fails
  `npm run build` and only warns in `astro dev`, so renaming a heading while
  writing doesn't break the page.
- **Journal index.** Link the Journal home with `journalIndexHref`.
- **Guardrail.** `tests/unit/journal-links.test.ts` fails if any project page
  contains a literal `/thejournal/` URL.

`links.journalId` goes through the same resolver, so it uses the same
validation and error format.

Links only go from project pages to the Journal. Journal cards always open the
publication itself, never a project page.

## Body composition

The body is intentionally a normal Astro slot. On a landing page it holds only
the Under the hood blocks. Choose sections that explain the
project instead of forcing every project into the same content schema. Treat the
page as a sales narrative backed by technical evidence, not as shortened
documentation. It should be extensive in breadth: cover the important product
surfaces, capabilities, differentiators, and outcomes, but keep each explanation
short enough to preserve momentum.

Review the related Journal publications before writing. Extract the topics that
best communicate why the project matters, translate each one into a
reader-facing benefit, and link the summary to the publication that supports
it. The landing page creates the broad mental model; the Journal owns the full
implementation detail.

Use this sequence when the project supports it:

1. **Problem and promise:** explain why the project exists and what the reader
   or user receives. Pair the editorial overview with one focused `Callout`.
2. **Product surfaces and capabilities:** show the important ways people use
   the project. Use concise cards or lists so the page communicates range
   without becoming a feature manual.
3. **System model:** use one Mermaid diagram when relationships, boundaries, or
   sequence are easier to understand visually than as prose.
4. **Consequential decisions:** select the architecture and implementation
   choices that produce a visible benefit. Explain the effect, then link to the
   supporting technical publication.
5. **Experience and delivery:** cover the qualities readers or users feel—such
   as accessibility, resilience, performance, or continuity—and the pipeline
   that makes those qualities dependable. Use `Steps` only for a meaningful
   sequence.
6. **Outcome:** say what came of it in the open copy. The layout adds the vault
   and the closing band.

Avoid repeating the same claim in several sections. “More extensive” means a
wider and more useful project picture, not longer paragraphs or exhaustive
implementation notes.

## Evidence and visualization mindset

Display components provide visual rhythm, but each one must have a job:
`Callout` captures a consequence readers could miss, `Steps` explains ordered
delivery, and Mermaid explains relationships. Do not add a component only to
make the page longer.

Use ECharts only when the project has genuine quantitative evidence that exists
independently of its documentation, such as measured performance, adoption,
reliability, or business results. State exactly what the chart measures and
never invent numbers. If no meaningful project data exists, omit the chart.

The size of a Journal vault is never project evidence. Do not count or chart
publications, sections, tags, reading time, documentation coverage, or similar
content inventory as an outcome. The vault demonstrates depth through its
linked material; it does not need a scorecard.

Keep a diagram under about 1,250px wide, so its labels show at full size (14px)
on a desktop. Split a long chain into two or three numbered `subgraph` stages,
each with `direction LR`, and connect the stages rather than the steps inside
them: a link to an inner step makes Mermaid ignore the stage's direction. On a
phone the diagram keeps 85% of its size and scrolls sideways in its frame.

Keep Mermaid source in the Astro page with `defineMermaidDiagram(String.raw...)`
and render it with `MermaidDiagram`. The build integration discovers those static
definitions, prepares the same themed SVG assets used by Journal Mermaid fences,
and keeps the established open and expand controls. When a justified ECharts
figure is present, default to static SVG and opt into hydration only when
interaction materially helps.

Use one `h1` only; the layout owns it. Keep the final vault section under layout control.

## Visual and accessibility rules

- Import local images from `src/assets`; do not use raw public paths for
  project media. The layout generates optimized AVIF/WebP output.
- Write image alternative text for what the image contributes, not its file
  name. Do not repeat the project title without describing the visual.
- Use DaisyUI semantic colors and theme-aware Tailwind classes. Never hardcode
  hex colors or Tailwind gray scales. The landing `accent` is the one per-page
  colour and needs AA contrast in both themes.
- Follow the visual rules in `docs/components/UI_STYLE_GUIDE.md`.
- Pair semantic surfaces and content tokens, especially `bg-primary` with
  `text-primary-content`.
- Keep generous spacing, readable line lengths, and responsive single-column
  fallbacks. Verify that the page does not create horizontal overflow.
- Prefer static HTML and CSS. Add client JavaScript only as progressive
  enhancement and only when an existing component cannot express the behavior.
- Make link labels describe their destination and keep visible focus behavior.

## Vault behavior

The layout reads the existing Journal manifest; it never duplicates or rewrites
Journal content. The section opens with the vault root and a Start reading
button. Publications directly under the root get a card each. Every nested
section gets a panel: its title links to its index page, and its publications
are listed below in manifest order.

Treat this final section as an invitation to investigate, not a measure of the
project. The authored landing-page body should already explain the project's
scope and strongest selling points. The vault then lets interested readers
choose where to go deeper without forcing that detail into the main narrative.

To point from a section to the publication that explains it, use
`@components/projects/JournalLinkCard.astro`. It names the publication and its
reading time under the point being made.

## List the project

A landing page becomes reachable from the projects index and project cards once
it has an entry in `projectCatalog` (`src/data/projects.ts`) whose `href` is the
page route. To show it on the home and profile pages as well, add that route to
`featuredRoutes` in the same file.

Journal cards never link to a landing page: they always open the publication at
`/thejournal/<id>/`. The landing page points at its vault through
`links.journalId`, which `ProjectLayout` resolves at build time, so a missing
or renamed vault fails the build.

## Verification

Run the focused quality checks from the repository root:

```bash
npm run check
npm test -- tests/unit/project-pages.test.ts tests/unit/project-page.test.ts
npm run test:e2e
```

For a new page, inspect mobile and desktop layouts in both themes. Confirm the
hero image, facts, optional actions, heading hierarchy, internal Journal links,
external-link safety attributes, and horizontal overflow behavior.
