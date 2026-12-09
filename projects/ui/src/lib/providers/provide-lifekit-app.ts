import {type EnvironmentProviders, makeEnvironmentProviders, type Type} from '@angular/core';
import {type LifekitServiceWorkerOptions, provideLifekitServiceWorker} from '@lifekit-hq/core/pwa';
import {BRAND_APPS, type BrandApp} from '@lifekit-hq/tokens/brand/mark';
import {APP_SEEDS} from '@lifekit-hq/tokens/engine';

import {provideToastPreferenceErrors} from '../components/toast/provide-toast-preference-errors';
import {provideWhatsNew, type WhatsNewConfig} from '../components/whats-new/whats-new.config';
import {type AppearanceStore} from '../services/appearance/appearance.service';
import {provideAccountAppearance} from '../services/appearance/provide-account-appearance';
import {
  type GatewayAccountOptions,
  provideGatewayAccount,
} from '../services/gateway-account/gateway-account';
import {type DesignPresetOption, provideDesignPresets} from '../services/preset/preset.service';
import {APP_SEED} from '../tokens/app-seed';
import {type AppMarkConfig, provideAppMark} from './provide-app-mark';

/** The five lifekit apps, by initials: an `APP_SEEDS` key. Only some have a mark (`BrandApp`). */
export type LifekitAppId = keyof typeof APP_SEEDS;

export interface LifekitAppOptions {
  /** Which app this is: picks its default colour and, where it has one, its mark. */
  readonly appId: LifekitAppId;
  /** The version the app is running, `x.y.z`: What's new asks whether this device has seen it. */
  readonly version: string;
  /** The gate's userinfo endpoint on the app's own origin, normally `/oauth2/userinfo`. */
  readonly userinfoUrl: string;
  /** Where Sign out goes: a URL, or a function of the page origin when it must return there. */
  readonly signOutUrl: string | ((origin: string) => string);
  /**
   * The Appearance picker's starting colour (`#rrggbb`), nothing more: it does not change what the
   * app paints, which is the stylesheet's `--app-seed`. It must equal that default, `APP_SEEDS[appId]`,
   * which is what it defaults to.
   */
  readonly seed?: string;
  /** The app's own preferences store (`accountPreferencesStore()`); default `AppPreferencesStore`. */
  readonly store?: Type<AppearanceStore & {load(): Promise<void>; clear(): void}>;
  /** A design preset the app brings itself, offered next to Lifekit, Carbon and Linear. */
  readonly presets?: readonly DesignPresetOption[];
  /** What's new beyond the version: `url`, `storageKey`, `includeOwnerNotes`, `load`, `storage`. */
  readonly whatsNew?: Omit<WhatsNewConfig, 'version'>;
  /** The worker's `script` and `enabled`; `false` for an app that ships none (a hosted demo). */
  readonly serviceWorker?: LifekitServiceWorkerOptions | false;
  /** The Settings route and the app's own items in the account menu. */
  readonly account?: Pick<GatewayAccountOptions, 'settingsRoute' | 'extras'>;
  /** The mark's favicon behaviour; `followSeed: false` for an app with a fixed icon. */
  readonly appMark?: AppMarkConfig;
  /** The toast text when a preference fails to save. */
  readonly saveErrorMessage?: string;
}

const hasMark = (appId: LifekitAppId): appId is BrandApp =>
  (BRAND_APPS as readonly string[]).includes(appId);

/**
 * The whole lifekit app bootstrap in one call, so every app behaves the same way without opting
 * into each piece. It composes, in this order:
 *
 * - `provideAccountAppearance(store)`: appearance synced to the account, the save-failure toast,
 *   the store loaded at start and every design preset offered (Lifekit, Carbon, Linear);
 * - `provideToastPreferenceErrors(saveErrorMessage)`;
 * - `provideDesignPresets(...presets)`, for the presets the app brings itself;
 * - `provideGatewayAccount({userinfoUrl, signOutUrl, store, ...account})`;
 * - `provideLifekitServiceWorker(serviceWorker)`, unless `serviceWorker` is `false`;
 * - `provideWhatsNew({version, storageKey: '<appId>.whatsNew.lastSeen', ...whatsNew})`;
 * - `provideAppMark(appId, appMark)`, for an app that has a mark (not `bs`, yet);
 * - `APP_SEED`: the Appearance picker's starting colour, from `seed` or `APP_SEEDS[appId]`.
 *
 * Every one of them stays exported and works on its own; use them directly for what this call
 * does not cover (router, HTTP client, icons, error handler).
 *
 * ```ts
 * provideLifekitApp({
 *   appId: 'dc',
 *   version: VERSION,
 *   userinfoUrl: '/oauth2/userinfo',
 *   signOutUrl: origin => `/oauth2/sign_out?rd=${encodeURIComponent(`${origin}/`)}`,
 *   store: AppPreferencesStore,
 * })
 * ```
 *
 * @throws Error when `appId` is not one of the lifekit apps.
 */
export function provideLifekitApp(options: LifekitAppOptions): EnvironmentProviders {
  const app = APP_SEEDS[options.appId] as (typeof APP_SEEDS)[LifekitAppId] | undefined;
  if (!app) {
    throw new Error(
      `provideLifekitApp: unknown app "${options.appId}" (known: ${Object.keys(APP_SEEDS).join(', ')})`
    );
  }
  const {appId, store} = options;
  return makeEnvironmentProviders([
    store ? provideAccountAppearance(store) : provideAccountAppearance(),
    provideToastPreferenceErrors(options.saveErrorMessage),
    provideDesignPresets(...(options.presets ?? [])),
    provideGatewayAccount({
      userinfoUrl: options.userinfoUrl,
      signOutUrl: options.signOutUrl,
      store,
      ...options.account,
    }),
    options.serviceWorker === false ? [] : provideLifekitServiceWorker(options.serviceWorker ?? {}),
    provideWhatsNew({
      storageKey: `${appId}.whatsNew.lastSeen`,
      ...options.whatsNew,
      version: options.version,
    }),
    hasMark(appId) ? provideAppMark(appId, options.appMark) : [],
    {provide: APP_SEED, useValue: options.seed ?? app.seed},
  ]);
}
