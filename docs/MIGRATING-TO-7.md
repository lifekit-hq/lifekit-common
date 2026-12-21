# Migrating to 7.0

7.0 replaces the IBM Carbon base with the **Warm** look and makes the seed engine accent-only.
Everything an app imports is unchanged (`theme.css`, the seed stylesheet, the Tailwind preset), but
what they declare is not. All six `@lifekit-hq/*` packages move together; bump them in one commit.

## What an app gets with no change

- **Warm is the default look**: a paper-toned ground, white cards held by a hairline, 8px controls
  and 12px cards, Source Serif 4 for display, headline and big figures and Instrument Sans for
  everything else (both self-hosted from `@fontsource-variable`; IBM Plex Sans is no longer shipped,
  Plex Mono stays for code).
- **Your accent and brand mark stay.** The look owns neutral surfaces, text and borders; the seed
  still owns accent and chart colours.
- Controls are 44px on a phone and 40px from 768px; the 44px phone floor, the 400ms motion cap and
  transform/opacity-only motion hold.

## Breaking changes

| Change                                                                                                                                                                                                         | What to do                                                                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `data-preset` ids: `carbon` and `lifekit` are gone; the default is `warm` (no attribute) and `linear` is renamed `calm`                                                                                        | Replace `data-preset="linear"` with `"calm"`, drop `carbon` and `lifekit`. `PresetService` reads a stored `linear` as `calm` and any other unknown stored id as Warm; the pre-paint script treats a stored `warm` as no attribute.                                                                                 |
| `@lifekit-hq/tokens/carbon-bridge.css` and the `--cds-*` names are removed, and `@carbon/styles` is no longer a devDependency                                                                                  | Delete the import; nothing in the library read it.                                                                                                                                                                                                                                                                 |
| The seed engine sets only accent and chart roles                                                                                                                                                               | A seed no longer sets surfaces, text, borders, status colours, `chart-grid` or `chart-series-9`; read them from the look. Seed contrast is solved against the Warm and Calm surfaces (`LOOK_SURFACES`, exported from the engine). Regenerate seed stylesheets with `npm run build:seeds` if you generate your own. |
| `theme-color` metas and the brand tile no longer follow the seed                                                                                                                                               | The tile is a constant (`LIFEKIT_PETROL`, exported from the brand helpers); the metas use the Warm surface hexes. Re-run `lifekit-chrome-check` and your icon build.                                                                                                                                               |
| Hooks removed: `--cmn-field-border-width`, `--cmn-select-bg`, `--cmn-select-border-width`, `--cmn-nav-active-shadow` (and the `cmn-select`, `cmn-field-frame`, `cmn-select-frame`, `cmn-nav-active` utilities) | Fields are a full 1px outline in every look. Use `border` and `bg-surface-card` where you used the removed utilities.                                                                                                                                                                                              |
| Radii are 4 / 8 / 12px (were `0px`); the large control size and rows are 44px (were 48px); section gap 32px and group gap 12px; the nav rail is 64px                                                           | If you hard-coded a size, read the token instead.                                                                                                                                                                                                                                                                  |
| Fixed-meaning colours (`gain`, `loss`, `category-*`, `asset-*`) have new dark values, and dark status colours are retuned                                                                                      | Nothing to change unless you pinned a hex.                                                                                                                                                                                                                                                                         |
| Chart fallbacks and the `charts-core` default palette follow Warm's light values                                                                                                                               | Only visible where the stylesheet is not loaded.                                                                                                                                                                                                                                                                   |
| The pre-paint theme script changed, so its CSP hash changed                                                                                                                                                    | Update the `script-src` hash from `lifekit-chrome-check` or `@lifekit-hq/tokens/brand`.                                                                                                                                                                                                                            |

## Also changed

- **More contrast** (`prefers-contrast: more`): each look now raises its own text, borders and
  status colours. A seed changes only its accent and chart roles at that level.
- **Intensity is gone.** The slider, `INTENSITY_STOPS`, `DEFAULT_INTENSITY`, the `intensity`
  argument of `derive`, `setSeed` and `seedMarkColors`, the `intensity` field of `SeedChoice`,
  `ThemeSeed`, `AppearancePreference`, `APP_SEEDS` and the picker's change event, and the picker's
  `nearestIntensityStop` and `LkIntensityStop` are removed. Drop the argument where you pass it. An
  intensity your server or a device still holds is ignored; the column may be dropped.
- A custom colour saved under 6.x is re-read and re-saved in the new cache format (version 2), so
  it brings no old surfaces with it.
- The hooks `--cmn-field-border-bottom` and `--cmn-field-focus` are gone with the underline field.
- The side nav's selected link is a neutral fill; the accent no longer marks it.
- The pre-paint script reads a stored `linear` preset as `calm`, so Calm users see no flash of Warm.

## New

- `--color-surface-side` (and `bg-surface-side`) for the side nav and bars, a step off the ground.
- `--font-display` (and `font-display`; `font-headline` now takes it) for the serif.
- `@lifekit-hq/tokens/material-bridge.css` themes Angular Material controls with the looks and the
  app's accent. New controls come from Angular Material: the library takes no new generic control.

## Colours adjusted for contrast

Accent text must reach 4.5:1, so Warm's light accent is `#a64c2b` (a lighter `#b4532f` reaches only
4.28:1 on the raised surface) and its dark accent is `#e59277` (`#d97757` reaches only 3.5:1 on the
raised surface and 4.24:1 on the card). `accent-subtle` in light is `#fef3ef` for the same reason.
