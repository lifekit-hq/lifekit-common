# @lifekit-hq/tokens

Design tokens for the lifekit ecosystem, framework-agnostic.

- `theme.css`: CSS custom properties. The light theme is the default (`:root` and
  `[data-theme='light']`); the dark theme applies under `[data-theme='dark']`. The file has no
  `prefers-color-scheme` media query. To follow the OS, the app sets `data-theme` on `<html>`: the
  pre-paint script in `brand` does it before first paint, and `ThemeService` keeps it live. It also owns the font (`--font-sans`, `--font-mono`),
  radius (`--radius-sm/md/lg` are 4/8/12px and `--radius-full` is the pill), shadow (`--shadow-sm/md/lg`) and touch-target (`--size-touch`,
  44px) tokens and
  `--color-surface-hover`, each light and dark where themed. It sets `color-scheme` per theme, and
  the `html` background and text colour, so the canvas follows the active theme. A
  `prefers-reduced-motion` block suppresses transitions and decorative animation. Looping loading
  spinners (`animate-spin`, `animate-cmn-spin`) are exempt; pulses settle. It also owns the motion
  tokens (`--cmn-duration-short|medium|long`, 150/240/400ms; `--cmn-ease-standard|decelerate|accelerate`
  are the everyday curves and `--cmn-ease-expressive-standard|decelerate|accelerate` the expressive
  ones; the old `--cmn-ease-emphasized-*` names are deprecated aliases), the layout sizes
  (`--cmn-size-xs|sm|md|lg`, 24/32/40/44px), the field geometry (`--cmn-field-bg`) and the skeleton
  colours (`--color-skeleton`, `--color-skeleton-sheen`, derived from the surface tokens so a seed
  carries through) with the `.cmn-skeleton-sweep` block `cmn-skeleton` draws. The page rhythm
  tokens (`--cmn-page-gutter`, `--cmn-title-gap`, `--cmn-section-gap`, `--cmn-group-gap`,
  `--cmn-control-h`) set the composed page: 16/16/32/12/44px on a phone, the gutter 32px and the
  title gap 24px from 768px; the control height is 40px from 768px. `cmn-page` reads them; values and
  rules: the Layout section of [`DESIGN.md`](../../DESIGN.md#layout).
- `presets/<id>.css`: design presets, a look the whole library can wear, chosen by `data-preset` on
  `<html>` next to `data-theme`. No attribute means Warm, the unscoped base of `theme.css`. Calm is the second look every app offers, `data-preset="calm"`. A look sets the neutral surfaces, text and borders; the app's seed sets accent and chart colour. A preset overrides token names under `:root[data-preset='<id>']` and loads its own font. `theme.css` imports every preset, so an app imports no preset stylesheet. The contract and the per-preset
  test are in [`presets/README.md`](presets/README.md); `DESIGN.md` has the Presets section. The
  Lit elements' spacing (`--space-1..4`, 4/8/12/16px) is defined in `theme.css` so a preset can
  reset it. The pre-paint script sets `data-preset` from `cmn-preset`; a stored `warm` removes the attribute, so it beats an app's own default.
- `tailwind`: a Tailwind preset mapping the tokens onto the `cmn-*` scale (`duration-cmn-short|medium|long`,
  `ease-cmn-standard|decelerate|accelerate`, `bg-skeleton`). Its fonts, radii,
  shadows and `cmn-touch` size read the `theme.css` custom properties, so a value change lands in `theme.css` only.
  The rhythm tokens are spacing steps of the same name (`px-cmn-page-gutter`, `mb-cmn-title-gap`,
  `gap-cmn-section-gap`, `gap-cmn-group-gap`, `h-cmn-control-h`), added beside Tailwind's defaults.
  Every colour is the plain `var(--color-*)` and takes an opacity modifier too: `border-status-warning/40`
  and `bg-status-error/[0.04]` compile to `color-mix(in srgb, var(--color-status-warning) 40%, transparent)`,
  so they follow the theme. (Tailwind 3 silently drops a modifier on a bare `var()` colour, and the
  border then falls back to Preflight's gray-200 in both themes; a test fails on that.) A utility with
  no modifier stays the plain custom property. Chosen over replacing the component classes with
  dedicated border tokens because it fixes the class for every consumer, not only the places the
  library used it. `max-w-prose` is 48ch, not Tailwind's 65ch: Instrument Sans fits about 1.55
  characters of English in a `ch`, so 65ch runs lines of 91 to 102 characters and fails the route
  scan's `line-length` aim of under 80, while 48ch keeps real copy at 75 or fewer. `cmn-prose`, the
  empty state and an app's own `max-w-prose` all read this one value.
- `fonts.css`: self-hosted Instrument Sans (`--font-sans`) with Commissioner for the Cyrillic, ₴ and ʼ it lacks, and Source Serif 4 (`--font-display`, for display, headline and big figures), all variable, and IBM Plex Mono for code (`--font-mono`). No font CDN.
- `brand`: the lifekit mark and the browser-chrome standard. That covers per-app icon sets under
  `brand/<app>/`, `brand/head.html`, `brand/manifest.fragment.json`, the pre-paint theme script
  (`brand/theme-init.js`) with its CSP hash, Node helpers, a Vite plugin
  (`brand/vite`), the browser-safe mark geometry (`brand/mark`: `markSvg`, `seedMarkColors`; per-app
  glyphs `lk`, `fs`, `dc`, `bk`), the `lifekit-chrome-check` drift check and the `lifekit-theme-sync` bin. See
  [`docs/BROWSER-CHROME.md`](../../docs/BROWSER-CHROME.md).
- `material-bridge.css`: the Angular Material system and component tokens mapped onto the theme,
  so Material controls take Warm or Calm, light and dark, increased contrast and the app's accent.
  New controls come from Angular Material rather than this library. An app imports the bridge after
  `theme.css` and its seed, and calls no `mat.theme()`, which would override it. Ripples are off and
  the control height is the look's (`--cmn-control-h`); use `appearance="outline"` form fields. It is
  generated from `scripts/material-bridge-map.mjs`; see the `Foundations/Angular Material` story.
- `engine`: the seed engine, plain zero-dependency ES modules with types
  (`@lifekit-hq/tokens/engine`). `derive({seed, mode, contrast})` turns one colour into
  the whole `--color-*` palette, every pair solved to its WCAG floor. It also exports the app
  seeds, the picker presets (used by `<lk-theme-picker>`) and the per-device storage helpers that
  `ThemeService.setSeed()` and the pre-paint script share. What each role is for and where the accent
  may appear: [`docs/design/patterns.md`](../../docs/design/patterns.md#colour).
- Fixed-meaning colours (`--color-asset-equity|crypto|cash`, `--color-gain|loss`,
  `--color-flow-in|out`, `--color-flow-in-fill|flow-out-fill`, `--color-category-1`…`category-14` and
  `--color-category-other`, also Tailwind colours of the same name): set in `theme.css` for light
  and dark, never derived by the engine or set by a seed. `FIXED_COLOUR_NAMES` from `engine` lists
  them and `CATEGORY_COLOUR_NAMES` the categorical palette in index order. `flow-in|out` are the text
  grade (gain and loss); the `-fill` pair is for bars and dots, a lightness gap apart. Categories are
  a fixed palette a host maps its category keys onto, not a seed-derived series.
- `seeds/<app>.css`: each app's palette (`fs`, `lk`, `dc`, `bs`, `bk`) for light, dark and
  `prefers-contrast: more`, generated from the engine by `scripts/build-seeds.mjs`
  (`npm run build:seeds`). It also sets `--app-seed` on `:root` to the seed, which
  `cmn-appearance-settings` reads as its default `appSeed`. Import it after `theme.css`; with none, the app
  gets the default (finance-sentry's petrol) palette.
- `drift`: `lifekit-chrome-check drift <path>…`, a static scan of an app's source for what
  bypasses these tokens (font, colour, text size, radius, root font size, layout transitions,
  spacing) and error copy that says "please" or "invalid". In an app it also fails one that
  overrides the default design, trails the latest release by more than one minor, imports
  `ThemeService` or defines its own account service, with a time-limited waiver file for a
  justified exception, and warns on a `black-translucent` iOS status bar until the next major makes
  that fail too. Run it in CI; it exits 1 on any finding. Rules and options: the "Design drift check" section of
  [`docs/BROWSER-CHROME.md`](../../docs/BROWSER-CHROME.md). Rule logic adapted from impeccable
  (Apache-2.0), see [`NOTICE.md`](NOTICE.md).
- `icons`: `lifekit-chrome-check icons <path>…`, a static scan of an app's source for Lucide icon
  names that `<cmn-icon>` would render empty (outside the library's subset and the app's own
  `provideLucideIcons`). Run it in CI; it exits 1 on any finding. Rules and fixes: the "Icon check"
  section of [`docs/BROWSER-CHROME.md`](../../docs/BROWSER-CHROME.md).
- `whats-new`: `lifekit-whats-new`, the bin that turns an app's `src/whats-new/notes.md` (and,
  optionally, its release-please `CHANGELOG.md`) into the `whats-new.json` that `cmn-whats-new` in
  `@lifekit-hq/ui` fetches, with `--check` for CI. The parser and the `WhatsNewData` types are
  `@lifekit-hq/tokens/whats-new`. Notes format and wiring: [`docs/WHATS-NEW.md`](../../docs/WHATS-NEW.md).
- `screen`: the screen-composition check (`@lifekit-hq/tokens/screen`), rules C0 to C10 over a
  rendered route: page template, one left edge, title clearance, control heights, stretched
  fields, uppercase labels, row-action noise and the rest. `checkScreen(page)` runs it from an
  app's Playwright e2e at `SCREEN_VIEWPORTS.phone` and `.desktop`; `lifekit-chrome-check screen
<url>…` runs it ad hoc (needs Playwright in the calling project). Wiring and rules:
  [`docs/SCREEN-CHECK.md`](../../docs/SCREEN-CHECK.md). `checkSkeleton(page, {url, hold})` is
  its sibling for loading states: it holds a route's data requests, measures the page's
  top-level sections as a skeleton and again once loaded, and fails any pair more than 8px apart.
  `defineScreenBaselines({test, expect}, {routes})` is the pixel sibling: every route at 390 and
  1280, light and dark, against committed Linux baselines, with the before and after images
  attached to any pull request that changes one
  ([`docs/SCREEN-BASELINES.md`](../../docs/SCREEN-BASELINES.md)).
  `defineRouteScans({test, expect}, {routes})` is the judge's sibling: every route at 390 and 1280,
  light and dark, once settled, frozen and read by the impeccable design judge and by axe-core
  ([`docs/ROUTE-SCAN.md`](../../docs/ROUTE-SCAN.md)).

```js
// tailwind.config.js
module.exports = {
  presets: [require('@lifekit-hq/tokens/tailwind')],
  content: ['./src/**/*.{ts,tsx,html}'],
};
```

```css
/* global stylesheet */
@import '@lifekit-hq/tokens/fonts.css';
@import '@lifekit-hq/tokens/theme.css';
@import '@lifekit-hq/tokens/seeds/lk.css'; /* your app's seed, after theme.css */
@import '@lifekit-hq/tokens/base.css';
```

`base.css` is optional plain CSS over the theme variables: box-sizing, thin theme-aware
scrollbars, accent colour on class-less links, a heading margin reset and a pointer cursor on buttons,
plus `.cmn-hit-slop`, which grows a small inline control (a link in a card) to the `--size-touch`
(44px) hit area without changing how it looks. Import it after `theme.css` so every app scrolls and
links the same way.

It also carries two text primitives, so an app does not re-spell their utilities. They are CSS
classes, not elements, because both style a native node the app must own: an `<a>` the router
turns into a `routerLink`, a `<pre>` whose text it interpolates. A custom element would hold that
node in its shadow tree, out of reach of `routerLink`.

- `.cmn-link` is the accent link: underlined on hover, with a `--color-border-focus` ring on
  keyboard focus. Modifiers `--primary`, `--secondary` and `--inherit` pick the text colour, and
  `--underlined` keeps the underline on, for a link inside running text. It sets no size or weight.
  Add `.cmn-hit-slop` to a small link on a phone, or `--row` to a link that is a row of its own
  (below md its line is 44px tall).
- `.cmn-code-block` is a monospace `<pre>` in a bordered box that wraps long lines instead of
  widening the page. `--cmn-code-block-max-height` caps it and makes it scroll; give that box
  `tabindex="0"` and an `aria-label`. `--bare` drops the box.

```html
<a class="cmn-link" routerLink="/goals/42">Goal 42</a>
<a class="cmn-link" href="https://github.com/..." target="_blank" rel="noopener noreferrer">PR</a>
<pre class="cmn-code-block">{{ log }}</pre>
```

The icons, head template and manifest fragment under `brand/` are generated from
`brand/mark.mjs`, `theme.css` and, for an app with its own colour, its `APP_MARK_SEEDS` seed by `scripts/build-brand.mjs` (`npm run build:brand` at the
workspace root, and automatically on `prepack`). Never edit them by hand.
