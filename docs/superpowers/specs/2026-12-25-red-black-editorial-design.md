# Red-and-black editorial: design

Status: direction chosen 2026-12-25; this document awaits approval.

## Intent

albertoduran.com should be remembered as Alberto Duran's, not as a well-made developer template. Typography and real product images carry each page. The site itself stays quiet: near-black, white, and one red used on purpose.

**Readers:** recruiters deciding whether to talk; engineers reading long articles; curious people with no technical background.

**Success looks like**
- A non-technical reader can say what a project does and why it exists after one screen.
- At 1440x900 an article shows its title, its image and its first sentence without scrolling.
- Text meets WCAG AA contrast in both themes.
- Every page is usable with JavaScript off.

**Must not happen:** football theming that overshadows the work; invented metrics or credits; slower pages; edits to existing journal entries.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| Red-and-black editorial | Suits recruiters and long reading; depends on good screenshots and copy | **Chosen** |
| Matchday programme (Atlas FC) | Most memorable; can distract from hiring | Borrow large numerals and one stripe |
| Polish the current look | Cheapest; stays interchangeable and leaves project pages weak | Rejected |

## Visual rules

| Element | Rule |
|---|---|
| Red | Fills keep the current red. Text uses a separate token that passes AA |
| Where red text appears | Links, active navigation, hero name, large numerals. Not on labels or every heading |
| Type | Montserrat for headings and numerals, Inter for all body text including articles |
| Type sizes | 12, 14, 16, 18, 20, 24, 32, 48, 72px. Nothing below 12px |
| Muted text | Two roles only: muted (75%) and subtle (65%) |
| Surfaces | Hairlines and space before cards. No glass, no logo wall |
| Signature | One red-black-red stripe, used in the home hero and at the end of project pages only |
| Motion | 200ms for state changes. No staggered entrances, no endless pulses |

Token values, checked against the current surfaces:

| Token | Dark | Light | Lowest contrast on base-100/200 |
|---|---|---|---|
| `--color-brand-text` | `oklch(0.66 0.19 28.1)` | `oklch(0.52 0.174 29.69)` | 4.86 / 5.27 |
| `--color-muted` | base-content 75% | base-content 75% | 8.04 / 7.05 |
| `--color-subtle` | base-content 65% | base-content 65% | 6.38 / 5.07 |

`brand-text` is not for base-300 (3.89 in dark).

## Publication pages

```
1440px
+-- 240 --+ 48 +-------- 720 --------+ 48 +-- 240 --+
| In this |    | Title               |    | On this |
| vault v |    | date, time, tags    |    | page  v |
|  ...    |    | [ image 720 x 309 ] |    |  ...    |
|  ...    |    | Photo by X, Unsplash|    |  ...    |
|         |    | First paragraph...  |    |         |
```

- The text column is always 45rem (720px) and always centred, with or without a vault. Hiding a rail never moves the text or the image.
- Rails appear from 86rem (1376px). They have no card: a title row with a chevron, then links. Hiding one folds the list and leaves its labelled title.
- Native `<details>` stays, so show/hide works without JavaScript. A small script remembers the choice.
- Below 86rem the bottom bar stays.
- The main image moves into the text column at 21:9 (16:9 on phones), down from 1376x590.
- Risk: wide tables, charts and code lose about 110px. Tables and code scroll sideways; diagrams already expand.

## Photo credits

- Credits belong to the image file, since one file serves up to seven entries. They live in one register, not in article frontmatter.
- A credited photo shows "Photo by **Name** on **Unsplash**" under the image, both linked.
- An own photo shows "Photo by Alberto Duran". An unknown one shows nothing. Never guess.
- None of the 18 stock files has a recoverable author. The owner supplies them; the register lists what is missing.

## Project pages

One shared structure, readable without technical knowledge until step 6:

1. **Promise**: one plain sentence, product image, primary button
2. **The problem**: who has it and what it costs them
3. **What it does**: three features, each with an image
4. **How it works**: three to five plain steps, no architecture diagram
5. **Proof**: up to three figures, or a working demo
6. **Under the hood**: today's technical sections, stack and diagrams, each collapsed
7. **Next**: live site, repository or article

Each project may set one accent colour for its numerals and stripe. Ravnary goes first as the pilot; the other seven wait for its approval. All new copy is drafted only from facts already on the page and is approved by the owner before merge. Pages without screenshots (Equilyze, Pressroom, Equity Valuation Engine, MLScraper) use their existing visuals until real ones exist.

## Home

Order: hero, featured projects, starred publications, professional profile, footer.

- The right column shows immediately, with no entrance animation or pulse, and stacks below the text on phones.
- The profile section becomes one solid band with a normal heading. Atlas FC statistics stay, without glass.
- The logo wall and the borrowed quote go. The footer filler becomes a positioning line. Draft: "Software engineer working across backend and frontend, on the way to software architecture."

## JavaScript rule

> Prefer solutions that need no JavaScript. JavaScript is allowed when it improves the page and a working no-JavaScript version exists. Where none is possible, show a `<noscript>` notice that says what is missing and links to the closest alternative.

Only the video player needs the notice today.

## Out of scope

- Existing files in `src/thejournal/`.
- `/profile/` logo walls: regrouping needs the owner to say what was built with each.
- `bloomwright-ui` fixes (diagram action-bar contrast, `glass` dark bug): separate repository. The app stops using glass.
- TypeScript 7, SSR, new npm packages.
- The Atlas photo's location metadata: the owner is fine keeping it.
