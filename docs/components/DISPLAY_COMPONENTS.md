# Display Components

The Astro form of the display components: callout, chat bubble, list, steps,
section header, and the browser, phone and window mockups. They render static
HTML, need no client-side JavaScript, and follow the active theme.

In `.md` and `.mdx` content, use a [`daisyui` fence](./MARKDOWN_MDX_CODE_FENCES.md#daisyui-fences).
Import a component only for what a fence cannot express:

- Named slots with rich markup, raw HTML, or nested components.
- Local images that go through Astro's image pipeline.
- A custom callout icon.

The components, their logic and their CSS live in the `bloomwright-ui` package
(`node_modules/bloomwright-ui/src/`, under `components/display/`, `logic/` and
`styles/display/`). Change them in that repository.

## Import

```astro
---
import Callout from "bloomwright-ui/components/display/Callout.astro";
import List, { type ListItem } from "bloomwright-ui/components/display/List.astro";
---
```

The other files are `ChatBubble`, `Steps`, `SectionHeader`, `MockupBrowser`,
`MockupPhone` and `MockupWindow`. In `.mdx`, put the import after the
frontmatter.

## Shared behaviour

Apart from `SectionHeader`, every component:

- Accepts `class` for the outer element and forwards that element's standard
  attributes, such as `id`, `aria-*` and `data-*`.
- Applies `not-prose`, so slotted content needs its own spacing and typography.
- Renders an optional wrapper only when its slot is filled.

The `*Class` props match the fields in the
[fence reference](./MARKDOWN_MDX_CODE_FENCES.md#daisyui-fences). Colour names
(`neutral`, `primary`, `secondary`, `accent`, `info`, `success`, `warning`,
`error`) map to the matching DaisyUI class. The exported TypeScript types in each
component are the full prop contract.

## Slots and props

| Component       | Outer element | Slots                                | Notes                                                      |
| :-------------- | :------------ | :----------------------------------- | :--------------------------------------------------------- |
| `Callout`       | `<aside>`     | default                              | Raw `style` is not accepted. `icon` takes an `Icon` object |
| `ChatBubble`    | `<article>`   | default, `image`, `header`, `footer` |                                                            |
| `List`          | `<ul>`        | none                                 | Content comes from `items`                                 |
| `Steps`         | `<ol>`        | none                                 | Content comes from `items`                                 |
| `MockupBrowser` | `<figure>`    | default, `toolbar`, `caption`        | `url` is required unless `toolbar` is filled               |
| `MockupPhone`   | `<figure>`    | default, `caption`                   |                                                            |
| `MockupWindow`  | `<figure>`    | default, `header`, `caption`         |                                                            |

`SectionHeader` takes `title`, `id`, `level` (`2` or `3`), `linkHref`,
`linkLabel` and `linkExternal`. It has no slots.

### Callout

`palette` sets per-instance colours. Each key maps to a CSS variable:
`accent` to `--callout-accent`, and likewise `surface`, `border`, `title`,
`content` and `icon`; `iconSurface` maps to `--callout-icon-surface`. Use theme
variables with `color-mix()`, and check contrast when overriding the defaults.

The build fails on an unknown variant, a blank `title`, a blank palette value, or
an unknown palette key.

```astro
---
import type { Icon } from "bloomwright-ui";
import Callout from "bloomwright-ui/components/display/Callout.astro";

const databaseIcon: Icon = {
  text: "",
  viewBox: "0 0 24 24",
  content: '<ellipse cx="12" cy="5" rx="9" ry="3"/>',
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
};
---

<Callout variant="caution" title="Database migration" icon={databaseIcon}>
  Take a verified backup first.
</Callout>
```

### ChatBubble

The `image` slot is cropped to a 40px circle. Use empty `alt` text for an avatar
when the sender's name is visible.

### List

A row has two kinds of link, and can use both: `href` makes the whole row a link
(`ariaLabel` names it), and `action` adds a trailing button. Image media takes an
imported `ImageMetadata` as `src`, where a fence takes a path string.

The build fails on an empty `items` array or a blank title, link, marker label,
status label, or action label or href.

### Steps

`currentStep` is 1-based. Items up to it take `activeColor`, and an item's own
`color` wins. The current item gets `aria-current="step"`. Unless `orientation`
is `"vertical"`, the list gets `tabindex="0"` so keyboard users can scroll it;
pass `tabindex` to override.

The build fails on an empty `items` array or a `currentStep` outside the list.

### Mockups

A screenshot placed as a direct child cannot be dragged or selected. Images
nested inside composed markup behave normally, so links and controls work.

- **Browser:** the `toolbar` slot replaces the address display, so `url` and
  `addressClass` are ignored.
- **Phone:** the frame keeps a 462×978 aspect ratio and clips its content. Direct
  screenshots fill the display with `object-fit: cover`.
- **Window:** `contentClass` styles the whole surface under the window bar;
  `bodyClass` styles only the body below the `header` slot.

```mdx
import { Image } from "astro:assets";
import MockupBrowser from "bloomwright-ui/components/display/MockupBrowser.astro";
import dashboard from "@assets/thejournal/pub/vod_catalog.png";

<MockupBrowser
  url="https://example.com/dashboard"
  aria-label="Hosted dashboard screenshot"
>
  <Image src={dashboard} alt="Recording catalog with one card per video" />
  <span slot="caption">The catalog at its hosted route.</span>
</MockupBrowser>
```

## Accessibility

- Give a mockup, list, chat bubble or step sequence an `aria-label` or
  `aria-labelledby` when nearby text does not already identify it.
- Callouts are static notes, not live alerts. Live messages, validation and chat
  behaviour belong to application components.
- List markers and callout icons are hidden from assistive technology, so keep
  essential information in visible text.
