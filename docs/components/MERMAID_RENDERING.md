# Mermaid Rendering Release Notes

The site uses a custom build-time Mermaid pipeline. Publishable diagrams are
prepared before Markdown rendering and emitted as light/dark SVG assets under
`/_app/mermaid/`. Journal pages can define diagrams with Mermaid code fences,
while Astro pages can use `defineMermaidDiagram(String.raw...)` with the
`MermaidDiagram` component. Both paths reference the same static images and
theme-aware Open links.

Project-local Mermaid AI skills are documented in `docs/ai/AI_SKILLS.md`. Review
that file when using or updating assistant skills for diagram creation,
rendering, or design-document generation.

## Production Incident: June 8, 2026

After a CSS cleanup release, Mermaid diagrams on production rendered with
broken styling. The first reported page was:

- `/thejournal/ai_ops_agent/`
- `/_app/mermaid/81e521b3-90cd67863b26c5d2fcb6cdc8003a1d148eea1917278baf398a89226fe88aae9f-dark.svg`

Two things combined to create the failure:

1. The old implementation hoisted Mermaid page CSS out of each inline SVG and
   minified it with CSSO using `restructure: true`.
2. Standalone Mermaid SVG asset URLs were immutable and keyed by
   `RENDERER_VERSION` plus the diagram source, but the renderer version had not
   been bumped for the style-output change.

CSSO restructuring was unsafe for that old page-level Mermaid CSS. Mermaid emits
repeated, ID-scoped rule pairs such as:

```css
#mermaid-a { fill: #111; }
[data-theme="dark"] #mermaid-a { fill: #fff; }
#mermaid-b { fill: #fff; }
```

With restructuring enabled, CSSO can legally rewrite that into grouped selectors
such as:

```css
#mermaid-b,
[data-theme="dark"] #mermaid-a {
  fill: #fff;
}
```

That is valid CSS, but it made Mermaid styling fragile when page diagrams, theme
switching, and expanded popovers depended on inline SVG cascade order. The
browser could still compute some colors correctly, while labels, edges,
popovers, or standalone links drifted out of sync.

The stale asset key made the bug more visible in production. Cloudflare served
the old dark SVG from an immutable cached URL, so deploying fixed SVG generation
logic without changing the URL would not reliably update existing assets.

## Current Guardrails

The pipeline moved into the `bloomwright-ui` package during the bloomwright
extraction. Ownership is now split:

- `bloomwright-ui`'s `mermaidRenderer()` integration (registered in
  `astro.config.mjs`) pre-scans sources, renders publishable diagrams before
  Markdown transforms run, caches them under `.astro/`, and emits
  `/_app/mermaid/` assets. `bloomwright-mdx` turns Mermaid fences into the
  `MermaidDiagram` component that reads those assets.
- `RENDERER_VERSION` lives in `bloomwright-ui/src/mermaid/constants.ts`. Bump it
  there (and update the git ref here) whenever a change can alter emitted
  Mermaid SVG or CSS bytes for the same diagram source.
- The app's render backend draws every diagram during the build, in a headless
  Chromium on the build machine (see below).
  `src/content/processors/publishable.ts` decides which documents are rendered.
- A build with any undrawn diagram fails: `src/integrations/require-diagrams.ts`
  throws after the Mermaid prepass, before pages are generated, and lists the
  diagram ids. The `[mermaid:chromium]` lines in the log give each reason. The
  build also fails at the end if a drawn diagram has no light or dark file in
  `dist/_app/mermaid/`, which means bloomwright-ui could not transform its SVG.
  `astro dev` and fixture builds (`MERMAID_RENDERER_FIXTURE=true`) never start a
  browser.
- `tests/e2e/site.spec.ts` checks static SVG rendering, expanded popovers,
  no-JS visibility, and theme-specific open-link URLs.

## How Diagrams Are Drawn

- `src/mermaid/browser-renderer.ts` starts one browser and one page for the
  build, loads the `mermaid` npm package into it, and renders each diagram once
  per theme (`securityLevel: "strict"`, 20s per render). A diagram that fails is
  reported alone. `closeAfterPrepass()` closes the browser.
- `src/mermaid/chromium-setup.ts` installs Playwright's headless shell when it is
  missing, into Playwright's cache (`~/Library/Caches/ms-playwright` on macOS,
  `~/.cache/ms-playwright` on Linux). On macOS nothing else is needed.
- On Linux (Cloudflare Workers Builds, Ubuntu 24.04, no root) it also fetches
  the Chromium libraries `ldd` reports missing, and `fonts-noto-color-emoji`
  when there is no emoji font. `apt-get download` and `dpkg-deb -x` unpack them
  into a temp dir that is removed after drawing; nothing is installed. The
  package names are Ubuntu 24.04's, so a new build image can need a new list.
- The three downloads (browser, `apt-get update`, `apt-get download`) get 3
  attempts each, 5s and 15s apart. The whole setup must finish within 8 minutes.

Mermaid sizes boxes from measured text, so the browser needs the same fonts and
metrics as the reader:

- **Inter**, the site's text font, is embedded from `@fontsource/inter`. The SVG
  files do not embed it, so a reader without Inter sees a fallback font.
- **An emoji font**: without one, emoji measure too narrow and labels clip.
- **`--font-render-hinting=none`**: Linux hinting otherwise rounds glyph widths.

The build log counts these diagrams as `Worker: N`. That label is
bloomwright-ui's name for the SVG transform they go through.

### Cache versions and upgrades

Asset URLs are immutable. Bump `cacheVersion` in `astro.config.mjs` whenever the
same source can produce different SVG: the render settings or launch flags, or
a new `mermaid`, `@fontsource/inter` or Playwright (Chromium) version.

To upgrade Mermaid, run
`npm install --save-dev --save-exact mermaid@<version>`, bump `cacheVersion`,
then run `npm run build` and compare the diagrams by eye.

## Release Checklist

For any change touching these files, treat it as a Mermaid rendering release:

- `src/mermaid/`
- `src/integrations/require-diagrams.ts`
- `src/content/processors/publishable.ts`
- the `bloomwright-ui` git ref in `package.json` (its `src/mermaid/**`,
  `runtime/mermaid-diagram-shell.ts` and `styles/render/_mermaid-diagram.css`,
  which `src/styles/global.css` imports)
- Mermaid theme palette or DaisyUI theme tokens used by Mermaid
- the `mermaid`, `@fontsource/inter` or `@playwright/test` version

Before merging:

1. If emitted SVG, standalone SVG CSS, theme merging, background injection, or
   foreignObject handling changes, bump
   `RENDERER_VERSION`. For changes to this app's renderer, bump `cacheVersion`.
2. Keep Mermaid rendering asset-first. The page should reference generated SVG
   files instead of embedding large inline SVG payloads.
3. Run:

```bash
npm run check
npm test
npm run build:test
npm run test:e2e
```

4. Inspect the built article HTML for a known diagram:

```bash
rg "/_app/mermaid/81e521b3-" dist/thejournal/ai_ops_agent/index.html
```

5. Confirm the old asset hash is gone after a renderer-version bump.
6. In browser preview or production, verify:
   - diagram image has nonzero dimensions;
   - light and dark computed SVG colors differ as expected;
   - "Open diagram" switches between `.svg` and `-dark.svg`;
   - expanded popover renders the theme-specific SVG asset.

## Production Validation Pattern

After deployment, validate both the page and the standalone asset:

```bash
curl -sSL https://albertoduran.com/thejournal/ai_ops_agent/ -o /tmp/ai_ops_agent.html
rg "/_app/mermaid/81e521b3-" /tmp/ai_ops_agent.html

curl -sSL -D /tmp/mermaid.headers \
  https://albertoduran.com/_app/mermaid/<current-dark-asset>.svg \
  -o /tmp/mermaid-dark.svg
rg "mermaid-standalone-theme|#mermaid-81e521b3|data-theme" /tmp/mermaid-dark.svg
```

Expected signals:

- The article references the new Mermaid asset hash.
- The old broken hash is absent.
- The new standalone SVG is a `200` response.
- First request for a newly versioned asset may be `cf-cache-status: MISS`.
- The SVG includes standalone background CSS and unguarded dark rules for the
  dark asset.
