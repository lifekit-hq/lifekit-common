# lifekit-common

Shared lifekit design system: tokens, Angular components (Storybook-first) and tooling presets for lifekit-hq.

lifekit-common is the one place the lifekit frontends take their design tokens, components,
signal-store helpers and lint, Prettier, Stylelint and tsconfig presets from. It does not hold
app-specific screens, data or back-end code. The UI/UX policy every component and app follows, with
the principle each rule sits under and the check that enforces it, is
[docs/design/guardrails.md](docs/design/guardrails.md).

It was extracted from [finance-sentry](https://github.com/lifekit-hq/finance-sentry)
(`frontend/projects/dsdevq-common`) per lifekit-common#1.

## Install

```bash
npm ci
```

The six packages are published to GitHub Packages under the `@lifekit-hq` scope. The lockfile pins
every dependency, so `npm ci` installs the exact versions CI tests. It installs under npm 10 (Node
22, which CI runs) and npm 11 (Node 24); `npm run check:lockfile` checks it with npm 11, and CI runs
that check on every change.

## Usage

```bash
npm run storybook   # the component catalog: develop components here
npm run test        # the unit suites
npm run build       # build the packages, in order
```

| Package                   | What it is                                                                                                                                                             | Consumers                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `@lifekit-hq/tokens`      | CSS custom properties (`theme.css`, light and dark), a Tailwind preset, self-hosted Instrument Sans, Source Serif 4 and Inter, and the brand mark. Framework-agnostic. | Every lifekit frontend (Angular)                              |
| `@lifekit-hq/charts-core` | Framework-free Chart.js config builders                                                                                                                                | `ui`, `elements`; finance-sentry, lifekit-dashboard           |
| `@lifekit-hq/elements`    | Framework-free Lit custom elements (`lk-*`), including the PWA install, update and offline pieces                                                                      | finance-sentry, lifekit-dashboard, devclaw, backstage         |
| `@lifekit-hq/ui`          | Angular component library (`cmn-*` selectors), developed Storybook-first                                                                                               | finance-sentry, lifekit-dashboard, devclaw, backstage, basket |
| `@lifekit-hq/core`        | Angular signal-store features and helpers, including errors, formatters, preferences and routing                                                                       | finance-sentry, lifekit-dashboard, devclaw, backstage         |
| `@lifekit-hq/config`      | Shared tooling presets: ESLint (with the `lifekit/*` guardrail rules), Prettier, Stylelint, base tsconfig                                                              | lifekit repos (build-time only)                               |

[Testing](docs/TESTING.md) explains the browser-based unit and end-to-end suites. The PWA pieces
the packages share, and the checklist for shipping an app as one, are in [PWA](docs/PWA.md).

## Next builds

Stable releases are the Monday release on the npm tag `latest`. Every push to `main` that changes a
package also publishes an experimental build of all six packages on the tag `next`, named for the
patch after the current stable plus a run counter, such as `7.1.1-next.42`. GitHub Packages keeps the
newest 10 per package. Ranges such as `^7.1.0` never match a prerelease, so an app gets a next build
only when it names one.

To wait on a fix without a release, pin the exact version in the app's `package.json` for every
`@lifekit-hq` package it uses, with no `^` or `~`, for example `"@lifekit-hq/ui": "7.1.1-next.42"`.
Dependabot moves the app back to the next stable release when one ships. A manual release now is kept
for a fix that people using an app are hit by; anything that can wait goes out in the Monday release.

## Status

| Capability                | Tier       |
| ------------------------- | ---------- |
| `@lifekit-hq/tokens`      | production |
| `@lifekit-hq/charts-core` | production |
| `@lifekit-hq/elements`    | production |
| `@lifekit-hq/ui`          | production |
| `@lifekit-hq/core`        | production |
| `@lifekit-hq/config`      | production |

## Contributing

Ask questions in [the issues](https://github.com/lifekit-hq/lifekit-common/issues). Pull requests are
accepted; see the [contributing guide](https://github.com/lifekit-hq/.github/blob/main/CONTRIBUTING.md)
and the [code of conduct](https://github.com/lifekit-hq/.github/blob/main/CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © lifekit-hq
