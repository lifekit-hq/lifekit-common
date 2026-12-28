# lifekit-common — AGENTS.md

## What this is

Shared design system and Angular component library for the lifekit-hq ecosystem: six lockstep-versioned packages published to GitHub Packages (`@lifekit-hq/tokens`, `charts-core`, `elements`, `ui`, `core`, `config`). Vision is waived until the design-vision decision is made, so scope is the package table below.

| Package                   | What                                                                                                                                                                                                 | Consumers                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `@lifekit-hq/tokens`      | Design tokens: `theme.css` (light/dark), Tailwind preset, self-hosted Instrument Sans, Source Serif 4 and Inter, brand mark, browser-chrome standard (`docs/BROWSER-CHROME.md`). Framework-agnostic. | All lifekit frontends (Angular)                               |
| `@lifekit-hq/charts-core` | Framework-free Chart.js config builders (zero `@angular/*`)                                                                                                                                          | `ui`, `elements`; finance-sentry, lifekit-dashboard (direct)  |
| `@lifekit-hq/elements`    | Framework-free Lit custom elements (`lk-*`), incl. PWA install/update/offline                                                                                                                        | finance-sentry, lifekit-dashboard, devclaw, backstage         |
| `@lifekit-hq/ui`          | Angular component library (`cmn-*` selectors), Storybook-first                                                                                                                                       | finance-sentry, lifekit-dashboard, devclaw, backstage, basket |
| `@lifekit-hq/core`        | Angular signal-store features and helpers                                                                                                                                                            | finance-sentry, lifekit-dashboard, devclaw, backstage         |
| `@lifekit-hq/config`      | ESLint / Prettier / Stylelint / tsconfig presets                                                                                                                                                     | lifekit repos (build-time)                                    |

Sole developer: Denys. Extracted from finance-sentry (`dsdevq-common`) on 2026-08-25.

## Commands

```bash
npm ci                   # setup: frozen install from package-lock.json
npm run storybook        # THE dev loop: develop components here, not in a host app
npm run test             # Vitest via @angular/build:unit-test (CI config) + node:test for tokens brand and config
npm run lint             # ESLint (angular-eslint) across all projects
npm run build            # build:brand, then ng-packagr: charts-core, elements, core, ui (order matters)
npm run build-storybook  # static Storybook catalog (deployed to Pages on merge)
npm run check:roster     # fails a new component, directive or element (docs/component-roster.json)
npm run check:drift      # design-drift scan of source; CI fails on any finding, no baseline (rules in docs/BROWSER-CHROME.md)
npm run design:scan      # impeccable detector over source (+ `-- --storybook <url>`); findings must be justified in docs/design-baseline.json
```

Verify gate, run before any pull request (`ng` is local-only: `node_modules/.bin/ng`):

```bash
npm run build && \
node_modules/.bin/ng test @lifekit-hq/charts-core --configuration ci && \
node_modules/.bin/ng test @lifekit-hq/elements --configuration ci && \
node_modules/.bin/ng test @lifekit-hq/ui --configuration ci && \
node_modules/.bin/ng test @lifekit-hq/core --configuration ci && \
npm run test:tokens && \
node_modules/.bin/ng lint && \
npm run consumer-type-check && \
node_modules/.bin/ng run "@lifekit-hq/ui:build-storybook"
```

## Where truth lives

- Layout: `projects/tokens` (`@lifekit-hq/tokens`), `projects/config`, `projects/ui` (also the Storybook host), `projects/core`, `projects/charts-core`, `projects/elements`; `fixtures/` holds the consumer type-check harness (npm pack, then compile); `specs/` holds speckit feature artifacts.
- Tokens: `projects/tokens/theme.css` is the canonical token file and stays framework-agnostic: plain custom properties and keyframes, no Tailwind directives, no framework imports. Those live in each consumer's entry stylesheet (Storybook's is `projects/ui/.storybook/storybook.css`). `projects/ui/src/styles/theme.css` is a thin re-export; edit tokens only in the tokens package.
- Mandatory gates: after modifying any `.ts` file run `npx eslint <file>` from the repo root and fix every error before moving on. Use `inject()`, `ChangeDetectionStrategy.OnPush`, no `standalone: true` boilerplate, explicit access modifiers, no magic numbers, and the `cmn-` selector prefix. Every component ships a `*.spec.ts` (Vitest, meaningful branches covered) and a `*.stories.ts`. Prettier uses `prettier.config.mjs`, which re-exports `@lifekit-hq/config/prettier`; never add a local override.
- Storybook-first: new components and component changes are developed and reviewed in Storybook. If a change cannot be shown in a story, add the story that shows it. The hosted catalog is the reference other lifekit projects design against.
- Components: every exported component ships a `*.stories.ts` covering its real states and a `*.spec.ts` for what a story cannot assert. Infrastructure that exists only behind a service (dialog and drawer containers, the command palette) gets one launcher story per service.
- The library has stopped growing: a new generic control comes from Angular Material in the app that needs it (themed by `@lifekit-hq/tokens/material-bridge.css`), a piece only one app uses lives in that app, and a control needing real rework is rebuilt over Angular Material or Angular Aria. `npm run check:roster` fails anything else ([`docs/STRATEGY.md`](docs/STRATEGY.md)).
- Consumers: check what each consumer uses before adding surface area. `docs/CONSUMER-GAP-AUDIT.md` predates backstage and basket adopting the library.
- Root Markdown: `README.md`, `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`, `CHANGELOG.md` (release-please-owned), plus the impeccable design context `PRODUCT.md` and `DESIGN.md`, which the engine reads from the root. Durable docs go in `docs/`.
- Next builds: CI's last job, `next-publish` in `.github/workflows/ci.yml`, runs on a push to `main` after every other CI job that runs on a push passes; when the push changes a package it publishes all six packages as `<next patch>-next.<CI run number>` (for example `7.1.1-next.42`) with `npm publish --tag next`, so `latest` stays on the stable release. `scripts/next-build.mjs guard` fails the job on a publish without `--tag next`, `scripts/test/next-build.spec.mjs` fails when a CI job is missing from its `needs`, and the newest 10 versions per package are kept. It is not a `workflow_run` workflow: Scorecard scores that checkout as dangerous, failing Health's A9. An app waiting on a fix pins one exact next version for every `@lifekit-hq` package it uses; Dependabot moves it back to the next stable release. A release now is kept for a fix that app users are hit by.
- Releases: release-please keeps the release pull request (lockstep version bump across all packages, `CHANGELOG.md`) through the shared workflow; the weekly release merges it on Mondays. Merging the release tags it and publishes all six packages to GitHub Packages.
- Further reading: `docs/BROWSER-CHROME.md` (brand mark, icon set, theme-color, head and manifest standard), `docs/PHONE-CONTRACT.md` (what the app shell guarantees on a phone), `docs/CONSUMER-GAP-AUDIT.md`, `projects/elements/README.md` (Lit element conventions).

## Deprecate first

A change that would make an app change its code, config or checks ships first as a `feat` (a minor): the old way keeps working, is marked deprecated naming its replacement, and gets a row in `docs/NEXT-MAJOR.md` in the same pull request (the deprecation, the minor that added it, its replacement). Mark TypeScript with `@deprecated`, a token or CSS name with a `Deprecated:` comment saying it goes in the next major, and a lint rule that would start failing apps by shipping it at `warn`, with a row for its move to `error`. Whether a change is a patch, minor or major follows the "what counts as what" table in the shared standard (`REPO-STANDARD.md` in `lifekit-hq/.github`); it is not restated here.

The next major (8.0.0) comes no earlier than 90 days after 7.0.0, so not before Mar 24, 2027. It removes everything listed in `docs/NEXT-MAJOR.md` in one breaking change, with one `docs/MIGRATING-TO-8.md`. Do not mark a commit breaking before then; an exception needs the owner's approval before merge.

## Held paths

Changes to these wait for the owner's click before merge, because they decide what is published or which credentials run:

- `.github/workflows/`
- `release-please-config.json` and `.release-please-manifest.json`

## Gotchas

- `sideEffects` in `projects/elements/package.json` must name the _built_ bundle (`./fesm2022/lifekit-hq-elements.mjs`), not `src/` paths. ng-packagr copies the field verbatim, and `sideEffects: false` or non-matching paths silently drop `customElements.define` calls in Rollup and Vite production builds.
- Build order: charts-core before elements, elements before ui (tsconfig `paths` point at `dist/`).
- The `overrides` in `package.json` other than lucide-angular's force security fixes that no dependent's range reaches yet. JSON carries no comments, so `osv-scanner.toml`'s header records why each is safe and when it goes.
- Elements are Lit with token-only theming (`var(--token, fallback)`) and no Tailwind in shadow DOM.
- VRT baselines are `*-win32.png`; the owner runs VRT on Windows. Container-pinned Linux baselines are a follow-up and are not in the verify gate.
- Vitest browser mode writes failure screenshots to `__screenshots__/` next to the failing spec; the directory is gitignored.
- `.claude/skills/impeccable/scripts/live-browser.js` is a vendored engine file of 13,532 lines. It is listed in the standard's file-size exceptions at that length and may not grow; it is not a product file.
