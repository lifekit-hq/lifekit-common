# Browser chrome standard

Every lifekit web app ships the same browser chrome: tab title, tab icon, install icons,
`theme-color`, web manifest and font. It's all one family, so a user with several lifekit apps
open sees the same tile and can tell the apps apart by the two letters on it.

Everything comes from `@lifekit-hq/tokens`:

| What                       | Where                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------- |
| Colours                    | `@lifekit-hq/tokens/theme.css` (the only source)                                       |
| Icon files, per app        | `@lifekit-hq/tokens/brand/<app>/` (on disk: `brand/dist/<app>/`; generated, see below) |
| Head template              | `@lifekit-hq/tokens/brand/head.html`                                                   |
| Manifest fields            | `@lifekit-hq/tokens/brand/manifest.fragment.json`                                      |
| Node helpers + drift check | `@lifekit-hq/tokens/brand`, `lifekit-chrome-check` (bin)                               |
| Design drift check         | `lifekit-chrome-check drift` (see the section below)                                   |
| Icon check                 | `lifekit-chrome-check icons` (see the "Icon check" section)                            |
| Vite plugin                | `@lifekit-hq/tokens/brand/vite`                                                        |
| Fonts                      | `@lifekit-hq/tokens/fonts.css`                                                         |

This page covers what the browser shows around the app. How the app itself behaves on a phone
(top bar, back, tabs, sheets, states) is the [phone app contract](PHONE-CONTRACT.md).

Apps never commit copies of icon files or colours. They import the package and add the head lines
below. A mark or colour change then ships as a lifekit-common release and reaches every app on its
next build.

## The mark

The mark is a lowercase two-letter monogram in white (`--color-text-inverse`) on the lifekit petrol
tile (the lifekit petrol `#175a6d`, a brand constant, corner radius 7 on a 32-unit grid). The tile is the family
and the letters name the app:

| `<app>` | Apps                           |
| ------- | ------------------------------ |
| `lk`    | Lifekit, the lifekit dashboard |
| `fs`    | Finance Sentry                 |
| `dc`    | Devclaw                        |
| `bk`    | Basket                         |

`lk`, `fs` and `dc` wear the shared petrol tile. An app with its own colour is listed in
`APP_MARK_SEEDS` (`projects/tokens/brand/tokens.mjs`): its tile is that seed's accent
(`--color-accent-default`) and its ink the matching `--color-text-inverse`, so `bk` is Basket's Violet
seed, not petrol. Its favicon, apple-touch and manifest icons are generated in that colour.

The mark is pure geometry with no `<text>`, so it renders identically as a favicon, where web
fonts never load. Stems sit on whole grid units, which keeps them crisp at 16 px.

**One source.** `projects/tokens/brand/mark.mjs` holds the tile and every app's glyph, with
colours passed in as parameters (read from `theme.css`; never literals). Every other file is derived
from it by `projects/tokens/scripts/build-brand.mjs`, which runs on `npm run build` and on
`prepack`, so every published tarball carries fresh output. Generated files are never committed
or hand-edited.

**Adding an app** means adding one glyph entry to `mark.mjs`: two letters drawn on the 32 grid
with stems on whole units, kept inside the safe zone (the build tests check it). An app that is not
petrol also gets one `APP_MARK_SEEDS` entry. Everything else follows from the build.

### The mark in the page and the chosen colour

A static icon cannot read the page's colours, so the build-time set always wears the app's own seed.
Two things follow the colour a user picks at runtime:

- **In the page**, draw the mark with `<cmn-app-mark />` (`@lifekit-hq/ui`), not
  `<img src="/favicon.svg">`. It is inline SVG in `--color-accent-default` / `--color-text-inverse`, so it
  follows the app's seed, the user's colour and light/dark. `provideAppMark('bk')` sets which mark is
  the app's own once; `<cmn-app-mark app="…">` overrides it for one place.
- **The tab icon**: `provideAppMark` also keeps the `image/svg+xml` favicon `<link>` on the user's
  colour (a `data:` URL, so `img-src` needs `data:`; pass `{followSeed: false}` to opt out) and puts
  the shipped file back when the colour is reset.

`favicon.ico`, the apple-touch icon and the PWA icons are files the OS or browser fetches once, so
they stay on the app's own colour; a user's colour never reaches them.

## Title

`{Page} · {App}`, for example `Accounts · Finance Sentry`. The landing route uses the bare app
name.

- The app name goes last so a narrow tab still shows the page.
- The separator is a middle dot `·` with a space on each side.
- Set the title per route: an Angular `TitleStrategy`, or `document.title` in React.
- The static `index.html` title is the bare app name. Inner routes must never keep it.

```ts
// Angular: one provider, from @lifekit-hq/core/routing
provideAppTitle('Finance Sentry'); // in the app's providers
```

`provideAppTitle(appName)` registers a `TitleStrategy` that sets `{deepest route title} · {appName}`.
A nested route without its own `title` inherits its parent's; when no route in the chain has a
title the tab shows the bare app name. Apps do not write their own strategy.

## Icon set

Every app serves these files from its site root:

| File                    | Spec                                                                                 | Why                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `favicon.svg`           | The mark, 32-unit viewBox.                                                           | Primary tab icon, sharp at every density.                                              |
| `favicon.ico`           | 16 + 32 px PNGs inside.                                                              | Fallback for browsers and tools without SVG favicons, and for `/favicon.ico` probes.   |
| `apple-touch-icon.png`  | 180×180, **opaque, full-bleed**: tile colour to the edges, glyph scaled ×4, centred. | iOS home screen. iOS rounds the corners itself, and transparency would render black.   |
| `icon-192.png`          | The mark (rounded tile, transparent corners).                                        | Manifest `purpose: any`: install prompt, desktop launchers.                            |
| `icon-512.png`          | The mark (rounded tile, transparent corners).                                        | Manifest `purpose: any`: splash screen, app stores.                                    |
| `icon-maskable-512.png` | Full-bleed like the touch icon, glyph inside the central 80% safe zone.              | Manifest `purpose: maskable`: Android crops it to circle or squircle without clipping. |

## theme-color

```html
<meta name="theme-color" content="#faf9f5" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#262624" media="(prefers-color-scheme: dark)" />
```

These are `--color-surface-bg` for the light and dark themes. The browser bar blends into the page
and the icon carries the brand; a petrol bar over the dark UI would be loud.

The media queries follow the OS only. `ThemeService` (`@lifekit-hq/ui`) closes the gap: whenever
it applies a theme, whether from a toggle, a stored choice or an OS change, it points every
`theme-color` meta at the active `--color-surface-bg`. Apps write no sync code of their own.

## Startup images

Apple HIG (Launching): the launch screen matches the first screen. An installed iOS app paints its
`apple-touch-startup-image` while it boots, and without one it paints a blank screen (a white flash
in dark mode). Each app declares one image **per colour scheme** for every device size it supports:

<!-- prettier-ignore -->
```html
<link rel="apple-touch-startup-image" href="/startup-light-1170x2532.png"
  media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait) and (prefers-color-scheme: light)" />
<link rel="apple-touch-startup-image" href="/startup-dark-1170x2532.png"
  media="(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait) and (prefers-color-scheme: dark)" />
```

The image is the first screen with no data: the `--color-surface-bg` fill of the scheme and the app
shell chrome. iOS picks the image by the device media query, so one link per device size.
`lifekit-chrome-check` reports a missing image per scheme; generating the images is the app's job, and the
head template does not emit them.

## Status bar

Leave out `apple-mobile-web-app-status-bar-style`. On current iOS, a Home Screen icon added while the
page asks for `black-translucent` opens with a viewport that starts under the status bar but ends a
status bar's height short of the screen's bottom edge (62pt on a 402 × 874pt iPhone). Nothing on the
page can paint in that band, so the tab bar floats above an empty strip, while the same page in Safari
is right (WebKit bugs [313800](https://bugs.webkit.org/show_bug.cgi?id=313800) and
[336512](https://bugs.webkit.org/show_bug.cgi?id=336512)). WebKit calls `black-translucent` deprecated
and asks pages to remove the key ([317153](https://bugs.webkit.org/show_bug.cgi?id=317153#c2)).

Without the meta, iOS lays the page out below the status bar, which takes the page's colour, and the
viewport reaches the bottom edge, where the tab bar sits and pads its labels above the home indicator.

- iOS fixes an icon's frame when the icon is added. An icon added under `black-translucent` keeps the
  short viewport after the meta is gone; remove the icon and add it again after the deploy.
- In an app, `lifekit-chrome-check drift` reports the meta with `content="black-translucent"` as the
  `status-bar-style` rule (App conformance, below). It only warns until 8.0.0, which makes it fail
  ([`NEXT-MAJOR.md`](NEXT-MAJOR.md)).

## Manifest (`manifest.webmanifest`)

| Field                      | Value                                         |
| -------------------------- | --------------------------------------------- |
| `name`                     | The app name (= the landing-route title)      |
| `short_name`               | ≤ 12 characters, so it is never truncated     |
| `id`, `start_url`, `scope` | `/`, or the base path the app is served under |
| `display`                  | `standalone`                                  |
| `theme_color`              | `#faf9f5` (the light `theme-color`)           |
| `background_color`         | `#faf9f5` (`--color-surface-bg`, light)       |
| `icons`                    | the three manifest icons above, and no others |

Off-token colours are not allowed. Other fields (`description`, `lang`, `shortcuts`, …) are fine.
`brandManifest({name, shortName})` from `@lifekit-hq/tokens/brand` builds this object, and
`manifest.fragment.json` holds the fixed fields for static manifests.

An app served under a sub-path (the devclaw console at `/console/`) passes that base path, and
`id`, `start_url` and `scope` all become it. The value is normalised to `/segment/` form
(`console` and `/console` both give `/console/`); anything that is not a plain path (a URL, a
query, `..`, whitespace) is rejected. The manifest icons follow it too: each `src` is prefixed with
the base path (`/console/icon-192.png`), so they resolve inside the scope. With the default `/` the
output is unchanged.

```js
brandManifest({name: 'Devclaw', basePath: '/console/'});
// id, start_url, scope: '/console/'; icons: '/console/icon-192.png', …
```

The static `manifest.fragment.json` always carries the default `/`; set those three fields and the
icon `src`s by hand in a static manifest. The icon files themselves stay at the root of the build
output, which is served under the base path.

## Head template

This is `@lifekit-hq/tokens/brand/head.html` with its `{App}` placeholder filled in. Place it
after `<meta charset>`:

<!-- prettier-ignore -->
```html
<title>Finance Sentry</title>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light dark" />
<meta name="theme-color" content="#faf9f5" media="(prefers-color-scheme: light)" />
<meta name="theme-color" content="#262624" media="(prefers-color-scheme: dark)" />
<link rel="icon" href="/favicon.ico" sizes="32x32" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
```

An app served under a base path prefixes the four link `href`s with it
(`/console/favicon.ico`, …); `headMarkup({title, basePath})` emits that form, and the generated
`head.html` is the root form shown above.

- `viewport-fit=cover` lets the app pad for notches with `env(safe-area-inset-*)`.
- `maximum-scale=1` stops iOS Safari zooming the page into a focused field. Deliberate pinch zoom
  stays (iOS ignores the cap for it), so never add `user-scalable=no`. Fields are also 16px on a
  phone, and the shell sets `touch-action: manipulation` against double-tap zoom.
- `color-scheme: light dark` gives native controls and scrollbars the right scheme before CSS loads.
- `sizes="32x32"` on the ICO stops Chrome from choosing it over the SVG.
- No other icon links, and no `data:,` placeholder.

Add the pre-paint theme script too, so the first paint already has the stored or OS theme. Never
copy it by hand: `@lifekit-hq/tokens` ships it, along with the hash your CSP needs.

```text
<script>/* the contents of @lifekit-hq/tokens/brand/theme-init.js, unedited, no added whitespace */</script>
```

- **Inline it from the package.** `brand/theme-init.js` is the exact script (the tag content is the file, byte for byte). `themeScriptTag()` and
  `THEME_SCRIPT` from `@lifekit-hq/tokens/brand` give the same text for a build step or Vite
  `transformIndexHtml`.
- **Pin its hash in the CSP.** `brand/theme-init.csp-hash.txt` (or `themeScriptCspHash()`) is the
  `script-src` source expression, e.g. `'sha256-…'`. The hash covers the exact bytes between the
  tags, which are the bytes of `theme-init.js`, so inline the file unedited. The hash only
  changes in a release that edits the script, and the release notes say so. `lifekit-theme-sync`
  keeps the page and the pinned value in step with the package (next section).
- **What it does.** It reads the `cmn-theme` key `ThemeService` writes (`light` | `dark`), falls
  back to the OS `prefers-color-scheme`, and sets `data-theme` on `<html>`. No stored choice means
  the `system` preference, which `ThemeService` then follows live. When the user picked a design
  preset on this device (`cmn-preset`, written by `PresetService`), it sets `data-preset` on
  `<html>` too. A stored `warm` is a choice, not an absence: it removes a `data-preset` the page
  ships as its own default, so a user who picked Warm on an app that defaults to Calm keeps it
  across reloads. A stored `linear`, Calm's former name, is read as `calm`. No stored preset touches
  nothing (no attribute is Warm, the default). When the user picked their own
  colour on this device (`cmn-theme-seed`), it also sets that palette inline on `<html>`, the
  variant for the active theme and `prefers-contrast`, so a custom colour never flashes the app's
  default first. The palette is set through the CSSOM, so `style-src` needs nothing new.

### Keeping the script in step

Angular's `index.html` has no include mechanism, so the script is written into the page between
two markers, and the `lifekit-theme-sync` bin (run from the app's frontend directory) does it
from the installed package. Put the markers in `<head>`; the second line is optional and keeps
Prettier from reflowing the script:

```text
    <!-- theme-init:start - generated from @lifekit-hq/tokens by lifekit-theme-sync; do not edit. -->
    <!-- prettier-ignore -->
    <script>…</script>
    <!-- theme-init:end -->
```

```bash
lifekit-theme-sync                                    # rewrite src/index.html
lifekit-theme-sync --check                            # exit 1 when it is out of sync (lint, CI)
lifekit-theme-sync --html src/index.html --csp ../docker/nginx.security-headers.conf
```

- `--csp <file>` (repeatable) also re-pins the hash: the one `'sha256-…'` source in each
  `script-src` of that file is rewritten, so a package bump never leaves the CSP behind. A
  `script-src` with zero or several hashes is refused, because the bin cannot tell which is the
  theme script's. An app without a CSP passes no `--csp`.
- Exit codes: `0` in sync (or rewritten), `1` out of sync under `--check`, `2` for a usage error,
  a missing file, or a page without the markers (a check never passes vacuously).
- Wire `lifekit-theme-sync --check` into the app's lint, next to `lifekit-chrome-check`.
- The script itself is unchanged: it still reads the `cmn-theme` and `cmn-theme-seed`
  localStorage cache `ThemeService` writes, so appearance paints before the network answers.

## Fonts and tokens

- Instrument Sans is the text font (`--font-sans` in `theme.css`, the Tailwind `font-base` and
  `font-label` families) and Source Serif 4 sets page titles and big figures (`--font-display`).
  Commissioner, second in `--font-sans`, draws the Cyrillic, hryvnia sign and Ukrainian apostrophe
  that Instrument Sans lacks. Load them all by importing `@lifekit-hq/tokens/fonts.css` once in the
  global stylesheet. It self-hosts the variable fonts, and per-script `unicode-range` files mean a
  browser downloads only the subsets a page renders. Without it, an app falls back to system fonts.
  The Calm preset brings its own Inter. Never load fonts from a CDN.
- Mono is IBM Plex Mono (`--font-mono`, regular and medium, same `fonts.css`), for code only.
- Colours come only from `@lifekit-hq/tokens/theme.css`, with Tailwind via
  `@lifekit-hq/tokens/tailwind`. An app with its own seed imports `@lifekit-hq/tokens/seeds/<app>.css`
  right after it (see `docs/design/patterns.md`, Colour). The brand colour is the lifekit petrol (`#175a6d`).

```css
/* global stylesheet */
@import '@lifekit-hq/tokens/fonts.css';
@import '@lifekit-hq/tokens/theme.css';
```

## Adopting it in an app

**Angular** (`angular.json`, build `assets`): serve the app's icon directory from the package at
the site root.

```json
{"glob": "**/*", "input": "node_modules/@lifekit-hq/tokens/brand/dist/fs", "output": "/"}
```

Keep a `manifest.webmanifest` with the fields above, and put the head template in `index.html`.

**Vite**: the plugin serves the icons in dev, emits them into the build, and can emit the
manifest too. If another plugin owns the manifest (for example vite-plugin-pwa), leave out
`manifest` and pass that plugin `brandManifest(…)`.

```ts
import {lifekitBrand} from '@lifekit-hq/tokens/brand/vite';

export default defineConfig({
  plugins: [lifekitBrand({app: 'lk', manifest: {name: 'Lifekit', shortName: 'Lifekit'}})],
});
```

## PWA sign-in checklist

If your app uses Google Sign-In and is installed as a PWA, add each app origin (including the PWA's installed origin) as an **Authorized JavaScript origin** on the Google OAuth client. Sign-in will fail with `Error 400 origin_mismatch` if an origin is missing.

When sign-in flows through an identity provider (such as Logto), the Google OAuth client should instead list that provider's origin and callback URL, not the app's origin. Verify the provider's documentation for which origins to register.

## Drift check

`lifekit-chrome-check` (a bin of `@lifekit-hq/tokens`) checks an app's **built output** against
this standard. Run it in CI after the build:

```bash
npx lifekit-chrome-check --app fs --name "Finance Sentry" dist/finance-sentry/browser
```

An app served under a sub-path adds `--base-path` (default `/`), which is the expected `id`,
`start_url` and `scope`, and the prefix every head link `href` and manifest icon `src` must
resolve to (`/console/favicon.ico`). A relative URL resolves against the base path, so
`favicon.ico` passes and a root-absolute `/favicon.ico` fails. A malformed value exits 2:

```bash
npx lifekit-chrome-check --app dc --name "Devclaw" --base-path /console/ dist/console/browser
```

It fails (exit 1) and lists every deviation:

- **head**: the title is not the bare app name, the viewport, `color-scheme` or either
  `theme-color` is missing or wrong, or a required link is missing or an extra one is present;
- **startup-image**: no `apple-touch-startup-image` link for the light or the dark scheme (a link
  counts when it has an `href` and a `prefers-color-scheme` media query for that scheme);
- **manifest**: an off-token colour, wrong `display`/`id`/`start_url`/`scope`, a long
  `short_name`, or an icon list that is not exactly the standard three;
- **icons**: a served icon file is missing or differs by a single byte from the one this version
  of the package generated. That catches stale, hand-edited and other-app icons.

The same checks are available as functions from `@lifekit-hq/tokens/brand`: `checkBrowserChrome`,
`checkHead`, `checkStartupImages`, `checkManifest` and `checkIcons`. `checkBrowserChrome`, `checkHead` and
`checkManifest` take `{basePath}`; `checkStartupImages` takes the HTML only. Each returns `{rule, message}[]`, empty when the app
complies, for use inside an app's own test suite.

## Design drift check

`lifekit-chrome-check drift` is the same bin's second check. It scans an app's **source** (not its
build) for what bypasses the tokens, with no browser. Run it in CI next to the lint step:

```bash
npx lifekit-chrome-check drift src
npx lifekit-chrome-check drift projects        # a workspace: every package under it
```

It takes files or directories (default: the current directory), reads `.css`, `.scss`, `.ts`,
`.tsx` and `.html`, and skips `node_modules`, `dist`, `storybook-static`, `coverage`,
dot-directories, `*.spec.*`, `*.test.*`, `*.stories.*` and `*.d.ts`. It prints every finding as
`file:line [rule] message`, exits 1 when there is any, 2 on a usage error. There is no ignore list
and no baseline for these rules: a finding is fixed, not suppressed. The app rules below are the one
place with a waiver.

| Rule                | Flags                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `font-family`       | A `font-family` (or the family in a `font` shorthand) that does not start from `var(--font-*)` (or `inherit`): CSS, a Lit `css` template, `fontFamily:` and Chart.js `font: {family}` in TS, `style="…"`, `font-['X']`                                                                                                                                                                            |
| `color`             | A colour literal in CSS or TS (never in templates, Angular inline `template:` included): any hex, or `rgb()`/`hsl()`/`oklch()`/… not built from a `var()`. The one exception is the documented fallback that mirrors its own token: `var(--x, #hex)` in CSS, or `cssVar('--x', '#hex')` (any call of that shape) in TS, where the hex is that token's value                                       |
| `text-size`         | Text below 12px, or off the `cmn-*` ramp (12/14/16/20/28/32/42px): `font-size` and the size in a `font` shorthand, `fontSize:`, Chart.js `font: {size}`, `text-[…]`. Sizes in a `var()` pass. A descendant of `html` (`html body`) is an ordinary rule, not a root one                                                                                                                            |
| `radius`            | A radius off the `--radius-*` scale (`0`, pill; controls are square): `border-radius` and its longhands, `borderRadius:`, `rounded-[…]`. `0`, `50%` and `var()` pass                                                                                                                                                                                                                              |
| `root-font-size`    | `font-size` on `html` or `:root` other than `100%`/`16px`/`1rem`, or `documentElement.style.fontSize`. The rem scale assumes the 16px root, so no app resizes it                                                                                                                                                                                                                                  |
| `layout-transition` | A `transition` / `transition-property` / `transition-[…]` that names `width`, `height` or their `min-`/`max-` forms, even beside `all`. A bare `transition: all` is left alone                                                                                                                                                                                                                    |
| `spacing`           | A padding, margin, gap, inset or scroll-padding/-margin length off the spacing scale (0, the 1px hairline, 2px, and the `cmn-*` steps 4/8/12/16/20/24/28/32/40/48/64px): the CSS properties, `padding:`/`margin:`/`gap:` in TS, and arbitrary Tailwind classes (`p-[13px]`, `-mt-[3px]`, `gap-x-[…]`, `space-y-[…]`, `inset-[…]`). `var()`, `calc()`, `auto` and percentages pass (guardrails Y2) |
| `error-copy`        | A TS string literal written as prose (a capital, then more than one word) that says "please", "sorry", "oops", "valid" or "invalid". Error copy says what went wrong and how to fix it, after GOV.UK (guardrails V3). Identifiers (`'invalid'`), class and attribute names (`aria-invalid`) and Angular inline templates are left alone                                                           |

The type ramp, the radius scale and the spacing scale are read from the package itself (the
preset's `cmn-*` font sizes and spacing steps, and the `--radius-*` values in `theme.css`), so they
cannot disagree with the tokens. The full rule set these checks enforce is
[`docs/design/guardrails.md`](design/guardrails.md).

Token definitions are the contract, not drift: `--custom-property: …` declarations, SCSS `$variables`
and `@font-face` blocks are never flagged. Contrast needs a rendered page and is not checked here;
lifekit-common runs it against Storybook (`npm run design:scan`).

The rule logic is adapted from [impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0).
See [`NOTICE.md`](../projects/tokens/NOTICE.md).

### App conformance

Run inside an app (a directory whose `package.json` depends on any `@lifekit-hq/*` package, which is
the app's CI working directory), the same command also checks that the app behaves like the other
lifekit apps, not only that its styles use the tokens. Elsewhere, lifekit-common's own `check:drift`
among them, these rules do not run.

```bash
npx lifekit-chrome-check drift src                  # the latest release is read from the registry
npx lifekit-chrome-check drift --latest 5.9.1 src   # or given: also LIFEKIT_LATEST=5.9.1
```

| Rule              | Flags                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `design-presets`  | The app overrides the default design: a `data-preset` on `<html>` in a scanned HTML file other than `warm`, or `{provide: DESIGN_PRESETS}` in TS. Warm and Calm are built in, so an app omits nothing; add presets with `provideDesignPresets`, and leave the look to the user (Settings, Design)                                                                                                                                                                                                                                                                          |
| `version-lag`     | A `@lifekit-hq/*` dependency resolves to more than one minor behind the latest release, or to an older major. For 90 days after a new major's first release is published (read from the registry's publish dates), an app on the previous major is measured against that major's newest release instead, with the same one-minor rule; `--latest` and `LIFEKIT_LATEST` skip the window. The resolved version is the one in `package-lock.json`, else `node_modules`, else the declared range. One minor behind passes. Reported on the dependency's line in `package.json` |
| `theme-service`   | An import of `ThemeService` from any `@lifekit-hq/*` module (plain, aliased or `type`). Appearance goes through `AppearanceService` (`provideAccountAppearance()`), which keeps the account, the device cache and the page in step; the theme the page shows, light or dark, is its `resolvedTheme()`                                                                                                                                                                                                                                                                      |
| `account-service` | A class named exactly `AccountService`, or `{provide: GATEWAY_ACCOUNT}` in TS. The account is `provideGatewayAccount()` and `inject(GATEWAY_ACCOUNT)`                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `waiver`          | The waiver file itself: invalid, expired, past the horizon, or matching nothing (below)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

The latest release comes from `--latest`, then `LIFEKIT_LATEST`, then `npm view @lifekit-hq/tokens
version` (the registry an app's CI already reaches to install the packages). When none gives one the
command exits 2 rather than skip the rule, so a gate never passes unchecked. Source scanning skips the
same files as the style rules (specs, stories, `node_modules`, `dist`) and reads comments as blank.

A new app rule only warns at first, because a rule that starts failing apps is a major release. A
warning prints as `⚠ file:line [rule] message` and leaves the exit code alone, so it needs no waiver.
The next major makes it fail like the rules above ([`NEXT-MAJOR.md`](NEXT-MAJOR.md)).

| Rule               | Warns on, until 8.0.0                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status-bar-style` | `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">` in a scanned HTML file, outside a comment. It shortens an iPhone Home Screen app's viewport (Status bar, above) |

#### Waivers

A justified exception goes in `lifekit-waivers.json` at the app root, next to `package.json`:

```json
{
  "waivers": [
    {
      "rule": "theme-service",
      "path": "src/app/legacy",
      "reason": "Legacy picker, replaced in #214",
      "expires": "2027-01-31"
    }
  ]
}
```

- `rule` is one of the four app rules; style rules cannot be waived.
- `reason` is required.
- `expires` is a `YYYY-MM-DD` date at most 90 days from today (`MAX_WAIVER_DAYS`). The waiver covers
  that day and stops the next; an expired waiver is a `waiver` finding and the drift it covered
  fails again.
- `path` is optional: a file or a directory, relative to the app root. Without it the waiver covers
  the rule across the app. A `version-lag` waiver takes `package.json` or no path.
- A waiver that matches no finding is a `waiver` finding: delete it when the drift is fixed.

What a live waiver covers is printed as `waived until <date> <file>:<line> [rule] <reason>` and does
not fail the run. Renew a waiver by editing its date and reason in a reviewed PR, never by widening it.

## Icon check

`lifekit-chrome-check icons` is the same bin's third check. `<cmn-icon>` renders the Lucide icons in
the library's generated subset (`lucide-icon-set.ts`) plus whatever the app registers with
`provideLucideIcons`; any other name draws an empty box, and only a dev build says so. The check
reads **one app's source** and fails on each Lucide icon name it uses that is in neither. Run it in
CI next to the drift check:

```bash
npx lifekit-chrome-check icons src
```

It takes files or directories (default: the current directory), reads `.ts`, `.tsx` and `.html`,
skips the same files and directories as the drift check, and exits 1 on a finding, 2 on a usage
error. It prints `file:line [rule] message`:

| Rule           | Flags                                                                                                                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `missing-icon` | A quoted PascalCase string that is a Lucide icon name (`'WalletCards'`, `name="Maximize2"`), outside the subset and outside the names the app registers in `provideLucideIcons({…})` or `new LucideIconProvider({…})`, in any scanned file |
| `registration` | A registration the scan cannot read: its argument is not an object literal, or it has a spread or a computed key. List the icons in the call instead, so the names it registers are known                                                  |

Fix a finding by registering the icon in the app (`provideLucideIcons({WalletCards})`), or, when
several apps use it, by adding the name to `scripts/icon-set/consumers.json` in lifekit-common and
running `npm run generate:icons` so it ships in the subset. The subset and the Lucide catalog the
check compares against ship in the package (`icons/lucide-icons.json`), written by the same
generator as `lucide-icon-set.ts`, so the two cannot disagree; `npm run check:icons` fails CI when
either is stale. A quoted string that happens to equal an icon name (a label `'Share'`) counts as a
use; it is only flagged when that name is outside the subset.

Lucide renames icons and keeps the old name working in its own packages (`CheckCircle2` is now
`CircleCheck`), but `<cmn-icon>` draws an old name only when the subset or the app registers that
name. The check knows Lucide's old names too. Several are ordinary words (`'Home'` is a key, `'Edit'`
a label), so an old name counts only as the value of a key or attribute whose name contains `icon`
(`icon="CheckCircle2"`, `[icon]="'AlertCircle'"`, `leadingIcon: 'Edit'`) or of `name=`
(`<cmn-icon name="Home">`). Its finding names the current name; use that, or list the old name in
`consumers.json`, which registers it drawn with the icon it was renamed to.
