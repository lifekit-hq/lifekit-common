---
name: lifekit
description: Shared design system for lifekit frontends (tokens, Angular cmn-*, Lit lk-*); the Warm look - a paper-toned ground, Source Serif 4 for display and big figures, Instrument Sans for the rest, hairline-held cards, each app's own accent
colors:
  accent: '#a64c2b'
  accent-hover: '#9d3e18'
  accent-active: '#8c2e01'
  accent-900: '#652810'
  accent-subtle: '#fef3ef'
  surface-bg: '#faf9f5'
  surface-side: '#f5f4ed'
  surface-card: '#ffffff'
  surface-raised: '#f0eee6'
  surface-hover: '#e8e5da'
  text-primary: '#141413'
  text-secondary: '#5e5d59'
  text-disabled: '#6b6a63'
  text-placeholder: '#6b6a63'
  text-inverse: '#ffffff'
  border-default: '#e8e6dc'
  border-strong: '#87857c'
  border-focus: '#c15f3b'
  status-info: '#2557b0'
  status-success: '#0e7446'
  status-warning: '#955400'
  status-error: '#bb2530'
  dark-surface-bg: '#262624'
  dark-surface-side: '#1f1e1d'
  dark-surface-card: '#30302e'
  dark-surface-raised: '#3a3a37'
  dark-surface-hover: '#44443f'
  dark-text-primary: '#faf9f5'
  dark-text-secondary: '#c2c0b6'
  dark-text-disabled: '#aaa79d'
  dark-text-placeholder: '#aaa79d'
  dark-text-inverse: '#141413'
  dark-accent: '#e59277'
  dark-accent-hover: '#ff9c7c'
  dark-accent-active: '#db7959'
  dark-accent-subtle: '#3a2924'
  dark-border-default: '#3e3d39'
  dark-border-strong: '#8a877f'
  dark-border-focus: '#e59277'
  dark-status-info: '#8cb6fa'
  dark-status-success: '#52c88f'
  dark-status-warning: '#eba640'
  dark-status-error: '#ff9499'
  calm-surface-bg: '#fcfcfc'
  calm-surface-side: '#f5f5f6'
  calm-surface-raised: '#eeeef0'
  calm-surface-hover: '#e3e3e6'
  calm-text-primary: '#1d1d20'
  calm-text-secondary: '#5f626a'
  calm-border-default: '#e5e5e8'
  calm-border-strong: '#8a8c93'
  calm-dark-surface-bg: '#0f1011'
  calm-dark-surface-side: '#0b0c0d'
  calm-dark-surface-card: '#151618'
  calm-dark-surface-raised: '#202226'
  calm-dark-surface-hover: '#2a2c31'
  calm-dark-text-primary: '#f7f8f8'
  calm-dark-text-secondary: '#90959e'
typography:
  display:
    fontFamily: "'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif"
    fontSize: '2.625rem'
    fontWeight: 700
    lineHeight: 1.2
  headline:
    fontFamily: "'Source Serif 4 Variable', 'Source Serif 4', Georgia, serif"
    fontSize: '1.75rem'
    fontWeight: 600
    lineHeight: 1.3
  title:
    fontFamily: "'Instrument Sans Variable', 'Commissioner Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: '1.25rem'
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "'Instrument Sans Variable', 'Commissioner Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: '0.875rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Instrument Sans Variable', 'Commissioner Variable', 'Instrument Sans', system-ui, sans-serif"
    fontSize: '0.75rem'
    fontWeight: 600
    lineHeight: 1.33333
  mono:
    fontFamily: "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', monospace"
    fontSize: '0.875rem'
rounded:
  sm: '4px'
  md: '8px'
  lg: '12px'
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
    height: '40px'
    padding: '0 16px'
  button-primary-hover:
    backgroundColor: '{colors.accent-hover}'
  card:
    backgroundColor: '{colors.surface-card}'
    rounded: '{rounded.lg}'
    padding: '16px'
  input:
    backgroundColor: '{colors.surface-card}'
    textColor: '{colors.text-primary}'
    rounded: '{rounded.md}'
    height: '40px'
    padding: '0 12px'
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

**Creative North Star: "The Paper Ledger"**

lifekit's interface reads like a well-kept ledger on warm paper: a quiet cream ground, white cards held by a hairline, a serif for the figures and headings that matter and a humanist sans for everything you act on. Nothing decorates; every pixel serves reading a value, a record or a status correctly at a glance. Density serves daily checking on desktop and phone, in light and dark.

This page is the look, for every lifekit app: templates, rhythm tokens and components. How the interface behaves (loading and empty states, feedback, form validation, tables, keyboard, charts and number formatting) follows the eight principles in [docs/design/guardrails.md](docs/design/guardrails.md), which also names the check behind each rule. What a domain's figures mean and how they read belongs to that app's own pattern page, not here; money is Finance Sentry's, [docs/design/patterns.md](https://github.com/lifekit-hq/finance-sentry/blob/main/docs/design/patterns.md) in its repository.

**Characteristics:**

- Two families: Source Serif 4 (variable, optical sizes) for display, headline and big figures, Instrument Sans (variable) for title, body and label; Plex Mono for code only. Instrument Sans has no Cyrillic, so Commissioner (variable), matched to its x-height, width and weight, draws Ukrainian, the hryvnia sign and the Ukrainian apostrophe beside its Latin. All are self-hosted from `@fontsource-variable` and `@fontsource`.
- Tabular figures everywhere, so number columns align even where a component forgets `tabular-nums`.
- The look owns the neutral surfaces, text and borders. The app's seed owns the accent and the chart colours, so each app keeps its own accent and brand mark on the same paper. Status colours are the look's, at text grade: blue `#2557b0`, green `#0e7446`, amber `#955400`, red `#bb2530`. Info has its own hue and never reads as a second accent.
- Cards are held by a hairline, not a shadow. Shadow is reserved for overlays (menu, tooltip, dialog, sheet); those also carry a hairline so they keep an edge on dark surfaces.
- Soft corners: 8px for controls and fields, 12px for cards, menus and sheets, 4px for a checkbox; chips, tags, badges and avatars are pill.

The values on this page are **Warm's**, the ones `theme.css` declares unscoped. The next section is how the second look, Calm, replaces them.

## Presets

A preset is a look the whole library can wear, chosen like a theme. `data-preset="<id>"` on `<html>` sits next to `data-theme` (light or dark), and the seed colour is a third axis, so the result is **theme x seed x preset**: any look in light or dark under any seed colour, with no cross-wiring. **No attribute means Warm**: Warm is the unscoped base of `theme.css`, so an app gets it with no attribute and no configuration. **Calm** is the alternative every app offers, `data-preset="calm"`.

A preset is one CSS file, `@lifekit-hq/tokens/presets/<id>.css`, that overrides token names under `:root[data-preset='<id>']` and loads its own font if it needs one (so the font is fetched only when the preset is active). It sets values, not structure: components keep their DOM, inputs and behaviour, and take only paint from tokens. **A look owns the neutral surface, text and border roles and nothing else of `--color-*`**: accent, status and chart colour belong to the seed palette, which is set inline on `<html>` and beats any stylesheet anyway. The seed engine itself sets only the accent and chart roles; it solves their contrast against the look's surfaces (`LOOK_SURFACES` in `projects/tokens/engine/looks.mjs`).

- **Selecting one.** `PresetService` (`@lifekit-hq/ui`) reads, sets and persists the choice (`cmn-preset`, per device; Warm is stored too, so an app whose `index.html` ships another preset can tell a user who picked Warm from one who picked nothing). A stored `linear` from before 7.0 reads as `calm`, and any other unknown id as Warm. Every app offers Warm and Calm with no `provideDesignPresets`, preset stylesheet or `data-preset` in `index.html` (`theme.css` carries every preset); `provideDesignPresets` is only for a preset an app brings itself, and `cmn-appearance-settings` always shows the Design control. The pre-paint theme script restores the choice before first paint, so the page never flashes the wrong look first.
- **Previewing one.** The Storybook toolbar's Design global renders every story in a preset.
- **Hooks.** A value cannot change anatomy the base fixes (a hairline card against a shadowed one, a pill against a bar for the selected nav item, a line tab against a filled one, the toggle's geometry, the secondary button's colours). Those are the `--cmn-*` hook tokens in the PRESET HOOKS block of `theme.css`, each defaulting to its Warm value, and the semantic radius (`--cmn-radius-control|field|surface|inset`) says which size step a kind of thing takes. Components read them through `cmn-*` utilities and never by value; the table is in `projects/tokens/presets/README.md`.
- **Checked per preset.** `npm run test:tokens` runs the rules over every file in `presets/`: only its own selector, only tokens `theme.css` declares, colour only for the neutral roles, dark and per-width values restated, field borders 3:1 on the surfaces in light and dark, `-bg`/`-fg` pairs 4.5:1, the 44px phone floor on `--size-touch` and `--cmn-control-h`, and a rule for each hook (`HOOK_RULES`). The contract, with an example file, is `projects/tokens/presets/README.md`.

### Calm preset

`@lifekit-hq/tokens/presets/calm.css`, `data-preset="calm"`: dark-friendly, denser and cooler, picked from three rendered options on 2026-11-10 (as Linear, renamed in 7.0). It is a look and not a palette: it sets only neutral surfaces, text and borders, so the app keeps its own accent.

- **Type.** Inter, the variable file with its optical-size axis (Display cut at heading sizes) for both display and sans, self-hosted through `@fontsource-variable/inter` and imported by the preset itself, so an app on Warm never fetches it. The type ramp stays the library's.
- **Surfaces.** Ground `#fcfcfc` / `#0f1011`, side `#f5f5f6` / `#0b0c0d`, card `#ffffff` / `#151618`, raised `#eeeef0` / `#202226`, hairline `#e5e5e8` / `#26282c`, field outline `#86888f` (3:1), text `#1d1d20` / `#f7f8f8`, second text `#5f626a` / `#90959e`.
- **Density.** From 768px: rows 36px (`--cmn-size-lg`), controls and nav items 32px. Below 768px the preset sets nothing, so a phone keeps Warm's 44px rows and dialogs stay bottom sheets (Apple HIG: 44px floor).
- **Shape.** Radius 4 / 6 / 8px: a control and a field 6px, a card, menu and sheet 8px, a checkbox 4px. A resting card keeps the hairline and no shadow; the table header has no fill.
- **Navigation.** A 32px row, 6px radius, inset 8px, selected by a neutral hover fill rather than the accent. The segmented control is a rounded outline with a neutral chosen cell; the toggle is 36 x 20px.
- **Motion.** 100 / 160 / 240ms, shorter than Warm's, on the same curves.

It is checked by the per-preset rules, previewed in Storybook's Design toolbar, and held still by `projects/ui/e2e/screens/calm.spec.ts`: the template, controls, lists and shell golden screens at 390 and 1280, light and dark, baselines of their own. Warm's are the default screen specs (`templates`, `controls`, `lists` and `shell`).

## Colors

Warm paper neutrals with one voice, the app's accent (restrained: accent only for the primary action, selection, focus and state). Light ground is `#faf9f5`; dark ground is `#262624` with cards at `#30302e`. The side and bar surfaces (`surface-side`: `#f5f4ed` / `#1f1e1d`) sit a step off the ground, so the shell reads as frame and the page as paper.

The pairs the look is built on, all checked by `npm run test:tokens`: text `#141413` on ground 17:1 and `#faf9f5` on dark ground; second text `#5e5d59` / `#c2c0b6` at 4.5:1 or more on card and raised; field outline `#87857c` / `#8a877f` at 3:1; accent text on its subtle fill at 4.5:1. Finance Sentry's petrol, the dashboard's and the other apps' seeds apply on top: an app's accent and chart series come from its seed, solved against these surfaces.

### Named Rules

**The Token-Only Rule.** Components use only `--color-*` tokens; no colour literals in components.
**The Text-Grade Rule.** Body and placeholder text reach 4.5:1 in both themes, and status colours reach 4.68:1 as text on their own 15% tint. Text on accent or status fills uses `text-inverse`, never hard-coded white.
**The More-Contrast Rule.** Under `prefers-contrast: more` each look raises its text to 10:1 (body) and 7:1, outlines to 4.5:1 and status text to 7:1.
**The Placeholder Rule.** Placeholder text uses `text-placeholder` (at least 4.5:1 in both themes), never `text-disabled`.

## Typography

**Families:** Source Serif 4 for display, headline and big figures; Instrument Sans for title, body and label. Hierarchy is carried by size and weight. The serif is `font-display` (`--font-display`); the library's `font-headline` takes it too, and is used only for page titles and big figures. Title-size text (the brand, the top bar title, a dialog title, h3 and h4) is Instrument Sans. Commissioner comes second in `--font-sans` and draws only what Instrument Sans cannot (Cyrillic, ₴, ʼ), so a line such as "Light майонез" never falls to the device's font; Source Serif 4, Inter and Plex Mono draw Cyrillic themselves.

- **Display** (Source Serif 4, 700, 2.625rem, 1.2): page titles in large layouts. `text-cmn-4xl`.
- **Headline** (Source Serif 4, 600, 1.75rem, 1.3): stat values, big figures and section titles. `text-cmn-2xl`. Page titles use `text-cmn-3xl` (2rem).
- **Title** (Instrument Sans, 600, 1.25rem, 1.4): card titles. `text-cmn-lg`.
- **Body** (400, 0.875rem, 1.5): default UI text. `text-cmn-sm`; `text-cmn-md` is 1rem / 1.5.
- **Label** (600, 0.75rem, 1.33333): sentence case, 12px minimum. No uppercase or tracked micro-labels. `text-cmn-xs`.

Under Calm both families are Inter, so the five roles are unchanged and only the face differs. The sizes are the library's five roles and the only sizes the ramp has.

### Named Rules

**The rem Contract Rule.** The scale is in rem and assumes a 16px root. A consumer that overrides the root font size silently rescales every token, so none may.
**The 12px Floor.** No text below 12px. No `text-[10px]` or `text-[11px]`; use the ramp.

## Layout

A 4px spacing base (`cmn-1` to `cmn-16`), an arbitrary length off that scale fails the drift check. Control heights are the layout sizes `--cmn-size-xs/sm/md/lg` = 24 / 32 / 40 / 44px (`h-cmn-size-*`); the default control is 44px on a phone and 40px from 768px. App chrome comes from `cmn-app-layout`: a collapsible sidebar with a top bar on desktop, and a bottom tab bar on phones whose last tab, More, is a page the app builds. The shell owns the bars; the page template owns the screen between them. Data tables become list rows on phones. More space above a heading than below it.

### Page templates

Every routed page sits in a page template, `cmn-page`. Its `kind` names the archetype of the screen (`list`, `detail`, `form`, `settings`, `overview`, `chat` or `split`), and the template, not the page, owns the composition:

- **One left edge.** The title, the notices and the content share the page's left edge, inset from main by the page gutter. A template's kind names the columns content may start on: a list, a detail, a form and a settings page each have one; an overview has a main column and a rail, a deliberate second column beside it; a chat page has one, the conversation, and keeps its list of sessions in a drawer, never a second panel on the left; a split page has a list and, from 1280px, a detail pane beside it (below that the record opens in the drawer).
- **Reading width.** Each kind sets its column's width: a list and a form read at 640px, a detail and a settings page at 720px (a key-value list's values, and a settings section's heading column beside its controls, need the room). An overview runs the page's 1200px: its main column takes the frame's width less a 320px rail, which sits beside it from 1280px and under it below that; a body that runs several screens beside the short rail is the template as drawn, not an unbalanced opening row, and the route scan accepts it. A split page's list column is 420px from 1280px and the pane takes the rest (508px or wider); below 1280px the list reads at 640px and the record opens in a drawer. A chat page runs the frame's width and its full height: the conversation fills it, and the sessions list opens from a Sessions button beside the title as a bottom sheet on a phone and a side panel from 768px, on every viewport. A text field keeps a reading width (at most 640px), never a phone layout stretched to the desktop.
- **The title.** The large title the route declares is drawn inside the page frame, and the title gap (at least 16px) sits under the large title. The shell still collapses it into the top bar on scroll. With the shell's PC title-bar option, from 840px the title is the top bar's heading instead, in the Title role (`text-cmn-lg`, 20px, a 1.25 step over a 16px h2), search sits in the sidebar, and the page frame draws no large title.
- **Rhythm.** Top-level blocks sit a section gap apart; inside a group (a heading and its rows, a field and its button) the gap is the group gap. Stacked surfaces keep at least 8px apart.
- **Controls side by side share one height** (`--cmn-control-h`): the md input, button, select and search field. It is 44px on a phone, which is the touch target (`--size-touch`) a phone control must keep, and 40px from 768px; a smaller control (a 24 or 32px icon button, a 32px chip) keeps its drawn size and gets a 44px hit area below md.

A page sets no padding, margin or width of its own; it projects its blocks. A page outside a template fails the lint: `lifekit/page-root` is an error in the shared ESLint config, and the screen check's C0 fails a route that is not built on `cmn-page`. `cmn-page-container` is gone (5.0).

The rhythm is five tokens in `theme.css`, read through the preset's `cmn-*` spacing steps:

| Token               | Phone | From 768px | Tailwind              |
| ------------------- | ----- | ---------- | --------------------- |
| `--cmn-page-gutter` | 16px  | 32px       | `px-cmn-page-gutter`  |
| `--cmn-title-gap`   | 16px  | 24px       | `mb-cmn-title-gap`    |
| `--cmn-section-gap` | 32px  | 32px       | `gap-cmn-section-gap` |
| `--cmn-group-gap`   | 12px  | 12px       | `gap-cmn-group-gap`   |
| `--cmn-control-h`   | 44px  | 40px       | `h-cmn-control-h`     |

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

Flat by default: a hairline border (`border-default`) on `surface-card`, on a ground one tone off it. Shadows are for overlays only (menu, popover, tooltip, dialog, bottom sheet). A surface is held by its border or its shadow, never both, with one exception: the menu, tooltip, dialog and command palette carry a shadow and a hairline `border-default`, because a shadow alone is invisible on near-black dark surfaces. The side nav and bars sit on `surface-side`, a step off the ground.

## Shapes

Soft and small. `--radius-sm`, `--radius-md` and `--radius-lg` are 4 / 8 / 12px: a checkbox takes 4px, a control and a field 8px, a card, menu and sheet 12px; the pill (`--radius-full`) is for chips, tags, badges and avatars. Calm sets 4 / 6 / 8px. No off-scale literals: a radius is `0`, the pill, a circle (`50%`) or a `--radius-*` token.

## Motion

Animate transform and opacity only, never layout properties (no `transition` on width or height). Every animation has a `prefers-reduced-motion` path: movement becomes a fade or nothing, and only a spinner keeps turning.

Durations and easings are tokens, never literals: `--cmn-duration-short` (150ms: a toggle, a fade, a small state change), `--cmn-duration-medium` (240ms: a surface entering or leaving, a crossfade) and `--cmn-duration-long` (400ms, the cap: a large or full-screen move). Two curve families: the productive ones for the everyday, `--cmn-ease-standard` for anything that stays on screen, `--cmn-ease-decelerate` for what arrives, `--cmn-ease-accelerate` for what leaves; and the expressive ones, `--cmn-ease-expressive-standard`, `-decelerate` and `-accelerate`, for the larger surfaces that carry the screen (the bottom sheet, the drawer). Tailwind reads them as `duration-cmn-*` and `ease-cmn-*` (`ease-cmn-expressive*`). The old `--cmn-ease-emphasized-*` names are deprecated aliases of the productive curves, removed in the next major. A leaving surface is faster than an arriving one. A skeleton's sheen is the one decorative loop: it sweeps by transform, in `--color-skeleton-sheen` over `--color-skeleton`, and stops under Reduce Motion.

### Overlays and toasts

Each follows the usual pattern for its kind, on the tokens above and nothing else. A surface arrives on `--cmn-duration-medium` with a decelerate curve and leaves on `--cmn-duration-short` with an accelerate one, faster than it came; the scrim fades on the same two timings, so it never lingers after its surface (CDK's own 400ms backdrop fade is overridden).

- **Bottom sheet, action sheet, full-screen sheet and side drawer** (a side panel and an iOS sheet): slide their own height or width on the expressive curves, as before. The scrim now fades with them, and the drawer waits `--cmn-duration-short` before it is taken down, the length of its own exit.
- **Centred dialog** : fades in while settling down `--cmn-motion-distance-md` (24px), and fades out the same way on close. A close predicate that vetoes the close brings it back.
- **Toast** (Material 3's snackbar, since inline notifications are static): rises `--cmn-motion-distance-sm` (8px) while it fades in, and fades out the same way. The stack keeps a removed toast drawn, inert, for the length of its exit, then takes the overlay down; its timer and pause rules are unchanged. A toast drawn alone, outside the stack, does not move.

Under Reduce Motion the exits are skipped as well as the movement: the surface, its scrim and the toast go at once.

### Lists, chips, toggles and tabs

All on the same tokens, none longer than `--cmn-duration-medium`, none with a loop, and every one off under Reduce Motion.

- **Colour and fill changes** (a chip selecting, a tab's line, a row's hover fill, a toggle's track, a checkbox): The state change: `--cmn-duration-short` on the standard curve. Tailwind's bare `transition`, `transition-colors` and `transition-opacity` take that duration and curve as their defaults, so a control that only says `transition-colors` follows the tokens too.
- **Toggle thumb**: slides its own width on the same short, standard transition.
- **Tab switch**: Line tabs move only the selected line. The panel's new content fades in over `--cmn-duration-short` (Material 3's fade-through), opacity only; a routed tab group leaves the page fade to the shell.
- **List rows** (`cmnListMotion`, on `cmn-list-section` and on the filter bar's applied chips): a row added fades in while rising `--cmn-motion-distance-sm` over `--cmn-duration-medium` (entrance, decelerate). A row removed stays where it stood, inert, and fades out over `--cmn-duration-short` (accelerate), faster than it came. The rows that shift (below an add or a remove, or a reorder) slide from their old place over `--cmn-duration-medium` on the standard curve, by transform. The rows a list starts with are drawn as they are, and so are rows that arrive in a list that had none (data filling an empty list is the usual way a list starts), so only a genuine add or remove on a list with rows fades; and a page of more than twelve rows changing at once (a new screen's worth) is not animated.

### Skeleton to content, expand and collapse, and the route

- **Skeleton to content** (`cmn-async-state`): content that replaces a skeleton, an empty state or an alert fades in over `--cmn-duration-short` on the standard curve. On by default (`crossfade`, which follows `keepContent` when unset; `[crossfade]="false"` opts out). Content already there at the first render, and content kept on screen through a refresh, is not faded. The skeleton itself leaves at once: it is a placeholder, not a surface.
- **Expand and collapse** (`cmn-disclosure-row` and the panel of `cmn-tile-grid`; the height is never animated, see the rule above): the content fades in while rising `--cmn-motion-distance-sm` over `--cmn-duration-medium` on the decelerate curve, and fades out over `--cmn-duration-short` on the accelerate curve before it leaves the layout, inert while it does. The chevron turn is the row's own cue. Under Reduce Motion the content opens and closes at once.
- **Route** (Material 3's fade-through for a change of destination): `cmn-app-layout` fades the page region in over `--cmn-duration-medium` on the standard curve when the matched page changes. It is the shell's own motion, so it is on in every app that uses the shell with no router feature to add. It stands down for the first navigation, for a navigation that changes only params, query params or the fragment, under Reduce Motion, and when a view transition is already crossfading the page.

### Pull to refresh

A tab root pulled down from the top reloads (Apple HIG, Refreshing content; docs/PHONE-CONTRACT.md, Pull to refresh). The content follows the finger at half its travel by transform, up to 96px, and rests one control height (`--cmn-size-lg`, 44px) down under a round indicator while the reload runs. It settles back on `--cmn-duration-medium` with `--cmn-ease-expressive-decelerate`, as a sheet does; the indicator fades on `--cmn-duration-short` with `--cmn-ease-standard`, and a finger moving either is never animated. Under Reduce Motion the content does not move at all: the indicator fades in a `--cmn-motion-distance-sm` step below the bar, and its arc is the one thing that keeps turning. No token is added.

### View transitions

The shell already fades the page in on a route change (above). An app that wants the true crossfade, where the old page fades out as the new one fades in, enables a View Transition once in its app config, and the shell stands down for it:

```ts
provideRouter(APP_ROUTES, withPreloading(TabPreloadStrategy), withLkViewTransitions());
```

`withLkViewTransitions()` (`@lifekit-hq/core`) crossfades only when the matched route changes: a navigation that changes only params, query params or the fragment (a filter chip, a search, a URL-synced store's `replaceUrl` write) skips the transition, so the page never fades as a frozen snapshot that swallows taps. It also skips under `prefers-reduced-motion`. The crossfade is opacity only, timed by `--cmn-duration-medium` and `--cmn-ease-standard` (`::view-transition-old/new(root)` in `theme.css`). Where a page shares an element with the next (a row and its detail header), name it with `view-transition-name` on both sides, never on a repeated element. Browsers without View Transitions (older Safari) navigate without one, so nothing may depend on it.

### Blur

The D16 decision: the tab bar and the top bar blur what scrolls under them (`backdrop-blur-md`), and this document used to say "no backdrop blur". The code stays and the rule changes. The fixed bars sit over scrolling content on every page, an opaque bar would hide that the page continues under the thumb, and the translucent tab bar is how iOS draws its own, which is what the installed app is meant to feel like. Blur is confined to those two surfaces so it stays cheap to paint: no blur on cards, sheets or lists, and no stacking of blurred layers. The bars should drop to an opaque `surface-card` under `prefers-reduced-transparency: reduce`; they do not yet, so add it with the next change to either bar.

## Components

- **Buttons:** `primary` is the accent fill with a `text-inverse` label; `secondary` is the neutral `surface-raised` fill with primary text and a hairline `border-default`, lighter than the primary; `tertiary` is outlined in the accent; `ghost` is accent text with no box; `destructive` is the error fill, with `danger-tertiary` and `danger-ghost` beside it. Sizes are `sm` 32px, `md` (the default, `--cmn-control-h`: 44px on a phone, 40px from 768px) and `lg` 44px, with an 8px radius, a medium-weight 14px label and 16px side padding. Every kind has a 1px border (transparent unless the kind draws one), so kinds never change the box. Focus is the inset ring (`shadow-cmn-focus-inset`: the border turns to `border-focus`, then a 1px ground-coloured line inside it). A disabled button is drawn in its own greys, never dimmed.
- **Chips:** pill, `surface-raised` fill; selected fills with the accent.
- **Tags:** a read-only pill in label size (12px, regular), 24px tall (`size="lg"` 32px). The four status hues plus neutral: a `status-*-subtle` fill with text in the hue (blue info, green success, amber warning, red error), `surface-raised` and `text-secondary` for neutral.
- **Cards:** a 1px hairline (`--cmn-card-border-color`), `surface-card`, 12/16/24px padding, 12px radius. Never nested.
- **Checkbox and toggle:** the checkbox is a 16px box with a 4px radius and a 1px `border-strong` outline, filled with the accent (`accent-default`) and a `text-inverse` check when on; its focus is a 2px outline offset by 1px. The toggle is a 44 x 24px pill track: `border-strong` grey off, the accent on (`--cmn-toggle-on`), with an 18px white thumb in a 3px pad; the thumb's position, not its size, animates. A 44px hit area is kept on a phone.
- **Alerts:** the kind's `status-*-subtle` fill, a 1px stripe in the kind's colour on the leading edge (`--cmn-alert-stripe`, `border-l-cmn-bar`) and a 1px hairline of it on the other edges, at least 48px tall, with a 16px icon in the kind's colour and a 32px dismiss button that presses at 44px on a phone.
- **Field geometry (token):** a field takes its fill from `--cmn-field-bg` (the `surface-card` tone, `bg-cmn-field`), with the outline in `--cmn-field-border-color` (`border-strong`, 3:1). `cmn-input`, `cmn-textarea`, `cmn-select` and `cmn-search-input` are on them.
- **Inputs:** a full 1px `border-strong` outline (3:1) on the `bg-cmn-field` card tone, 8px radius, `--cmn-control-h` tall by default (44px on a phone, 40px from 768px), 12px side padding. Hover moves the fill to `surface-hover`; focus draws a 2px `border-focus` outline; an error draws the same outline in the error colour, with the message below it. A disabled field greys its text and border.
- **Data table:** on desktop, a header row on `--cmn-table-head-bg` (`surface-raised` in Warm, none in Calm), sentence case in primary text, 14px semibold; body rows divided by a hairline, right-aligned tabular numbers; an actionable row fills with `surface-hover` and takes the inset focus outline. Tables stay desktop only; on a phone the same data is list rows (C5).
- **List rows:** at least 44px tall with hairline dividers. A row that only shows data does not answer the pointer; a pressable row (`action`) fills with `surface-hover` on hover and `surface-raised` when pressed. A row's action is a quiet trailing icon (`cmn-list-item-row` `trailingIcon`), not a bordered text button repeated on three or more rows.
- **List sections:** a header in sentence case, 14px semibold in the primary text colour, at least 40px tall, with the group gap under it.
- **Structured list:** `cmn-description-list` is hairline-divided rows, the label regular-weight in the secondary text colour beside a primary-text value (stacked on a phone).
- **Expandable row:** `cmn-disclosure-row` is at least 44px tall, a hover fill, a chevron that turns a quarter turn from right to down, and the open content on the page ground. The chevron leads the row from `md` and trails on a phone, where an iOS disclosure indicator sits; the turn is a transform and holds still under Reduce Motion. The desktop expandable table (a `cmn-data-table` with expandable rows) is a later step; until then a disclosure row inside a `cmn-card` is the pattern.
- **Tile grid (the one disclosure pattern for a detail view):** `cmn-tile-grid` is a grid of one-line fact tiles, each a button, that share one panel. The shape is borrowed, not invented: the detail view of the Matrix by Taras Guk. A tile is a clickable tile (hairline border, 16px padding, at least 48px tall, hover on `surface-hover`): a small muted label (label-01, `text-secondary`) over one bold headline value (20px semibold, tabular figures). Three columns from `md`, two on a phone, an 8px gap. Pressing a tile opens the panel full width directly under the row that tile sits in; pressing another moves it, so at most one is open (an exclusive accordion), and pressing the open tile closes it. The open tile takes the `accent-subtle` fill and an accent label. The panel is a `surface-raised` region with no border (a bordered panel would nest the charts it holds inside another surface, C6), repeats the tile's label and headline in its header, and has a close button. It is capped: the summary first, then the evidence as at most three charts, and a link out for anything more; a panel that needs more is a page. The open tile can ride in the URL fragment (`linkable`, `#premium`), so a detail view is shareable at its panel. Each tile carries `aria-expanded` (and `aria-controls` while open); opening moves focus into the panel, a labelled region; Escape or the close button closes it and returns focus to the tile. The panel arrives with the expandable row's motion (see Motion) and goes at once under Reduce Motion. A detail view discloses with this and nothing else: no second idiom beside it, no accordion of sections, no tabs for the same job. `cmn-disclosure-row` stays for the rows of a list or a table, where each row is one record. The golden screen is `Templates/Detail`, `PhoneWithTiles` and `DesktopWithTiles`, light and dark.
- **Tabs:** line tabs by default (`--cmn-tab-indicator`, 2px): 40px tall, side by side with no gap, each with its own bottom border (hairline grey, `border-strong` on hover, the accent when selected), 14px with the selected label semibold in primary text, and the 2px inset focus outline. A tab presses at 44px on a phone.
- **Segmented control:** a rounded outline (`--cmn-segmented-outline`, `border-strong`), cells 40px tall (44px on a phone), the chosen cell tinted with `accent-subtle` and labelled in the accent in Warm (a neutral fill in Calm), hover on `surface-hover`. A disabled chosen cell moves to the neutral `surface-raised` so its disabled text stays legible. Cell padding stays 4px so a row of seven period labels still fits a 390px phone.
- **Search:** the same field as an input: `bg-cmn-field`, a full 1px `border-strong` outline, `--cmn-control-h` tall, a 16px glyph inset 12px and a 32px clear button (44px on a phone), hover on `surface-hover`, a 2px focus outline, greyed (never dimmed) when disabled.
- **Skeleton and loading:** the skeleton presets draw the footprint of the component they stand in for (the list section's 40px heading, the 44px row), so the page does not shift when data arrives; the sheen keeps to transform and opacity. A retry action in an alert is a ghost button: accent text on a transparent box, no border until focused.
- **Verdict header:** `cmn-verdict-header` is the first read of a detail view, the shape of Taras Guk's Matrix detail screen: the state of the thing before its figures. One very large status word (display, 42px, bold) coloured by its tone, up to two tags beside it, one bold 14px caveat line beneath, and the price (28px, tabular) with a day-change tag opposite; from `md` the price sits at the far edge, on a phone it stacks under the caveat. It draws on the page ground, not in a card (cards are never nested and a detail page's first block is not a tile). The status is an input, `{tone, label}` over the tag's five tones (success, warning, error, info, neutral), so the vocabulary belongs to the app; the library fixes the tones, not the words. Colour is never the only signal: the word is the status, and the change tag shows the percent and the absolute move together, each signed, with a rising, falling or flat arrow. A gain tints the success tag, a loss the error tag, a zero move the neutral one. It sits first inside a `cmn-page kind="detail"`, under the route's title. Golden screen: `Templates/Detail` with verdict (`PhoneWithVerdict` and the three beside it).
- **Stat card:** the value is the content. Value in the display serif (`font-headline`) with tabular figures; no uppercase label, no decorative accent.
- **Desktop shell:** the header is 44px (`h-cmn-size-lg`) from `md`, its buttons are square, hover on `surface-hover`, the 2px inset focus outline. The side nav sits on `surface-side`, is 256px (`w-cmn-nav`) and collapses to a 64px rail (`w-cmn-nav-rail`). Its links are 36px tall rows (`--cmn-nav-item-h`) inset 8px with a 2px gap and an 8px radius, a 16px glyph, 14px label in the secondary text colour; hover on `surface-hover`; the selected link fills with the neutral `surface-raised` (`surface-hover` in Calm), takes the primary text colour in semibold and carries `aria-current="page"`. The phone shell is untouched in structure: no hamburger side nav (C4), the 44pt top bar and the 49pt bottom tab bar stay (iOS sizes, which the shell's measured insets depend on).

## Do's and Don'ts

### Do:

- **Do** use only `--color-*`, `--font-*`, `--radius-*`, `--shadow-*` and `cmn-*` tokens.
- **Do** check every story in light and dark.

### Don't:

- **Don't** change the root font size in a consumer.
- **Don't** put white text on status or dark-accent fills.
- **Don't** use a border and a shadow on the same container (menu, tooltip, dialog and command palette excepted), or nest cards.
- **Don't** use monospace outside code, or uppercase tracked labels.
