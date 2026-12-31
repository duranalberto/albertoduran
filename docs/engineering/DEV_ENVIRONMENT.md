# Development Environment

Development runs natively on macOS with Node 22, pinned by `mise.toml` and `.nvmrc`.

```sh
mise install
npm install
npm run dev
```

For end-to-end tests, install the browser once with `npx playwright install chromium`. CI runs them on Linux.

## VS Code

- `.vscode/extensions.json` lists the recommended extensions.
- `.vscode/settings.json` turns on format on save, ESLint fixes and import sorting, Tailwind CSS support for Astro and MDX, and the spell checker dictionary `.vscode/dictionary.txt`.
- `.vscode/launch.json` has an "Astro: dev" launch configuration.
