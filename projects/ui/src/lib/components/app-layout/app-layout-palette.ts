import {type ThemeMode} from '@lifekit-hq/core/preferences';

import {type CommandPaletteItem} from '../command-palette/command-palette-item.model';

/**
 * Palette action id the layout handles itself: flips light and dark and pins the result.
 *
 * @deprecated A toggle can never go back to System. Offer `APPEARANCE_PALETTE_ITEMS` instead; this id
 * is still handled so existing palettes keep working.
 */
export const PALETTE_THEME_ACTION = '_theme';

/** Palette action ids the layout handles itself: set the appearance mode, System included. */
export const PALETTE_APPEARANCE_ACTIONS = {
  system: '_theme:system',
  light: '_theme:light',
  dark: '_theme:dark',
} as const;

/**
 * The standard palette entries for appearance: "Appearance: System", "Light" and "Dark". Spread them
 * into `paletteItems`; the layout applies the choice through `AppearanceService`, so the cache and
 * the account are written together (see `docs/APP-SHELL-STANDARD.md`).
 */
export const APPEARANCE_PALETTE_ITEMS: readonly CommandPaletteItem[] = [
  {
    id: PALETTE_APPEARANCE_ACTIONS.system,
    label: 'Appearance: System',
    icon: 'Monitor',
    group: 'Actions',
  },
  {id: PALETTE_APPEARANCE_ACTIONS.light, label: 'Appearance: Light', icon: 'Sun', group: 'Actions'},
  {id: PALETTE_APPEARANCE_ACTIONS.dark, label: 'Appearance: Dark', icon: 'Moon', group: 'Actions'},
];

export const APPEARANCE_MODE_BY_ACTION: Readonly<Record<string, ThemeMode>> = {
  [PALETTE_APPEARANCE_ACTIONS.system]: 'system',
  [PALETTE_APPEARANCE_ACTIONS.light]: 'light',
  [PALETTE_APPEARANCE_ACTIONS.dark]: 'dark',
};

export const PALETTE_PAGES_GROUP = 'Pages';
export const PALETTE_ACTIONS_GROUP = 'Actions';
export const PALETTE_FALLBACK_ICON = 'Settings2';
export const PALETTE_SIGN_OUT_ICON = 'LogOut';
