---
name: albertoduran.com
description: Red-and-black editorial. Type and real product images carry the page, and one red is used on purpose.
colors:
  red-fill-dark: "oklch(0.5333 0.2151 28.1)"
  red-fill-light: "oklch(0.5434 0.174 29.69)"
  red-text-dark: "oklch(0.66 0.19 28.1)"
  red-text-light: "oklch(0.52 0.174 29.69)"
  on-red: "oklch(1 0.0001 263.28)"
  page-dark: "oklch(0.15 0.0001 263.28)"
  page-light: "oklch(1 0.0001 263.28)"
  panel-dark: "oklch(0.2393 0.0001 263.28)"
  panel-light: "oklch(0.9551 0.0001 263.28)"
  hairline-dark: "oklch(0.3092 0.0001 263.28)"
  hairline-light: "oklch(0.8945 0.0001 263.28)"
  ink-dark: "oklch(0.928 0.0001 263.28)"
  ink-light: "oklch(0.2221 0.0001 263.28)"
typography:
  display:
    fontFamily: "Montserrat, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 900
    lineHeight: 1.05
  headline:
    fontFamily: "Montserrat, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 700
    lineHeight: 1
  title:
    fontFamily: "Montserrat, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
  lead:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.625
  article:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.85
    letterSpacing: "0.01em"
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.5
  code:
    fontFamily: "Fira Code, ui-monospace, Menlo, monospace"
    fontSize: "0.875em"
    fontWeight: 500
rounded:
  field: "0.25rem"
  box: "0.5rem"
  selector: "1rem"
spacing:
  gutter: "1rem"
  gutter-wide: "2rem"
  rail-gap: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.red-fill-dark}"
    textColor: "{colors.on-red}"
    rounded: "{rounded.field}"
    padding: "0 1rem"
    height: "2.5rem"
  button-outline:
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.field}"
    padding: "0 1rem"
    height: "2.5rem"
  button-outline-hover:
    backgroundColor: "{colors.red-fill-dark}"
    textColor: "{colors.on-red}"
  panel:
    backgroundColor: "{colors.panel-dark}"
    textColor: "{colors.ink-dark}"
    rounded: "{rounded.box}"
  hero-stage:
    backgroundColor: "{colors.red-fill-dark}"
    rounded: "{rounded.box}"
    padding: "2.5rem"
  rail-header:
    typography: "{typography.label}"
    rounded: "{rounded.field}"
    padding: "0 0.75rem"
    height: "2.75rem"
---

# Design System: albertoduran.com

The tokens in code are the source of truth: `src/styles/themes/`. Working rules
for components are in `docs/components/UI_STYLE_GUIDE.md`.

## Overview

**Creative North Star: "The Red-and-Black Editorial"**

The site is a personal brand, laid out like a printed feature. Large headings
and real screenshots carry each page. The page around them stays quiet:
near-black or white, neutral greys, and one red.

It serves recruiters who skim, engineers who read long articles, and curious
people with no technical background. A project page says what the project does
and why it exists on the first screen, in plain words. Technical depth comes
later, and only the long parts are folded away.

Everything works without JavaScript. Scripts only improve what is there.

**Key Characteristics:**

- One red, used for action and emphasis
- Heavy Montserrat headings over calm Inter text
- Panels and hairlines, with almost no shadow
- Real product images on a solid red stage
- Dark and light themes of equal quality

## Colors

Neutral greys with no tint, and a single saturated red. Every colour has a dark
and a light value, and changes with the theme.

### Primary

- **Fill Red** (`primary`): filled buttons, the hero stage, the closing band,
  and the short line beside a label. Text on it is always `primary-content`.
- **Text Red** (`brand-text`): links, active navigation, the hero name and large
  numerals. It is lighter than the fill in dark and darker in light, so it stays
  readable.

### Neutral

- **Page** (`base-100`): the background.
- **Panel** (`base-200`): one step above the page, for cards and the footer.
- **Hairline** (`base-300`): dividers and borders.
- **Ink** (`base-content`): headings and main text. **Muted** is ink at 75%, for
  supporting text. **Subtle** is ink at 65%, for labels and dates.

### Named Rules

**The Two Reds Rule.** The fill red is never used for text on a page or panel,
because it falls below 4.5:1 in dark. Text uses `brand-text`, and never on
`base-300`.

**The Two Greys Rule.** Faded text is muted or subtle. No other opacity.

**The One Accent Rule.** A project page may set one accent of its own, for its
numerals only, with a value for each theme.

## Typography

**Display Font:** Montserrat. **Body Font:** Inter. **Code Font:** Fira Code.

Montserrat is loud and only speaks in headings, numerals and navigation. Inter
does all the reading.

### Hierarchy

- **Display** (900, 72px, 1.05): the page's one `h1`. It steps down to 36px on
  phones. The home and journal names go up to 96px.
- **Headline** (700, 48px, 1): sections of a project page, 30px on phones.
- **Title** (600 to 700, 30 to 36px): features and folded sections.
- **Lead** (400, 24px, 1.625): the one-sentence promise under a project's name.
- **Body** (400, 18px, 1.625): at most 65 characters a line on project pages.
- **Article** (400, 18px, 1.85): the 45rem reading column.
- **Label** (600, 14px): rail headers and small controls.

### Named Rules

**The Twelve Pixel Rule.** Interface text is never smaller than 12px. Text
drawn inside an illustration is part of the picture.

## Layout

Content sits in a centred container of at most 96rem, with 16px side gutters and
32px from 768px. Project pages use a 12-column grid from 1024px, with the
text beside the image.

An article is a 45rem column between two 15rem rails, 48px apart, from 86rem.
Folding a rail gives its width to the article: 53rem with one folded, 61rem with
both. Below 86rem a bottom bar replaces the rails.

A project page always runs in the same order: promise, problem, three features,
how it works, an optional tour, how it is built, folded technical sections,
articles, closing band.

## Elevation & Depth

Depth comes from tone: page, then panel, then hairline. Panels have no shadow at
rest. The moving logo wall on the home page is the one layered scene, with
frosted cards over it.

### Named Rules

**The One Glass Rule.** Frosted glass belongs to the home profile section, over
the logo wall. The site header and controls drawn over images may blur what is
behind them. Nothing else does.

## Shapes

Corners are slightly rounded: 4px on buttons and controls, 8px on panels and
images, 16px on badges. Technology chips are pill-shaped. Borders
are 1px. Section titles have no pill, and there are no decorative stripes.

## Components

### Buttons

Plain and direct. The filled red button is the one main action in a group, and
the rest are outlined with an icon. Outlined buttons fill with red on hover.
State changes take 200ms. Focus shows a 2px outline.

### Panels

Flat `base-200` blocks with 8px corners. The image sits at the bottom edge, cut
off by the panel. Text inside is muted under an ink heading.

### Hero stage

The signature of a project page: the main screenshot on a solid red block with
40px of padding, with a phone over the corner when the project has one. A live
site's screenshot gets a browser bar with its address.

### Article rails

A header with an arrow and a title, then links beside a guide line. No card. The
arrow points the way the rail will move, and stays in place when the rail folds.
Hover highlights the whole header, not only the icon.

### Folded sections

A hairline, a title with a one-line summary, and a chevron. They are native
`<details>`, so they open without scripts, and a link to one opens it.

### Navigation

Montserrat at 16px. The current page is red with a red underline. On phones it
becomes a menu.

## Do's and Don'ts

### Do:

- **Do** lead with a real screenshot. Use an illustration only until one exists.
- **Do** write the first screen for someone who does not code.
- **Do** keep a project's best story in the open, and fold only reference detail.
- **Do** highlight the whole clickable area on hover.
- **Do** keep touch targets at 44px on phones.
- **Do** make the words on a control part of its accessible name.
- **Do** credit a photo only when its author is known.

### Don't:

- **Don't** use the fill red for text on a page or panel.
- **Don't** add glass, stripes or pulsing dots.
- **Don't** animate content in on load or stagger it.
- **Don't** put a small label above every heading.
- **Don't** invent figures, claims or credits.
- **Don't** hide content that needs a script to come back.
