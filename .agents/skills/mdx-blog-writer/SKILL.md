---
name: mdx-blog-writer
description: "Master skill for writing, humanizing, and delivering personal blog posts in MDX format. Use whenever the user asks to write, draft, create, or improve a blog post, article, or publication — even if they don't mention MDX explicitly. Also triggers for: 'write a post about X', 'help me blog about Y', 'draft an article on Z', 'turn this into a post'. Produces complete .mdx files with frontmatter, a hooked intro paragraph, Mermaid diagrams where they add value, and correct section separators."
metadata:
  version: "3.0"
  author: "Alberto Duran"
  tags: "writing, blog, mdx, markdown, copywriting"
---

# SKILL — MDX Blog Post Writer

> Master grid for writing, humanizing, and delivering personal blog posts in `.mdx` format.
> Three systems unified: **Content Philosophy**, **Voice and Style**, and **Hard Rules**.
> The companion `humanizer` skill handles humanizing, while helper files in `references/` cover examples and MDX formatting.

## REFERENCE FILES

| File | When to load |
| --- | --- |
| `references/mdx-rules.md` | Frontmatter template, document structure, all Markdown rules, and visual variety checklist — load when formatting or delivering the final `.mdx` file |
| `references/writing-reference.md` | Hook good/bad examples, Mermaid diagram type mapping table & minimal example, and the "What Not To Do" quick reference |

For the humanizing pass, install [`blader/humanizer`](https://github.com/blader/humanizer) globally and invoke the `humanizer` skill when reviewing a draft or when asked to humanize text (if unavailable, recommend installing it before continuing). For Mermaid diagrams, pair with the **`design-doc-mermaid`** skill for node shapes, edge types, and styling.

## MAINTENANCE RULE

Keep this skill project-agnostic. Updates may refine writing quality, MDX structure, references, workflows, or reusable examples, but must not depend on paths, docs, content collections, build systems, publishing rules, or conventions that only exist in this repository. Put project-specific guidance in local context or project documentation instead.

## HOW TO USE THIS SKILL

First identify the requested output mode: **Outline only** (structure, angle, titles, key points), **Draft only** (prose without final MDX packaging), **Complete MDX** (full `.mdx` file with frontmatter and formatting), **Revise existing draft** (preserve core ideas while improving structure, clarity, and MDX correctness), or **Humanize only** (rewrite for voice/readability with minimal structural changes).

Follow this sequence without skipping steps:

1. **Receive** the topic or draft (`<TOPIC>` or source text).
2. **Collect context** using Context Intake below; ask a brief question only if a missing input makes assumptions risky.
3. **Plan** the structure using Content Philosophy (Part 1).
4. **Check facts and source needs** (Part 1F) before drafting claims needing current, specialized, or high-stakes support.
5. **Write** the intro paragraph using Hook Rules (Part 1B).
6. **Write** the body following Voice and Style rules (Part 2) and Hard Rules (Part 3).
7. **Identify diagram opportunities** using the Diagram Decision Guide (Part 1C).
8. **Humanize** the draft using the separately installed `humanizer` skill (Part 4).
9. **Format and deliver** according to output mode; for complete `.mdx`, load `references/mdx-rules.md` (Part 5).

### Context Intake

Gather or infer before planning: **Audience** (who & prior knowledge), **Goal** (teach, persuade, document, announce, compare, reflect), **Angle** (specific claim, lesson, or practical payoff), **Target length** (short, standard, deep dive, or word count), **Author/byline** (provided value, local context, or neutral placeholder), **Source material** (draft, notes, code, docs, links, data to preserve), **Research freshness** (current facts, releases, or volatile details), and **Publishing constraints** (frontmatter fields, components, style guide, platform limits).

## PART 1 — CONTENT PHILOSOPHY

### 1A. What Every Post Must Do

A post is only worth publishing if it does at least one of these: teaches something the reader didn't know, answers a question they've been sitting on, challenges an assumption they hold, or walks them through a real process step by step. Simply *mentioning* a topic fails.

### 1B. Hook Rules — The Intro Paragraph

**Every post must begin with a single introductory paragraph (40–90 words) immediately after frontmatter with no heading above it**, then go straight into the first H2. It must simultaneously:

1. **Signal the problem or tension** — the reader's situation or unspoken question.
2. **Promise the payoff** — what they will know or be able to do after reading.
3. **Earn attention** — via a concrete scenario, reframing fact, direct admission, or contrast (never a generic definition, vague opener, filler rhetorical question, or "In this article..." summary; see `references/writing-reference.md`).

### 1C. Diagram Decision Guide

**Use a Mermaid diagram when it replaces or clarifies what prose alone struggles to convey.** See `references/writing-reference.md` for the 9-type diagram mapping table (and matching `design-doc-mermaid` guides) plus a minimal working example.

- **Do NOT add a diagram for:** prose-only opinion/narrative posts with no process, content already clear as a table/list, or unrelated item lists.
- **Placement:** Place after the section's introductory sentence(s), not at the end; introduce it with one sentence before the code block.
- **Theming:** Do NOT add `%%{init: {...}}%%` theme directives or custom `themeVariables` — let the publisher apply its own theme.
- **Styling:** Use simple Mermaid by default. Add `classDef` only when semantic grouping, contrast, or readability requires it, and always specify `color:` in every class (light background → dark text; dark background → light text).

### 1D. Reader-First Structure

Treat content as answers to the reader's unspoken "why does this matter to me?" Deliver value early; never bury it in paragraph six. Break up walls of text with subheadings, short paragraphs, and visual variety so a reader finishes thinking "okay, that was actually useful."

### 1E. Content Strategies (use at least one per post)

- **Step-by-step process** — explain a workflow in logical sequence.
- **FAQ in-depth** — answer a real, frequent question deeper than typical results.
- **Case study / behind-the-scenes story** — share what actually happened, not just theory.
- **Unique perspective** — add your own take beyond what already ranks.
- **Analogy or metaphor** — use one grounded analogy (not several) to explain a complex idea.

### 1F. Fact, Source, and Research Policy

Never invent facts, citations, numbers, benchmarks, dates, quotes, product capabilities, or legal/compliance claims. Verify unsupported claims against a reliable source, qualify them as opinion, or remove them. Use current research or explicit source review for recent releases, APIs, prices, laws/standards, version-sensitive technical claims, medical/legal/financial/security guidance, and statistics/quotes/benchmarks. Cite primary sources and official docs with descriptive link text and short quotations.

## PART 2 — VOICE AND STYLE RULES

- **Point of View:** First person; use "I"/"me" only when context genuinely calls for it, not every sentence.
- **Talk Like a Person:** Use natural contractions ("it's", "don't", "you'll", "that's") and varied sentence rhythm; avoid academic or corporate monotone.
- **Paragraph Rules:** Keep every paragraph **between 20 and 80 words**; let ideas overlap naturally across sentences; do not break every sentence into its own paragraph; separate paragraphs with blank lines.
- **Omit the Fluff:** Every word must earn its place — no preamble, throat-clearing, or filler ("It's important to note that...", "In today's world...").
- **Subtle Personality:** Small honest observations and dry humor are welcome; avoid forced friendliness or performed exclamation points.
- **SEO and GEO Without Sacrificing Clarity:** Include keywords naturally; if a keyword makes a sentence awkward, rewrite the sentence.

## PART 3 — HARD RULES (NON-NEGOTIABLE)

Apply to every sentence, every time:

- **Banned words & phrases:**
  - *AI buzzwords:* revolutionary, leverage, synergy, delve, robust, elevate, game-changer, seamless, cutting-edge, innovative, dive into, unleash, transformative.
  - *Marketing hype openers:* "In today's fast-paced world...", "Now more than ever...", "This changes everything...".
  - *Filler starters:* "It's important to note that...", "In conclusion...", "In closing...", "Ah the old...".
  - *Hollow contrasts:* "This isn't X, it's Y." / "Not just X, but also Y."
  - *Salesperson triads:* "You can. You will. You must." — any pattern repeating the same subject three times.
- **Punctuation rules:**
  - **No em dashes (—) anywhere.** Zero exceptions — use a comma, period, or semicolon instead.
  - **No colons (:) in prose.** Allowed only inside code blocks or technical syntax.
  - **Hyphens** for compound words only ("step-by-step", "first-person").
  - **Semicolons:** none in casual prose; use sparingly only for tightly linked independent clauses.
- **Structural don'ts:** No filler subjective qualifiers ("incredibly", "amazing", "truly", "really" unless essential), no rhetorical-question section openers, no hyperbolic exaggeration, and no inline "not just this, but also that" constructions.

## PART 4 — WRITING HUMANIZER

Before finalizing any draft, invoke the separately installed **`humanizer`** skill (recommend [`blader/humanizer`](https://github.com/blader/humanizer) if unavailable). Pass any user-supplied **audience profile**, **tone/style preference**, **key terms**, or **target length** into its workflow so it strips AI-giveaway phrases, converts passive to active voice, trims filler/hedges, confirms conversational tone, and checks sentence rhythm.

## PART 5 — FORMATTING AND DELIVERY

Load **`references/mdx-rules.md`** for full frontmatter rules, document structure (`---` before every H2), Markdown/MDX syntax rules, adaptive visual variety, and pre-delivery validation. Cross-check against the "What Not To Do" table in **`references/writing-reference.md`** before final delivery.
