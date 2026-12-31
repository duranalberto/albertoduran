# Roadmap

Planned work only.

## Contact Form

- **Priority:** High
- **Goal:** A lightweight contact workflow that keeps the static-first architecture.
- **Likely approach:** A small client-side form enhancement plus a Cloudflare-backed endpoint.
- **Notes:** Evaluate Cloudflare Turnstile for spam protection.

## Analytics

- **Priority:** Medium
- **Goal:** Privacy-friendly analytics with minimal JavaScript cost.
- **Likely approach:** Plausible Analytics or a similarly lightweight provider.
- **Constraint:** Add no tracking until the privacy and performance tradeoffs are accepted.

## Journal Search

- **Priority:** Low
- **Goal:** Make long-form journal content easier to discover.
- **Likely approach:** A static search index, such as Pagefind.
- **Constraint:** Keep the output static and search code out of initial page rendering.

## Broader QA Coverage

- **Priority:** Medium
- **Candidates:** More browsers and devices, and Markdown/content linting.
