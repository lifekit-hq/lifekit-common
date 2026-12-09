import {
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
  type Type,
} from '@angular/core';
import {AppPreferencesStore} from '@lifekit-hq/core/preferences';

import {provideToastPreferenceErrors} from '../../components/toast/provide-toast-preference-errors';
import {PresetService} from '../preset/preset.service';
import {type AppearanceStore, provideAppearanceSync} from './appearance.service';

/**
 * The whole account-appearance wiring in one call: appearance syncs with the account preferences
 * store, a failed save raises an error toast, and the store loads at start. A failed load leaves
 * the local cache in charge, so the page keeps the theme it painted with. The design presets come
 * with it: Lifekit, Carbon and Linear are offered and the stored choice is in effect from the start,
 * with no `provideDesignPresets`, preset stylesheet or `data-preset` in the app.
 *
 * Pass the app's own store when it has extra account fields; the default is `AppPreferencesStore`.
 * Call `clear()` on the store at sign-out, as the standard says.
 *
 * ```ts
 * provideAccountAppearance()
 * ```
 */
export function provideAccountAppearance(
  store: Type<AppearanceStore & {load(): Promise<void>}> = AppPreferencesStore
): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideAppearanceSync(store),
    provideToastPreferenceErrors(),
    provideAppInitializer(() => {
      inject(PresetService);
      void inject(store).load();
    }),
  ]);
}
