---
name: lifekit
description: Shared design system for lifekit frontends (tokens, Angular cmn-*, Lit lk-*); direction A - Instrument (IBM Plex Sans, petrol accent, cool graphite) on IBM Carbon's geometry, type scale and motion
colors:
  accent: '#175a6d'
  accent-hover: '#134858'
  accent-active: '#0f3846'
  accent-subtle: '#e3f1f4'
  surface-bg: '#f3f5f6'
  surface-card: '#ffffff'
  surface-raised: '#e8edef'
  surface-hover: '#dce3e6'
  text-primary: '#0f1a1f'
  text-secondary: '#46565e'
  text-disabled: '#66757c'
  text-placeholder: '#5c6b72'
  text-inverse: '#ffffff'
  border-default: '#d9e0e3'
  border-strong: '#7d8c93'
  border-focus: '#1d6f85'
  status-info: '#2557b0'
  status-success: '#0e7446'
  status-warning: '#955400'
  status-error: '#bb2530'
  dark-surface-bg: '#0c1113'
  dark-surface-card: '#141b1e'
  dark-surface-raised: '#1b2428'
  dark-surface-hover: '#243036'
  dark-text-primary: '#e4ebed'
  dark-text-secondary: '#a7b5bb'
  dark-text-disabled: '#8a989e'
  dark-text-placeholder: '#8a989e'
  dark-text-inverse: '#0a2830'
  dark-accent: '#5aa9bb'
  dark-accent-hover: '#93cad6'
  dark-border-default: '#27333a'
  dark-border-strong: '#62727a'
  dark-border-focus: '#5aa9bb'
  dark-status-info: '#8ab4f8'
  dark-status-success: '#4cc38a'
  dark-status-warning: '#e8a33c'
  dark-status-error: '#f27b83'
typography:
  display:
    fontFamily: "'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, sans-serif"
    fontSize: '2.625rem'
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, sans-serif"
    fontSize: '1.75rem'
    fontWeight: 600
    lineHeight: 1.3
  title:
    fontFamily: "'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, sans-serif"
    fontSize: '1.25rem'
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'IBM Plex Sans Variable', 'IBM Plex Sans', system-ui, sans-serif"
    fontSize: '0.75rem'
    fontWeight: 600
    lineHeight: 1.33333
  mono:
    fontFamily: "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', monospace"
    fontSize: '0.875rem'
rounded:
  sm: '0px'
  md: '0px'
  lg: '0px'
  full: '9999px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '6': '24px'
  '8': '32px'
  '12': '48px'
  '16': '64px'
components:
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.text-inverse}'
    rounded: '{rounded.md}'
    height: '48px'
    padding: '0 16px'
  button-primary-hover:
    backgroundColor: '{colors.accent-hover}'
  card:
    backgroundColor: '{colors.surface-card}'
    rounded: '{rounded.md}'
    padding: '16px'
  input:
    backgroundColor: '{colors.surface-raised}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.md}'
    height: '48px'
    padding: '0 16px'
  chip:
    backgroundColor: '{colors.surface-raised}'
    textColor: '{colors.text-secondary}'
    rounded: '{rounded.full}'
    padding: '4px 12px'
  chip-selected:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.text-inverse}'
---

# Design System: lifekit

## Overview

**Creative North Star: "The Instrument"**

lifekit's interface is a precision instrument for reading your own data: flat, quiet surfaces, one engineered sans family, a single petrol accent, and figures that line up. Nothing decorates; every pixel serves reading a value, a record or a status correctly at a glance. Density serves daily checking on desktop and phone, in light and dark.

This page is the look, for every lifekit app: templates, rhythm tokens and components. How the interface behaves (loading and empty states, feedback, form validation, tables, keyboard, charts and number formatting) follows the published sources adopted in [docs/design/guardrails.md](docs/design/guardrails.md), which also names the check behind each rule. What a domain's figures mean and how they read belongs to that app's own pattern page, not here; money is Finance Sentry's, [docs/design/patterns.md](https://github.com/lifekit-hq/finance-sentry/blob/main/docs/design/patterns.md) in its repository.

**Characteristics:**

- One family: IBM Plex Sans (variable 100-700, self-hosted, Cyrillic) for every role; Plex Mono for code only.
- Tabular figures everywhere, so number columns align even where a component forgets `tabular-nums`.
- Petrol accent (`#175a6d`, dark `#5aa9bb`) on cool graphite; status colours at text grade: blue `#2557b0`, green `#0e7446`, amber `#955400`, red `#bb2530`. Info has its own hue and never reads as a second accent.
- Flat surfaces: a hairline border or a shadow, never both. Shadow is reserved for overlays (menu, tooltip, dialog, sheet); the menu, tooltip, dialog and command palette also carry a hairline border so they keep an edge on dark surfaces.
- Square corners: controls, cards, menus and sheets have no radius (Carbon's geometry); only the pill (chips, tags, badges, avatars) is round.

The values on this page are **Carbon's**, the ones `theme.css` declares. The default look an app gets with no attribute is **Lifekit** (below), which restates a few of them: where this page says "square" or "48px", read "in Carbon"; the next section is how a look replaces them.

## Presets

A preset is a look the whole library can wear, chosen like a theme. `data-preset="<id>"` on `<html>` sits next to `data-theme` (light or dark), and the seed colour is a third axis, so the result is **theme x seed x preset**: any preset in light or dark under any seed colour, with no cross-wiring. **No attribute means Lifekit**: `theme.css` imports `presets/lifekit.css`, whose rules match an absent attribute as well as `data-preset="lifekit"`, so an app gets Lifekit with no attribute and no configuration. **Carbon** is the alternative every app offers, `data-preset="carbon"`: the values `theme.css` itself declares, which show once nothing in `lifekit.css` matches. Nothing about Carbon changes when a preset is added.

A preset is one CSS file, `@lifekit-hq/tokens/presets/<id>.css`, that overrides token names under `:root[data-preset='<id>']` (Lifekit's file scopes to the default form, which also matches the absent attribute) and loads its own font if it needs one (so the font is fetched only when the preset is active). It sets values, not structure: components keep their DOM, inputs and behaviour, and take only paint from tokens. **A preset never sets `--color-*`**: colour belongs to the seed palette, which is set inline on `<html>` and beats any stylesheet anyway.

- **Selecting one.** `PresetService` (`@lifekit-hq/ui`) reads, sets and persists the choice (`cmn-preset`, per device; Lifekit is stored too, so an app whose `index.html` ships another preset can tell a user who picked Lifekit from one who picked nothing), every app offers Lifekit, Carbon and Linear with no `provideDesignPresets`, preset stylesheet or `data-preset` in `index.html` (`theme.css` carries every preset; the shell and `provideAccountAppearance()` put `PresetService` in effect), `provideDesignPresets` is only for a preset an app brings itself, and `cmn-appearance-settings` always shows the Design control, Lifekit chosen, Carbon and Linear selectable. The pre-paint theme script restores it before first paint, so the page never flashes the wrong look first.
- **Previewing one.** The Storybook toolbar's Design global renders every story in a preset.
- **Hooks.** A value cannot change anatomy Carbon fixes (a bottom-rule field against an outlined one, a hairline card against a shadowed one, a leading bar against a pill for the selected nav item, a line tab against a filled one, the toggle's geometry, the secondary button's colours). Those are the `--cmn-*` hook tokens in the PRESET HOOKS block of `theme.css`, each defaulting to its Carbon value, and the semantic radius (`--cmn-radius-control|field|surface|inset`) says which size step a kind of thing takes. Components read them through `cmn-*` utilities and never by value, so Carbon renders exactly as before; the table is in `projects/tokens/presets/README.md`.
- **Checked per preset.** `npm run test:tokens` runs the rules over every file in `presets/`: only its own selector, only tokens `theme.css` declares, no `--color-*`, dark and per-width values restated, field borders 3:1 on the surfaces in light and dark, `-bg`/`-fg` pairs 4.5:1, the 44px phone floor on `--size-touch` and `--cmn-control-h`, and a rule for each hook (`HOOK_RULES`): a field outline 3:1, a selected or secondary fill against its text 4.5:1, a toggle's on colour 3:1, a thumb that fits its track. The contract, with an example file, is `projects/tokens/presets/README.md`.
- **Presets in this repo.** Lifekit, the default, and Linear (below), and Carbon (this page's values, `data-preset="carbon"`). Each preset added gets a short section here.

### Lifekit preset

`@lifekit-hq/tokens/presets/lifekit.css`, no attribute or `data-preset="lifekit"`: the library's own direction and the default look, the values it held before Carbon restated as a preset (the default again, with Carbon staying selectable). It borrows nothing from a third-party system and adds no font: IBM Plex Sans stays, and so does the type ramp, which is the library's and not a preset's to change. The doctrine is the one above, with a soft edge in place of Carbon's hairline: a surface is held by a shadow or a hairline, never both, and one accent appears only where you act.

- **Shape.** Radius 3 / 6 / 8px (`--radius-sm|md|lg`), so a control and a field take 6px, a card, menu and sheet 8px, and a checkbox 3px. Chips, tags and avatars stay pill.
- **Controls.** 40px on a desktop and 44px below 768px (`--cmn-control-h`), the large size 44px; the phone floor holds. Fields are a full 1px outline in `border-strong` on the card tone, the select the same. Button labels are medium weight; the secondary button is the neutral `surface-raised` fill with primary text, hover on `surface-hover`, not Carbon's deep-accent fill.
- **Surfaces.** A resting card has no border and a soft shadow (`shadow-sm`): it is told from the page by that edge and its tone (`surface-card` on the `surface-bg` ground). Floating panels keep their hairline and shadow, as everywhere. An alert's stripe is 1px.
- **Navigation.** A side nav item is a 36px row with a 6px radius, inset 8px with a 2px gap, selected by the `accent-subtle` tone alone (no leading bar). Tabs stay line tabs. The segmented control is a rounded outline with the chosen cell tinted `accent-subtle` and labelled in the accent, as it was before Carbon.
- **Toggle.** 44 x 24px, an 18px thumb, the accent when on (Carbon's success green is a second voice).
- **Rhythm and motion.** Section gap 32px and group gap 12px; the medium duration 250ms and the Material 3 standard, decelerate and accelerate curves the library held before Carbon.
- **Colour** is the seed's: Lifekit sets no `--color-*`, so it composes with dark mode and every app's seed.

It is checked by the per-preset rules above, previewed in Storybook's Design toolbar (the default there), and held still by the default screen specs (`templates`, `controls`, `lists` and `shell` under `projects/ui/e2e/screens/`): the golden screens at 390 and 1280, light and dark. Carbon's own are `carbon.spec.ts`, named `carbon-<screen>`.

### Linear preset

`@lifekit-hq/tokens/presets/linear.css`, `data-preset="linear"`: the owner's target look (2026-11-10), dark, dense and quiet, picked from three rendered options. It is a look and not a palette: it sets no `--color-*`, so Linear's violet is an app's seed choice and light and dark both pass the same per-preset checks. The library default is Lifekit; every app offers Linear in its Design control, and an app that wants it by default sets `data-preset="linear"` and boots in `data-theme="dark"` (the preset does not set the theme).

- **Type.** Inter, the variable file with its optical-size axis (Display cut at heading sizes), self-hosted through `@fontsource-variable/inter` and imported by the preset itself, so an app on Lifekit or Carbon never fetches it. Inter and Geist were rendered side by side and Geist set wider, which costs the density this look is for. Inter alone was ruled the problem on 2026-10-05; the fix is Inter inside a system (one UI sans, tabular figures on every column of numbers, hierarchy by tone and hairline), not a default stack. The type ramp stays the library's.
- **Density.** From 768px: rows 36px (`--cmn-size-lg`), controls and nav items 32px, size steps 20 / 28 / 32 / 36. Below 768px the preset sets nothing, so a phone keeps Carbon's 48px rows and dialogs stay bottom sheets (Apple HIG: 44px floor).
- **Shape.** Radius 4 / 6 / 8px: a control and a field 6px, a card, menu and sheet 8px, a checkbox 4px. Fields are a full 1px outline on the card tone. A resting card keeps Carbon's 1px hairline and no shadow; the table header has no fill.
- **Navigation.** A 32px row, 6px radius, inset 8px, selected by the quiet `accent-subtle` fill with no leading bar. The segmented control is a rounded outline with a neutral chosen cell.
- **Accent restraint.** The accent shows only for what is active (the on toggle, the selected nav item) and the one primary action: a view carries at most one accent-filled button and its siblings are secondary or ghost. The secondary button is the neutral `surface-raised` fill with a hairline. Green and red stay money's. `test/linear.spec.mjs` fails if the preset reads a status colour or lets the accent fill anything but the toggle.
- **Motion.** 100 / 160 / 240ms, shorter than Carbon's, on Carbon's curves.

It is checked by the per-preset rules, previewed in Storybook's Design toolbar (and offered to the appearance control in any story drawn in Linear), and held still by `projects/ui/e2e/screens/linear.spec.ts`: the template, controls, lists and shell golden screens at 390 and 1280, light and dark, baselines of their own.

## Colors

Cool graphite neutrals with a single petrol voice (restrained: accent only for the primary action, selection, focus and state). Dark graphite is `#0c1113` with cards at `#141b1e`; petrol stays legible without glow.

### Carbon bridge

The owner chose IBM Carbon as the default design system, the first preset (epic #279): "true Carbon, align first, keep Lucide." Step 1 (this page's type, size, shape and motion values) aligns our tokens to Carbon's; the colour layer came first, in step 0, without changing a pixel: `@lifekit-hq/tokens/carbon-bridge.css` points Carbon's semantic `--cds-*` names (layers, fields, borders, text, icons, links, focus, status, buttons, tags) at our `--color-*` roles. Carbon reads colour only as `var(--cds-NAME, fallback)`, so the bridge needs no Sass theme per app: a Carbon-specced value follows each app's seed palette, and `[data-theme]` flips light and dark because the roles already do. Our look is Carbon's g10 shape (grey ground, white layers and fields), so the mapping is near one-to-one. The file is generated from `theme.css` and `scripts/carbon-bridge-map.mjs`, never hand-edited, and its test covers light and dark for two seeds. `@carbon/styles` is a devDependency of the tokens package only, so no app ships Carbon. Carbon's cyan, teal, purple, cool-gray and warm-gray tags are not mapped (we have four status hues) and keep Carbon's colours until a decision is taken.

### Named Rules

**The Token-Only Rule.** Components use only `--color-*` tokens; no colour literals in components.
**The Text-Grade Rule.** Body and placeholder text reach 4.5:1 in both themes, and status colours reach 4.68:1 as text on their own 15% tint. Text on accent or status fills uses `text-inverse`, never hard-coded white.
**The Placeholder Rule.** Placeholder text uses `text-placeholder` (at least 4.5:1 in both themes), never `text-disabled`.

## Typography

**Family:** IBM Plex Sans for display, headline, title, body and label. Hierarchy is carried by size and weight.

The sizes are Carbon's productive type scale (`@carbon/type`), the only sizes the ramp has, with two things kept as ours: the 12px floor and the 14/21 body line height (Carbon's compact body is 14/18). A heading takes Carbon's line height where it clears 1.3 and 1.3 where Carbon's is tighter, the floor the design judge holds multi-line text to.

- **Display** (700, 2.625rem, 1.2; Carbon heading-06, 42px): page titles in large layouts. `text-cmn-4xl`.
- **Headline** (600, 1.75rem, 1.3; heading-04, 28px): stat values and section titles. `text-cmn-2xl`. Page titles use `text-cmn-3xl` (heading-05, 32px).
- **Title** (600, 1.25rem, 1.4; heading-03, 20px): card titles. `text-cmn-lg`.
- **Body** (400, 0.875rem, 1.5; body-compact-01 size, 14/21): default UI text. `text-cmn-sm`; `text-cmn-md` is 1rem / 1.5 (body-02).
- **Label** (600, 0.75rem, 1.33333; label-01, 12/16): sentence case, 12px minimum. No uppercase or tracked micro-labels. `text-cmn-xs`.

The old 18, 24, 30 and 36px steps are gone because Carbon has no such sizes: 18 becomes 20, 24 becomes 28, 30 becomes 32 and 36 becomes 42. Weights stay ours; Carbon sets its large headings light (300), and that is a later call.

### Named Rules

**The rem Contract Rule.** The scale is in rem and assumes a 16px root. A consumer that overrides the root font size silently rescales every token, so none may.
**The 12px Floor.** No text below 12px. No `text-[10px]` or `text-[11px]`; use the ramp.

## Layout

A 4px spacing base (`cmn-1` to `cmn-16`), a subset of Carbon's 8px scale with its 2px and 4px mini-units; an arbitrary length off that scale fails the drift check. Control heights are Carbon's layout sizes, `--cmn-size-xs/sm/md/lg` = 24 / 32 / 40 / 48px (`h-cmn-size-*`), and the default is 48px. App chrome comes from `cmn-app-layout`: a collapsible sidebar with a top bar on desktop, and a bottom tab bar on phones whose last tab, More, is a page the app builds. The shell owns the bars; the page template owns the screen between them. Data tables become list rows on phones. More space above a heading than below it.

### Page templates

Every routed page sits in a page template, `cmn-page`. Its `kind` names the archetype of the screen (`list`, `detail`, `form`, `settings`, `overview` or `chat`), and the template, not the page, owns the composition:

- **One left edge.** The title, the notices and the content share the page's left edge, inset from main by the page gutter. A template's kind names the columns content may start on: a list, a detail, a form and a settings page each have one; an overview has a main column and a rail, a deliberate second column beside it; a chat page has one, the conversation, and keeps its list of sessions in a drawer, never a second panel on the left.
- **Reading width.** Each kind sets its column's width: a list and a form read at 640px, a detail and a settings page at 720px (a key-value list's values, and a settings section's heading column beside its controls, need the room). An overview runs the page's 1200px: its main column takes the frame's width less a 320px rail, which sits beside it from 1280px and under it below that; a body that runs several screens beside the short rail is the template as drawn, not an unbalanced opening row, and the route scan accepts it. A chat page runs the frame's width and its full height: the conversation fills it, and the sessions list opens from a Sessions button beside the title as a bottom sheet on a phone and a side panel from 768px, on every viewport. A text field keeps a reading width (at most 640px), never a phone layout stretched to the desktop.
- **The title.** The large title the route declares is drawn inside the page frame, and the title gap (at least 16px) sits under the large title. The shell still collapses it into the top bar on scroll.
- **Rhythm.** Top-level blocks sit a section gap apart; inside a group (a heading and its rows, a field and its button) the gap is the group gap. Stacked surfaces keep at least the group gap (8px) apart.
- **Controls side by side share one height** (`--cmn-control-h`): the md input, button, select and search field. It is Carbon's 48px default on the phone and the desktop alike, so it is also above the 44px touch target (`--size-touch`) a phone control must keep; a smaller control (a 24 or 32px icon button, a 32px chip) keeps its drawn size and gets a 44px hit area below md.

A page sets no padding, margin or width of its own; it projects its blocks. A page outside a template fails the lint: `lifekit/page-root` is an error in the shared ESLint config, and the screen check's C0 fails a route that is not built on `cmn-page`. `cmn-page-container` is gone (5.0).

The rhythm is five tokens in `theme.css`, read through the preset's `cmn-*` spacing steps:

| Token               | Phone | From 768px | Tailwind              |
| ------------------- | ----- | ---------- | --------------------- |
| `--cmn-page-gutter` | 16px  | 32px       | `px-cmn-page-gutter`  |
| `--cmn-title-gap`   | 16px  | 24px       | `mb-cmn-title-gap`    |
| `--cmn-section-gap` | 24px  | 24px       | `gap-cmn-section-gap` |
| `--cmn-group-gap`   | 8px   | 8px        | `gap-cmn-group-gap`   |
| `--cmn-control-h`   | 48px  | 48px       | `h-cmn-control-h`     |

Each template has golden screens in Storybook (`Templates/List`, `Templates/Detail`, `Templates/Form`, `Templates/Settings`, `Templates/Overview`), at 390 and 1280, light and dark, built from real components with realistic content. The owner approves them once per template; they are the reference an app copies, and the screen check holds every app to them.

### The screen check

`@lifekit-hq/tokens/screen` checks the composed screen, the unit the owner looks at, on a rendered route rather than an isolated story. Each rule enforces a sentence on this page or in the HIG:

| Rule | Name              | Fails when                                                                 |
| ---- | ----------------- | -------------------------------------------------------------------------- |
| C0   | page-template     | the route is not built on `cmn-page`                                       |
| C1   | one-left-edge     | the title, a notice or a top-level block starts off the template's columns |
| C2   | title-clearance   | less than 16px sits under the large title                                  |
| C3   | touching-blocks   | two stacked surfaces are less than 8px apart                               |
| C4   | row-height-parity | controls side by side differ in height                                     |
| C5   | stretched-input   | a text field is wider than 640px                                           |
| C6   | nested-surface    | a bordered surface sits inside another                                     |
| C7   | uppercase-label   | a label is set in uppercase                                                |
| C8   | heading-rhythm    | a heading has less space above it than below the content it heads          |
| C9   | row-action-noise  | a bordered text button repeats on three or more rows of a list             |
| C10  | text-escapes      | text runs past its surface                                                 |

Every app runs it on every route at 390 and 1280, once the data has settled, from its own Playwright e2e ([docs/SCREEN-CHECK.md](docs/SCREEN-CHECK.md)). Every app has adopted `cmn-page` and the check. Since 5.0 the preset replaces Tailwind's default spacing and type scales instead of extending them (padding, margin, gap, inset and translate take the `cmn-*` steps, text takes the `text-cmn-*` ramp), so page spacing is not a call-site choice; see [docs/MIGRATING-TO-5.md](docs/MIGRATING-TO-5.md).

## Elevation & Depth

Flat by default: hairline border on `surface-card`. Shadows are for overlays only (menu, popover, tooltip, dialog, bottom sheet). A surface is held by its border or its shadow, never both, with one exception: the menu, tooltip, dialog and command palette carry a shadow and a hairline `border-default`, because a shadow alone is invisible on near-black dark surfaces. The select's multiple-choice panel floats on its shadow alone. Backdrop blur is allowed in exactly one place: the fixed bars that scroll content passes under (the bottom tab bar and the top bar), at `backdrop-blur-md` over an 80% `surface-card` mix. Nothing else blurs, and a card, sheet or menu stays an opaque surface.

## Shapes

Square. `--radius-sm`, `--radius-md` and `--radius-lg` are all `0px`; the only round shape is the full pill (`--radius-full`) for chips, tags, badges and avatars, which is where Carbon rounds too (its tag). No off-scale literals: a radius is `0`, the pill, a circle (`50%`) or a `--radius-*` token.

**Why the radii changed.** They were 3 / 6 / 8px, Instrument's own softening. The owner chose IBM Carbon as the design system and asked for it true ("true Carbon, align first"), and square corners on controls, cards, menus and sheets are the part of Carbon you see first. Keeping the old radii over Carbon's colour and type would have been a lookalike, not an alignment. The three token names stay, set to `0px`, so every `rounded-cmn-*` and `var(--radius-*)` in the library and in the apps follows from one edit and no template changes; a bottom sheet is square-cornered too (the phone pieces take Carbon's geometry, not only the desktop).

## Motion

Animate transform and opacity only, never layout properties (no `transition` on width or height). Every animation has a `prefers-reduced-motion` path: movement becomes a fade or nothing, and only a spinner keeps turning.

Durations and easings are tokens (Carbon's values, `@carbon/motion`), never literals: `--cmn-duration-short` (150ms, moderate-01: a toggle, a fade, a small state change), `--cmn-duration-medium` (240ms, moderate-02: a surface entering or leaving, a crossfade) and `--cmn-duration-long` (400ms, slow-01: a large or full-screen move). Two curve families: the productive ones for the everyday, `--cmn-ease-standard` for anything that stays on screen, `--cmn-ease-decelerate` for what arrives, `--cmn-ease-accelerate` for what leaves; and the expressive ones, `--cmn-ease-expressive-standard`, `-decelerate` and `-accelerate`, for the larger surfaces that carry the screen (the bottom sheet, the drawer). Tailwind reads them as `duration-cmn-*` and `ease-cmn-*` (`ease-cmn-expressive*`). The old `--cmn-ease-emphasized-*` names are deprecated aliases of the productive curves, removed in the next major. A leaving surface is faster than an arriving one. A skeleton's sheen is the one decorative loop: it sweeps by transform, in `--color-skeleton-sheen` over `--color-skeleton`, and stops under Reduce Motion.

### Overlays and toasts

Each follows the Carbon pattern for its kind, on the tokens above and nothing else. A surface arrives on `--cmn-duration-medium` with a decelerate curve and leaves on `--cmn-duration-short` with an accelerate one, faster than it came; the scrim fades on the same two timings, so it never lingers after its surface (CDK's own 400ms backdrop fade is overridden).

- **Bottom sheet, action sheet, full-screen sheet and side drawer** (Carbon's side panel and iOS sheet): slide their own height or width on the expressive curves, as before. The scrim now fades with them, and the drawer waits `--cmn-duration-short` before it is taken down, the length of its own exit.
- **Centred dialog** (Carbon's modal): fades in while settling down `--cmn-motion-distance-md` (24px, Carbon's modal offset), and fades out the same way on close. A close predicate that vetoes the close brings it back.
- **Toast** (Material 3's snackbar, since Carbon's notifications are static): rises `--cmn-motion-distance-sm` (8px) while it fades in, and fades out the same way. The stack keeps a removed toast drawn, inert, for the length of its exit, then takes the overlay down; its timer and pause rules are unchanged. A toast drawn alone, outside the stack, does not move.

Under Reduce Motion the exits are skipped as well as the movement: the surface, its scrim and the toast go at once.

### Lists, chips, toggles and tabs

All on the same tokens, none longer than `--cmn-duration-medium`, none with a loop, and every one off under Reduce Motion.

- **Colour and fill changes** (a chip selecting, a tab's line, a row's hover fill, a toggle's track, a checkbox): Carbon's state change, `--cmn-duration-short` on the standard curve. Tailwind's bare `transition`, `transition-colors` and `transition-opacity` take that duration and curve as their defaults, so a control that only says `transition-colors` follows the tokens too.
- **Toggle thumb**: slides its own width on the same short, standard transition (Carbon's toggle).
- **Tab switch**: Carbon's line tabs move only the selected line. The panel's new content fades in over `--cmn-duration-short` (Material 3's fade-through), opacity only; a routed tab group leaves the page fade to the shell.
- **List rows** (Carbon's contained list, `cmnListMotion`, on `cmn-list-section` and on the filter bar's applied chips): a row added fades in while rising `--cmn-motion-distance-sm` over `--cmn-duration-medium` (entrance, decelerate). A row removed stays where it stood, inert, and fades out over `--cmn-duration-short` (accelerate), faster than it came. The rows that shift (below an add or a remove, or a reorder) slide from their old place over `--cmn-duration-medium` on the standard curve, by transform. The rows a list starts with are drawn as they are, and so are rows that arrive in a list that had none (data filling an empty list is the usual way a list starts), so only a genuine add or remove on a list with rows fades; and a page of more than twelve rows changing at once (a new screen's worth) is not animated.

### Skeleton to content, expand and collapse, and the route

- **Skeleton to content** (Carbon's loading pattern, `cmn-async-state`): content that replaces a skeleton, an empty state or an alert fades in over `--cmn-duration-short` on the standard curve. On by default (`crossfade`, which follows `keepContent` when unset; `[crossfade]="false"` opts out). Content already there at the first render, and content kept on screen through a refresh, is not faded. The skeleton itself leaves at once: it is a placeholder, not a surface.
- **Expand and collapse** (`cmn-disclosure-row` and the panel of `cmn-tile-grid`; Carbon animates the height, this system never does, see the rule above): the content fades in while rising `--cmn-motion-distance-sm` over `--cmn-duration-medium` on the decelerate curve, and fades out over `--cmn-duration-short` on the accelerate curve before it leaves the layout, inert while it does. The chevron turn is the row's own cue. Under Reduce Motion the content opens and closes at once.
- **Route** (Material 3's fade-through for a change of destination; Carbon has no page transition): `cmn-app-layout` fades the page region in over `--cmn-duration-medium` on the standard curve when the matched page changes. It is the shell's own motion, so it is on in every app that uses the shell with no router feature to add. It stands down for the first navigation, for a navigation that changes only params, query params or the fragment, under Reduce Motion, and when a view transition is already crossfading the page.

### Pull to refresh

A tab root pulled down from the top reloads (Apple HIG, Refreshing content; docs/PHONE-CONTRACT.md, Pull to refresh). The content follows the finger at half its travel by transform, up to 96px, and rests one control height (`--cmn-size-lg`, 48px) down under a round indicator while the reload runs. It settles back on `--cmn-duration-medium` with `--cmn-ease-expressive-decelerate`, as a sheet does; the indicator fades on `--cmn-duration-short` with `--cmn-ease-standard`, and a finger moving either is never animated. Under Reduce Motion the content does not move at all: the indicator fades in a `--cmn-motion-distance-sm` step below the bar, and its arc is the one thing that keeps turning. No token is added.

### View transitions

The shell already fades the page in on a route change (above). An app that wants the true crossfade, where the old page fades out as the new one fades in, enables a View Transition once in its app config, and the shell stands down for it:

```ts
provideRouter(APP_ROUTES, withPreloading(TabPreloadStrategy), withLkViewTransitions());
```

`withLkViewTransitions()` (`@lifekit-hq/core`) crossfades only when the matched route changes: a navigation that changes only params, query params or the fragment (a filter chip, a search, a URL-synced store's `replaceUrl` write) skips the transition, so the page never fades as a frozen snapshot that swallows taps. It also skips under `prefers-reduced-motion`. The crossfade is opacity only, timed by `--cmn-duration-medium` and `--cmn-ease-standard` (`::view-transition-old/new(root)` in `theme.css`). Where a page shares an element with the next (a row and its detail header), name it with `view-transition-name` on both sides, never on a repeated element. Browsers without View Transitions (older Safari) navigate without one, so nothing may depend on it.

### Blur

The D16 decision: the tab bar and the top bar blur what scrolls under them (`backdrop-blur-md`), and this document used to say "no backdrop blur". The code stays and the rule changes. The fixed bars sit over scrolling content on every page, an opaque bar would hide that the page continues under the thumb, and the translucent tab bar is how iOS draws its own, which is what the installed app is meant to feel like. Blur is confined to those two surfaces so it stays cheap to paint: no blur on cards, sheets or lists, and no stacking of blurred layers. The bars should drop to an opaque `surface-card` under `prefers-reduced-transparency: reduce`; they do not yet, so add it with the next change to either bar.

## Components

- **Buttons:** Carbon's kinds. `primary` is the accent fill with a `text-inverse` label; `secondary` is the neutral `surface-raised` fill with primary text and a hairline `border-default`, lighter than the primary; `tertiary` is outlined in the accent; `ghost` is accent text with no box; `destructive` is the error fill (Carbon's danger), with `danger-tertiary` and `danger-ghost` beside it. Sizes are Carbon's layout sizes, `sm` 32px, `md` 48px (the default, `--cmn-control-h`) and `lg` 64px, always square, with a 14px label and 16px side padding. Every kind has a 1px border (transparent unless the kind draws one), so kinds never change the box. Focus is Carbon's inset ring (`shadow-cmn-focus-inset`: the border turns to `border-focus`, then a 1px ground-coloured line inside it). A disabled button is drawn in its own greys, never dimmed. The outlined button earlier versions called `secondary` is now `tertiary`; a call site that meant the outline moves to `tertiary`.
- **Chips:** pill, `surface-raised` fill; selected fills with the accent.
- **Tags:** Carbon's read-only tag, a pill in label-01 (12px, regular), 24px tall (`size="lg"` 32px). The four status hues plus neutral: a `status-*-subtle` fill with text in the hue (blue info, green success, amber warning, red error), `surface-raised` and `text-secondary` for neutral. Carbon's other tag colours are not used.
- **Cards:** hairline border, `surface-card`, 12/16/24px padding, square (Carbon's tile, whose 16px default padding is the `md` step). Never nested.
- **Checkbox and toggle:** Carbon's. The checkbox is a 16px square with a 1px ink border, filled with the accent (`accent-default`, as the select's multi-select box) and a `text-inverse` check when on; its focus is a 2px outline offset by 1px. The toggle is a 48 x 24px pill track: `border-strong` grey off, the success hue (`status-success`, Carbon's support-success) on, with a 16px white thumb; the thumb's position, not only the colour, says which. Both press at 44px on a phone. A disabled one greys out instead of dimming.
- **Alerts:** Carbon's inline notification: the kind's `status-*-subtle` fill, a 3px stripe in the kind's colour on the leading edge (`border-l-cmn-bar`) and a 1px hairline of it on the other edges, at least 48px tall, with a 16px icon in the kind's colour and a 32px dismiss button that presses at 44px on a phone.
- **Field geometry (token):** Carbon's filled field is three tokens, `--cmn-field-bg` (the `surface-raised` fill, `bg-cmn-field`), `--cmn-field-border-bottom` (1px `border-strong` on the bottom edge only) and `--cmn-field-focus` (a 2px `border-focus` ring). `cmn-input`, `cmn-textarea` and `cmn-search-input` are on them (steps 2 and 3 of epic #279); the select follows.
- **Inputs:** Carbon's filled field: the `bg-cmn-field` fill, a 1px `border-strong` bottom border only (3:1), 48px tall by default (32 and 64 for `sm` and `lg`), 16px side padding. Hover moves the fill to `surface-hover`; focus draws a 2px `border-focus` outline inset in the box; an error draws the same outline in the error colour, with the message below it. A disabled field greys its text and border and keeps its fill (never dimmed); a read-only one drops the fill, so it reads as text. The label above is label-01 (12px, regular, `text-secondary`), the hint and the error below are 12px, and the error carries an icon so colour is not its only signal. Errors show when the form is submitted and clear as soon as the field is fixed (GOV.UK); the text says what went wrong and how to fix it, with no "please", "sorry", "valid" or "invalid".
- **Data table:** Carbon's table on desktop: a 48px header row on the `surface-raised` fill, sentence case in primary text, 14px semibold (heading-compact-01); 48px body rows divided by a hairline, right-aligned tabular numbers; an actionable row fills with `surface-hover` and takes the inset focus outline. Tables stay desktop only; on a phone the same data is list rows (C5).
- **List rows:** Carbon's contained-list item, at least 48px tall with hairline dividers. A row that only shows data does not answer the pointer; a pressable row (`action`) fills with `surface-hover` on hover and `surface-raised` when pressed. A row's action is a quiet trailing icon (`cmn-list-item-row` `trailingIcon`), not a bordered text button repeated on three or more rows.
- **List sections:** Carbon's contained-list header (heading-compact-01): sentence case, 14px semibold in the primary text colour, at least 40px tall, with the group gap under it.
- **Structured list:** `cmn-description-list` is Carbon's structured list: hairline-divided rows, the label regular-weight in the secondary text colour beside a primary-text value (stacked on a phone).
- **Expandable row:** `cmn-disclosure-row` takes Carbon's expandable-row anatomy: at least 48px tall, a hover fill, a chevron that turns a quarter turn from right to down, and the open content on the page ground. The chevron leads the row from `md` and trails on a phone, where an iOS disclosure indicator sits; the turn is a transform and holds still under Reduce Motion. The desktop expandable table (a `cmn-data-table` with expandable rows) is a later step; until then a disclosure row inside a `cmn-card` is the pattern.
- **Tile grid (the one disclosure pattern for a detail view):** `cmn-tile-grid` is a grid of one-line fact tiles, each a button, that share one panel. The shape is borrowed, not invented: the detail view of the Matrix by Taras Guk. A tile is Carbon's clickable tile (square, hairline border, 16px padding, at least 48px tall, hover on `surface-hover`): a small muted label (label-01, `text-secondary`) over one bold headline value (20px semibold, tabular figures). Three columns from `md`, two on a phone, an 8px gap. Pressing a tile opens the panel full width directly under the row that tile sits in; pressing another moves it, so at most one is open (an exclusive accordion), and pressing the open tile closes it. The open tile takes the `accent-subtle` fill and an accent label. The panel is a `surface-raised` region with no border (a bordered panel would nest the charts it holds inside another surface, C6), repeats the tile's label and headline in its header, and has a close button. It is capped: the summary first, then the evidence as at most three charts, and a link out for anything more; a panel that needs more is a page. The open tile can ride in the URL fragment (`linkable`, `#premium`), so a detail view is shareable at its panel. Each tile carries `aria-expanded` (and `aria-controls` while open); opening moves focus into the panel, a labelled region; Escape or the close button closes it and returns focus to the tile. The panel arrives with the expandable row's motion (see Motion) and goes at once under Reduce Motion. A detail view discloses with this and nothing else: no second idiom beside it, no accordion of sections, no tabs for the same job. `cmn-disclosure-row` stays for the rows of a list or a table, where each row is one record. The golden screen is `Templates/Detail`, `PhoneWithTiles` and `DesktopWithTiles`, light and dark.
- **Tabs:** Carbon's line tabs: 40px tall, side by side with no gap, each with its own 2px bottom border (hairline grey, `border-strong` on hover, the accent when selected), 14px with the selected label semibold in primary text, and the 2px inset focus outline. A tab presses at 44px on a phone.
- **Segmented control:** Carbon's content switcher: one square box with a 1px `accent-900` outline, cells 40px tall (44px on a phone), the chosen cell filled with `accent-900` and a `text-inverse` label, hover on `surface-hover`. A disabled chosen cell moves to the neutral `surface-raised` so its disabled text stays legible. Cell padding stays 4px, not Carbon's 16px, so a row of seven period labels still fits a 390px phone card; `lk-segmented` draws the same.
- **Search:** Carbon's search is the filled field: `bg-cmn-field`, a 1px `border-strong` bottom border only, 48px by default (32 and 64 for `sm` and `lg`), a 16px glyph inset 16px and a 32px clear button (44px on a phone), hover on `surface-hover`, a 2px inset focus outline, greyed (never dimmed) when disabled.
- **Skeleton and loading:** the skeleton presets draw the footprint of the component they stand in for (the list section's 40px heading, the 48px row), so the page does not shift when data arrives; the sheen keeps to transform and opacity. A retry action in an alert is Carbon's ghost button: accent text on a transparent box, no border until focused.
- **Verdict header:** `cmn-verdict-header` is the first read of a detail view, the shape of Taras Guk's Matrix detail screen: the state of the thing before its figures. One very large status word (display, 42px, bold) coloured by its tone, up to two tags beside it, one bold 14px caveat line beneath, and the price (28px, tabular) with a day-change tag opposite; from `md` the price sits at the far edge, on a phone it stacks under the caveat. It draws on the page ground, not in a card (cards are never nested and a detail page's first block is not a tile). The status is an input, `{tone, label}` over the tag's five tones (success, warning, error, info, neutral), so the vocabulary belongs to the app; the library fixes the tones, not the words. Colour is never the only signal: the word is the status, and the change tag shows the percent and the absolute move together, each signed, with a rising, falling or flat arrow. A gain tints the success tag, a loss the error tag, a zero move the neutral one. It sits first inside a `cmn-page kind="detail"`, under the route's title. Golden screen: `Templates/Detail` with verdict (`PhoneWithVerdict` and the three beside it).
- **Stat card:** the value is the content. Value in the text face with tabular figures; no uppercase label, no decorative accent.
- **Desktop shell:** Carbon's UI Shell. The header is 48px (`h-cmn-size-lg`) from `md`, its buttons are 48px squares that abut each other and the right edge, hover on `surface-hover`, the 2px inset focus outline; the avatar disc stays 32px in a 48px cell. The side nav is 256px (`w-cmn-nav`, mini-units 32) and collapses to a 48px rail (`w-cmn-nav-rail`, mini-units 6), its header band the header's 48px. Its links are 32px tall (44px on a coarse pointer below `md`), a 16px glyph on a 16px inset so it centres in the rail, 14px label in the secondary text colour; hover on `surface-hover`; the selected link fills with `accent-subtle`, takes the primary text colour in semibold and draws a 3px accent bar on its leading edge (`shadow-cmn-nav-active`, drawn inside the box so the label does not move) and `aria-current="page"`. Everything is square. The phone shell is untouched in structure: no hamburger side nav (C4), the 44pt top bar and the 49pt bottom tab bar stay (iOS sizes, which the shell's measured insets depend on), and the tab bar's active fill is square like every other Carbon surface.

## Do's and Don'ts

### Do:

- **Do** use only `--color-*`, `--font-*`, `--radius-*`, `--shadow-*` and `cmn-*` tokens.
- **Do** check every story in light and dark.

### Don't:

- **Don't** change the root font size in a consumer.
- **Don't** put white text on status or dark-accent fills.
- **Don't** use a border and a shadow on the same container (menu, tooltip, dialog and command palette excepted), or nest cards.
- **Don't** use monospace outside code, or uppercase tracked labels.
