# Mermaid Rendering

The build draws every publishable diagram and emits light and dark SVG files
under `/_app/mermaid/`. The page itself inlines the SVG; the files back the "Open
diagram" link, which a small runtime shell keeps on the active theme.

Journal entries use `mermaid` fences (see
[Markdown and MDX code fences](./MARKDOWN_MDX_CODE_FENCES.md#mermaid-fences)).
Astro pages use `defineMermaidDiagram(String.raw...)` with the `MermaidDiagram`
component. Assistant skills for writing diagrams are listed in
[AI Skills](../ai/AI_SKILLS.md).

## Ownership

| Part                                                               | Owner                                                                       |
| :----------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| Source scan, SVG transform, disk cache under `.astro/`, asset emit | `mermaidRenderer()` from `bloomwright-ui`, registered in `astro.config.mjs` |
| Turning fences into diagram markup                                 | `bloomwright-mdx`                                                           |
| Which documents are rendered                                       | `src/content/processors/publishable.ts`                                     |
| Drawing                                                            | `src/mermaid/`, this app's render backend                                   |
| Failing an incomplete build                                        | `src/integrations/require-diagrams.ts`                                      |

## How diagrams are drawn

- `src/mermaid/browser-renderer.ts` starts one browser and one page per build,
  loads the `mermaid` npm package into it, and renders each diagram once per
  theme (`securityLevel: "strict"`, 20s per render).
- `src/mermaid/chromium-setup.ts` installs Playwright's headless shell into
  Playwright's cache when it is missing. On macOS nothing else is needed.
- On Linux (Cloudflare Workers Builds, Ubuntu 24.04, no root) it also fetches
  the Chromium libraries `ldd` reports missing, and `fonts-noto-color-emoji` when
  there is no emoji font. `apt-get download` and `dpkg-deb -x` unpack them into a
  temporary directory that is removed after drawing. The package names are
  Ubuntu 24.04's, so another build image can need another list.
- Downloads are retried, and the whole setup has an 8 minute deadline.

`astro dev` and fixture builds (`MERMAID_RENDERER_FIXTURE=true`) never start a
browser.

Mermaid sizes boxes from measured text, so the browser needs the reader's fonts
and metrics:

- **Inter** is embedded in the drawing page from `@fontsource/inter`. The SVG
  files do not embed it.
- **An emoji font**: without one, emoji measure too narrow and labels clip.
- **`--font-render-hinting=none`**: Linux hinting otherwise rounds glyph widths.

## Failures

A build with an undrawn diagram fails after the Mermaid prepass, before pages are
generated, and lists the diagram ids. The `[mermaid:chromium]` log lines give
each reason. The build also fails at the end if a drawn diagram has no light or
dark file in `dist/_app/mermaid/`, which means its SVG could not be transformed.

The build log counts locally drawn diagrams as `Worker: N`, which is
`bloomwright-ui`'s name for the SVG transform they go through.

## Cache versions

Asset URLs are immutable, so a new output needs a new key:

- **`cacheVersion`** in `astro.config.mjs`: bump it when this app can produce
  different SVG from the same source, for example after changing render settings,
  launch flags, or the `mermaid`, `@fontsource/inter` or Playwright version.
- **`RENDERER_VERSION`** in `bloomwright-ui` (`node_modules/bloomwright-ui/src/mermaid/constants.ts`): bump it
  there when the package's SVG transform, CSS merging or theming changes the
  emitted bytes, then update the locked commit in `package-lock.json`.

To upgrade Mermaid, run
`npm install --save-dev --save-exact mermaid@<version>`, bump `cacheVersion`,
build, and compare the diagrams by eye.

## Checking a change

Run this after changing `src/mermaid/`, `require-diagrams.ts`,
`publishable.ts`, the palettes or theme tokens, the locked `bloomwright-ui`
commit, or one of the versions above.

```bash
npm run check
npm test
npm run test:e2e   # builds with fixture diagrams
npm run build      # draws the real diagrams
```

Then preview the build and, on one page with a diagram, confirm in both themes:

- The diagram has a visible size and readable labels.
- "Open diagram" switches between the `.svg` and `-dark.svg` files.
- The expanded view shows the diagram for the active theme.
