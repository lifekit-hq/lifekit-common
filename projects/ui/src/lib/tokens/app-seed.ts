import {InjectionToken} from '@angular/core';

/**
 * The app's own colour as `#rrggbb` (an `APP_SEEDS` entry), set once by `provideLifekitApp`. The
 * appearance picker reads it as its starting swatch, so no page passes `[appSeed]`. It paints
 * nothing: what the app renders is the seed theme's `--app-seed`, which this must equal. Empty when
 * nothing sets it; the seed theme's `--app-seed` is the picker's start then.
 */
export const APP_SEED = new InjectionToken<string>('APP_SEED', {
  providedIn: 'root',
  factory: () => '',
});
