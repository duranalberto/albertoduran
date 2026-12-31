# Git Workflow

`main` is the only long-lived branch.

## Branches and Commits

- Branch from `main` as `<type>/<kebab-slug>`, for example `fix/header-padding`.
- Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<optional-scope>): <summary>`.
- Never run destructive Git commands or force push without explicit approval.
- On a rebase or merge conflict, stop and explain it rather than resolving it destructively.

## Before Merging

Run the checks that fit the change, as listed in [Testing Strategy](TESTING_STRATEGY.md#required-tests-by-change-type).

For changes that affect the built site, check the production output as well as the dev server:

```bash
npm run build
npm run preview
```

CI runs on pull requests and on pushes to `main`, and must pass.

## Journal Articles

Article changes come from the `albertoduran-journal` repo; `npm run check:journal` flags direct edits. See [Where Articles Are Edited](../content/THEJOURNAL_PUBLICATION_GUIDE.md#where-articles-are-edited).
