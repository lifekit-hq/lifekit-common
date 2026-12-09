import {InjectionToken} from '@angular/core';

/**
 * The app's own colour as `#rrggbb` (an `APP_SEEDS` entry), set once by `provideLifekitApp`. The
 * appearance picker reads it as the first swatch and the colour a reset returns to, so no page
 * passes `[appSeed]`. Empty when nothing sets it; the seed theme's `--app-seed` applies then.
 */
export const APP_SEED = new InjectionToken<string>('APP_SEED', {
  providedIn: 'root',
  factory: () => '',
});
