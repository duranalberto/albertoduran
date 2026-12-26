# UI Implementation & Component Guide

## Enforcement Directive

This document is the authoritative source of truth for UI implementation in this project.

1. **Strict Adherence:** Strictly follow all rules, constraints, and architectural principles defined here.
2. **Aesthetic Priority:** Maintain a **clean and minimalistic** style in all UI generations.
3. **Token Priority:** Prioritize design token usage, DaisyUI conventions, and structural integrity.
4. **No Silent Overrides:** Break rules _only_ if explicitly and intentionally instructed. If instructed to override:
   - State the overridden rule.
   - Explain the architectural impact.
   - Confirm intent, then proceed.

---

The look itself (character, colour roles, type scale, shapes, do's and don'ts) is recorded in [`DESIGN.md`](../../DESIGN.md). This guide covers how to build it.

---

## Core Principles & Layout

### Aesthetic: Clean & Minimalistic ("Less is More")

- **Whitespace:** Use generous padding/margins. Avoid cluttered layouts.
- **Visual Weight:** Use hairlines and space before cards and shadows.
- **Typography:** Use weight and text role tokens for hierarchy, not just size.
- **Interaction:** State changes take 200ms (`--duration-state`, `--ease-standard`). Add no entrance animations, staggered reveals, or endless pulses. Respect `prefers-reduced-motion`.

### Visual Rules

- **Red as fill:** Use `primary` (`bg-primary` with `text-primary-content`).
- **Red as text:** Use `text-brand-text`, which passes AA on `base-100` and `base-200`. Keep it off `base-300`. Use it for links, active navigation, the hero name, and large numerals, not for every label or heading.
- **Muted text:** Use `text-muted` (75%) or `text-subtle` (65%). Do not fade text with `opacity` or `text-base-content/NN`.
- **Shape:** Use the theme tokens: `rounded-box` (0.5rem), `rounded-field` (0.25rem), `rounded-selector` (1rem), and `--border` (1px).
- **Type roles:** `font-display` (Montserrat) for headings and numerals, `font-sans` and `font-reading` (Inter) for body text and articles, `font-mono` (Fira Code) for code.
- **Type sizes:** 12, 14, 16, 18, 20, 24, 32, 48, and 72px are the target scale. Nothing goes below 12px.
- **Accessible names:** An `aria-label` contains the words shown on the control, so voice users can say them.
- **JavaScript:** Prefer none. An enhancement needs a working no-JavaScript version. Where none is possible, use `NoScriptNotice.astro` to say what is missing and link the closest alternative.

### Responsive Design & Breakpoints

Enforce the use of tokens for adjusting design across viewports.

- **Large Breakpoint:** Use `--breakpoint-lg` (CSS equivalent: `@media (min-width: 1024px)` or `lg:` modifier in Tailwind).
- **Article Rails:** Use `--breakpoint-rails` (86rem). See Article Layout below.
- **Max Site Width:** Use `--breakpoint-2xl` (CSS equivalent: `@media (min-width: 1536px)` or `2xl:` modifier).
- **Centering:** As a secondary measure for bounding maximum width on specific components, enforce `mx-auto` (e.g., `max-w-screen-2xl mx-auto`).

### Single Source of Truth & Theme Awareness

- **NEVER** hardcode Hex colors or Tailwind gray scales.
- A project landing `accent` is the one per-page colour. Set it in the page config, with a value for each theme.
- **ALWAYS** use DaisyUI semantic classes (`bg-base-200`, `text-base-content`) or CSS variables (`--color-*`).
- Every component must automatically adapt to `dark` and `light` themes via these tokens.
- DaisyUI theme tokens live in `src/styles/themes/_daisyui-themes.css`; Tailwind theme extensions live in `src/styles/themes/_tailwind-theme.css`.

---

## Class Application & Ordering

Directly apply CSS utility classes to HTML tags as the primary styling method. Do not abstract into custom CSS unless strictly necessary.

**Tailwind/DaisyUI Class Ordering Convention:**
To maintain readability and token efficiency, order classes logically:

1. **DaisyUI Base:** (`btn`, `card`, `menu`)
2. **DaisyUI Modifiers:** (`btn-primary`, `card-body`)
3. **Layout & Display:** (`block`, `flex`, `grid`, `absolute`)
4. **Spacing & Sizing:** (`w-full`, `max-w-md`, `p-4`, `m-2`)
5. **Typography:** (`text-lg`, `font-bold`, `text-center`)
6. **Colors & Backgrounds:** (`bg-base-100`, `text-base-content`)
7. **Borders & Effects:** (`border`, `border-base-300`, `rounded-box`)
8. **Responsive & States:** (`hover:bg-base-200`, `lg:p-8`, `focus-visible:ring`)

Class logic extracted for clarity and strict ordering.
Order: Base -> Modifiers -> Layout -> Spacing -> Typography -> Colors -> Borders -> States.

---

## Theme & Token Rules

### Global Theme Configuration

`src/styles/global.css` is the CSS entry point imported by the base layout. It loads Tailwind, enables the selected DaisyUI components, and imports theme token partials before base, utility, shared, layout, UI, and page-specific styles.

The active DaisyUI themes are `light` and `dark`. Theme color variables use OKLCH tokens such as `--color-base-100`, `--color-base-content`, `--color-primary`, and `--color-primary-content`. When a new UI needs a color that is not covered by the existing semantic tokens, update the theme partials instead of hardcoding local colors.

### Contrast & Semantic Pairing

To ensure accessibility and visual harmony, always pair background semantic colors with their corresponding content tokens. Never use a base content color on a primary background.

For example:

| Color Name          | CSS Variable              | Usage                                                    |
| :------------------ | :------------------------ | :------------------------------------------------------- |
| **primary**         | `--color-primary`         | Primary brand color; main accent for the brand.          |
| **primary-content** | `--color-primary-content` | Foreground content color to use strictly on **primary**. |

> **Requirement:** If a component uses `bg-primary`, any text or icons within it **must** use `text-primary-content` to guarantee correct contrast ratios.

---

## Custom CSS & Overrides (Astro + Tailwind + DaisyUI)

First, enforce the use of standard CSS classes. If complex design requires explicitly overriding DaisyUI structure, custom rules must be created under the following constraints:

### Safe Customization Pattern

Custom CSS helpers must complement the framework, not compete with it.

- Keep rules **single-responsibility**.
- Scope them to theme token alignment.
- Avoid shorthand properties that override multiple CSS behaviors at once.
- Always pair custom helpers with Tailwind directional utilities, never override them.
- CSS custom classes must live in the appropriate imported partial under `src/styles/`; do not add rules directly to `src/styles/global.css`.

### Component-Level Overrides

If a component requires structural layout changes:

- Implement them in a **component-scoped class** (e.g., inside an Astro `<style>` block).
- Document _why_ the change is required.
- **Guiding Question:** _Does this align the component with the theme system—or does it override how DaisyUI intended the component to behave?_ If it alters intended behavior, it must be scoped locally and carefully reviewed.

---

## What Must Be Avoided

- **Clutter:** Crowding elements without sufficient whitespace padding.
- **Hardcoded Values:** Hex colors or non-theme structural values; prefer theme variables.
- **Inaccessibility:** Missing `aria-labels` or poor contrast ratios (e.g., using `text-base-content` on `bg-primary`).
- **Poor Responsive Design:** Missing breakpoint rules or failing to cap widths with `--breakpoint-2xl` and `mx-auto`.

---

## PR Checklist

- [ ] Is the design clean, minimalistic, and utilizing adequate whitespace?
- [ ] Are HTML tags styled directly using the correct class ordering convention?
- [ ] Are colors correctly paired for contrast (e.g., `primary` + `primary-content`)?
- [ ] Is red text `text-brand-text`, and faded text `text-muted` or `text-subtle`?
- [ ] Does the visual check pass seamlessly in both Light and Dark themes?
- [ ] Are structural overrides strictly component-scoped and not leaking globally?
- [ ] Is the design fully responsive and using Tailwind and DaisyUI breakpoints?
- [ ] Are interactive elements keyboard accessible (`:focus-visible`)?

---

## Enforcement Philosophy

The design system must be theme-driven, consistent, and predictable. If a new design requirement conflicts with these rules, **update the theme tokens**—not the individual components.

---

## Implementation Strategies

### Article Layout

The article text column is 45rem, between two 15rem rails that keep to the page edges from 86rem. A rail has no card: a header with an arrow on its outer edge, pointing the way the rail will move, and a title, highlighted as one area on hover, then links beside a guide line. It is a native `<details>`, so it folds without JavaScript. A folded rail shrinks to that arrow, which stays in place, and gives its width to the article: 53rem with one rail folded, 61rem with both. The change is a 320ms CSS transition of registered custom properties, off under reduced motion. Below 86rem the bottom bar replaces the rails. In the vault tree every title, sections included, links to its own publication; a section also has a separate button that expands it, and only the section holding the current page starts open. The rules live in `src/styles/thejournal/article/_layout.css`, `_nav.css`, and `_dock.css`.

### Translucency

The profile section on the home page is the one glass surface (`_profile-glass.css`), over the moving logo wall (`StripBackground.astro`). Add no others. Use solid `base-*` surfaces and hairlines. The header, the project media controls, and the Atlas note overlay still use `backdrop-filter`. WebKit can handle it poorly near sticky or fixed elements, so test those there.

### Z-Index Audit & Layering Strategy

Current layer intent from bottom to top:

- Level 0: main content.
- `--z-rail` (10): desktop article rails.
- `--z-dock` (30): `.dock-wrapper`.
- `--z-header` (50): global header.
- Overlay panels and modals must not rely on a descendant of `<main>` out-stacking the header. Use the established overlay component and CSS partials.
