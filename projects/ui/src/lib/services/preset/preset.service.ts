import {
  type EnvironmentProviders,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  type Signal,
  signal,
} from '@angular/core';

import {DOCUMENT, LOCAL_STORAGE} from '../theme/theme.service';

/** A design preset an app offers: the id its stylesheet scopes to, and what a control calls it. */
export interface DesignPresetOption {
  /** The `data-preset` value and the stylesheet name (`@lifekit-hq/tokens/presets/<id>.css`). */
  id: string;
  label: string;
}

/**
 * Lifekit: the look an app gets with no `data-preset` and no configuration, so it is the absence of
 * the attribute (the tokens package styles an absent attribute as Lifekit). It is also a stored
 * choice (`cmn-preset` = `lifekit`), which is how an app whose `index.html` ships another preset
 * tells a user who picked Lifekit from one who picked nothing.
 */
export const DEFAULT_PRESET = 'lifekit';

/** Carbon: the alternative every app offers, selected by `data-preset="carbon"`. */
export const CARBON_PRESET = 'carbon';

/** Linear: dark, dense and quiet; every app offers it, selected by `data-preset="linear"`. */
export const LINEAR_PRESET = 'linear';

const DEFAULT_OPTION: DesignPresetOption = {id: DEFAULT_PRESET, label: 'Lifekit'};
const CARBON_OPTION: DesignPresetOption = {id: CARBON_PRESET, label: 'Carbon'};
const LINEAR_OPTION: DesignPresetOption = {id: LINEAR_PRESET, label: 'Linear'};
const BUILT_IN_PRESETS: readonly DesignPresetOption[] = [
  DEFAULT_OPTION,
  CARBON_OPTION,
  LINEAR_OPTION,
];
const PRESET_STORAGE_KEY = 'cmn-preset';

/**
 * The presets the app offers: Lifekit first, then Carbon and Linear. Every preset the library ships
 * comes with `theme.css`, so every app offers them with no configuration (no provider, no preset
 * stylesheet, no `data-preset` in `index.html`) and the appearance control shows its Design choice.
 * `provideDesignPresets` is only for a preset the app brings itself.
 */
export const DESIGN_PRESETS = new InjectionToken<readonly DesignPresetOption[]>('DESIGN_PRESETS', {
  providedIn: 'root',
  factory: () => BUILT_IN_PRESETS,
});

/**
 * Offers a design preset the app brings itself, next to the ones the library ships (Lifekit, Carbon
 * and Linear), which every app already offers: an app never needs this for those. Import the
 * preset's stylesheet in the app's entry stylesheet as well: this only lists what a user can pick.
 *
 * ```ts
 * provideDesignPresets({id: 'brand', label: 'Brand'})
 * ```
 */
export function provideDesignPresets(...presets: DesignPresetOption[]): EnvironmentProviders {
  const others = presets.filter(preset => !BUILT_IN_PRESETS.some(({id}) => id === preset.id));
  return makeEnvironmentProviders([
    {provide: DESIGN_PRESETS, useValue: [...BUILT_IN_PRESETS, ...others]},
  ]);
}

/**
 * Owns `data-preset` on `<html>`: the design preset, a third axis next to `data-theme` (light or
 * dark) and the seed colour (`--color-*`), so the result is theme x seed x preset.
 *
 * Lifekit is the look with no attribute. Every choice, Lifekit included, is stored under
 * `cmn-preset`, which the pre-paint script in `@lifekit-hq/tokens` reads before first paint, so the
 * page never flashes the wrong preset first. An absent key is no choice, which is not the same as
 * `lifekit`: with none, an offered `data-preset` already on `<html>` (an app that ships a different
 * default in its `index.html`) is kept, and a stored `lifekit` removes that attribute. At start a
 * stored choice wins; anything the app does not offer falls back to Lifekit. A device that stored
 * `carbon` before Lifekit became the default keeps Carbon: that was a choice.
 *
 * The choice is per device. It is not part of the account `appearance` (`AppearanceService`), whose
 * shape belongs to each app's preferences API.
 */
@Injectable({providedIn: 'root'})
export class PresetService {
  private readonly doc = inject(DOCUMENT);
  private readonly storage = inject(LOCAL_STORAGE);
  private readonly presets = inject(DESIGN_PRESETS);
  private readonly current = signal<string>(DEFAULT_PRESET);

  /** The preset in effect: its id, `lifekit` for the default. */
  public readonly preset: Signal<string> = this.current.asReadonly();
  /** Every preset the app offers, Lifekit first. */
  public readonly available: readonly DesignPresetOption[] = this.presets;

  constructor() {
    const stored = this.read();
    const present = this.doc.documentElement.getAttribute('data-preset');
    if (stored !== null && this.offers(stored)) {
      this.apply(stored);
    } else if (present !== null && this.offers(present)) {
      this.current.set(present);
    } else {
      this.apply(DEFAULT_PRESET);
    }
  }

  /**
   * Applies and persists a preset; `lifekit` is stored like any other, so it survives a reload on an
   * app whose `index.html` ships another preset.
   *
   * @throws TypeError when the app does not offer `id`.
   */
  public setPreset(id: string): void {
    if (!this.offers(id)) {
      throw new TypeError(`PresetService.setPreset: not an offered design preset: ${id}`);
    }
    this.write(id);
    this.apply(id);
  }

  /** The preset in effect. */
  public getPreset(): string {
    return this.current();
  }

  private offers(id: string): boolean {
    return this.presets.some(preset => preset.id === id);
  }

  private apply(id: string): void {
    const root = this.doc.documentElement;
    if (id === DEFAULT_PRESET) {
      root.removeAttribute('data-preset');
    } else {
      root.setAttribute('data-preset', id);
    }
    this.current.set(id);
  }

  private read(): string | null {
    try {
      return this.storage.getItem(PRESET_STORAGE_KEY);
    } catch {
      return null;
    }
  }

  private write(id: string): void {
    try {
      this.storage.setItem(PRESET_STORAGE_KEY, id);
    } catch {
      // storage blocked: the choice applies for this session only
    }
  }
}
