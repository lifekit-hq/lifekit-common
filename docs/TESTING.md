# Testing

`npm run test` runs the unit suites for all four buildable packages through
`@angular/build:unit-test` (Vitest) **in headless Chromium**. The `pretest` script fetches the
browser binary first, so the one command is self-sufficient locally and on CI.

**Why a real browser is the default.** This is a design system: components size themselves from
layout, charts paint to `<canvas>` through Chart.js, and the Lit elements in
`@lifekit-hq/elements` live in shadow DOM styled entirely by CSS custom properties. jsdom has no
layout engine and no `ResizeObserver`, so those are exactly the behaviours it cannot observe —
under jsdom we either left them unasserted or stubbed the platform until the assertion went
vacuous. Chromium costs about six seconds more on the largest suite (`ui`: 51s → 57s), which is a
cheap price for tests that run in the environment the packages actually ship into.

The suites briefly ran under jsdom, with a no-op `ResizeObserver` stub, because a build sandbox
of the day had no Chromium. That was an environment workaround rather than a decision about the
library, and it is reverted: there is no jsdom configuration left to fall back to.

Browser-rendered proof above the unit layer lives in Playwright suites under `projects/ui/e2e/`
(`playwright.smoke.config.ts` against the built Storybook bundle, `playwright.config.ts` for
visual regression, `playwright.phone.config.ts` for the phone conformance suite via
`npm run test:phone`). Those run against the catalog, not the sources, and are not part of
`npm run test`. The phone suite checks `docs/PHONE-CONTRACT.md`; CI runs it with
`PHONE_CONFORMANCE=gate`, which makes every check except the advisory ones fail the build.

`playwright.a11y.config.ts` (`npm run test:a11y`) is the accessibility gate: axe-core (WCAG 2.2 AA)
over every story in light and dark. A serious or critical violation fails CI unless
`projects/ui/e2e/a11y/a11y-exceptions.json` lists it with a one-line reason. Fix violations in the
component, not in the story.

CI also runs `npm run test`, `npm run check-strategy` and the source half of `npm run design:scan`
on Windows (the `windows` job in `.github/workflows/ci.yml`), so a test or script that only works
on a POSIX host fails before merge. The usual causes: comparing a path from `relative()` or
`join()` against forward slashes (convert it with `.split(sep).join('/')` first), starting `npm`
or another `.cmd` shim by name with `execFile` or `spawn` (only a shell can start one), and
starting a `#!/bin/sh` script (the impeccable launcher has `impeccable.cmd` beside it for Windows).
A suite that cannot run there says so with a `skip` naming the platform, as
`projects/tokens/test/baseline-flow.spec.mjs` does.
