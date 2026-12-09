import {DOCUMENT} from '@angular/common';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {ApplicationInitStatus, type EnvironmentProviders, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {SwRegistrationOptions} from '@angular/service-worker';
import {
  ACCOUNT_PREFERENCES_ENDPOINT,
  type AccountPreferences,
  type AppearancePreference,
  AppPreferencesStore,
  PREFERENCE_SAVE_ERROR_HANDLER,
} from '@lifekit-hq/core/preferences';
import {provideLifekitServiceWorker} from '@lifekit-hq/core/pwa';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {provideToastPreferenceErrors} from '../components/toast/provide-toast-preference-errors';
import {ToastService} from '../components/toast/toast.service';
import {CMN_WHATS_NEW_CONFIG, provideWhatsNew} from '../components/whats-new/whats-new.config';
import {APP_MARK} from '../services/app-mark/app-mark.service';
import {APPEARANCE_STORE, AppearanceService} from '../services/appearance/appearance.service';
import {provideAccountAppearance} from '../services/appearance/provide-account-appearance';
import {GATEWAY_ACCOUNT, provideGatewayAccount} from '../services/gateway-account/gateway-account';
import {DESIGN_PRESETS, provideDesignPresets} from '../services/preset/preset.service';
import {LOCAL_STORAGE, PREFERS_DARK, PREFERS_MORE_CONTRAST} from '../services/theme/theme.service';
import {APP_SEED} from '../tokens/app-seed';
import {provideAppMark} from './provide-app-mark';
import {type LifekitAppOptions, provideLifekitApp} from './provide-lifekit-app';

const USERINFO = '/oauth2/userinfo';
const SIGN_OUT = '/oauth2/sign_out';
const BRAND_PRESET = {id: 'brand', label: 'Brand'};
const WHATS_NEW_URL = 'whats-new.json';

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: key => map.get(key) ?? null,
    key: index => Array.from(map.keys())[index] ?? null,
    removeItem: key => void map.delete(key),
    setItem: (key, value) => void map.set(key, value),
  };
}

/** The real page with a `location` that records where Sign out goes instead of leaving. */
function pageWith(location: {origin: string; assign: () => void}): Document {
  return new Proxy(document, {
    get: (target, key) => {
      if (key === 'location') {
        return location;
      }
      const value = Reflect.get(target, key, target) as unknown;
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

/** Boots an app on `providers`, answers its two requests, and reports what it then does. */
async function observe(...providers: (EnvironmentProviders | object)[]) {
  const location = {origin: 'https://app.test', assign: vi.fn()};
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      {provide: LOCAL_STORAGE, useValue: memoryStorage()},
      {provide: PREFERS_DARK, useValue: null},
      {provide: PREFERS_MORE_CONTRAST, useValue: null},
      {provide: DOCUMENT, useValue: pageWith(location)},
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      ...(providers as never[]),
    ],
  });
  await TestBed.inject(ApplicationInitStatus).donePromise;
  const gateway = TestBed.inject(GATEWAY_ACCOUNT);
  const http = TestBed.inject(HttpTestingController);
  http
    .expectOne(ACCOUNT_PREFERENCES_ENDPOINT)
    .flush({appearance: {theme: 'dark', seed: '#112233'}});
  http.expectOne(USERINFO).flush({name: 'Ada Lovelace', email: 'ada@x.io'});
  await Promise.resolve();
  TestBed.tick();

  const toast = vi.spyOn(TestBed.inject(ToastService), 'error').mockImplementation(() => undefined);
  TestBed.inject(PREFERENCE_SAVE_ERROR_HANDLER)({fields: ['appearance']} as never);
  const clear = vi.spyOn(TestBed.inject(AppPreferencesStore), 'clear');
  gateway.signOut();

  const appearance = TestBed.inject(AppearanceService);
  const sw = TestBed.inject(SwRegistrationOptions);
  return {
    presets: TestBed.inject(DESIGN_PRESETS).map(({id}) => id),
    syncedToAccount: TestBed.inject(APPEARANCE_STORE) === TestBed.inject(AppPreferencesStore),
    accountMode: appearance.mode(),
    accountSeed: appearance.seed()?.seed,
    saveFailure: toast.mock.calls,
    user: {label: gateway.account().label, name: gateway.account().name},
    menu: gateway.account().menuItems.map(item => item.id),
    signedOut: {cleared: clear.mock.calls.length, to: location.assign.mock.calls},
    serviceWorker: {
      enabled: sw.enabled,
      strategy: sw.registrationStrategy,
      updateViaCache: sw.updateViaCache,
    },
    whatsNew: TestBed.inject(CMN_WHATS_NEW_CONFIG),
    mark: TestBed.inject(APP_MARK),
  };
}

describe('provideLifekitApp', () => {
  const options: LifekitAppOptions = {
    appId: 'dc',
    version: '3.2.0',
    userinfoUrl: USERINFO,
    signOutUrl: SIGN_OUT,
    serviceWorker: {enabled: false},
    whatsNew: {url: WHATS_NEW_URL, storageKey: 'devclaw.whatsNew.lastSeen'},
  };

  beforeEach(() => document.documentElement.removeAttribute('data-preset'));
  afterEach(() => {
    document.documentElement.removeAttribute('data-preset');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('style');
    document.head.querySelectorAll('link[rel~="icon"]').forEach(link => link.remove());
  });

  it('behaves like the hand-composed set an app wrote before it', async () => {
    const byHand = await observe(
      provideAccountAppearance(),
      provideToastPreferenceErrors(),
      provideDesignPresets(),
      provideGatewayAccount({userinfoUrl: USERINFO, signOutUrl: SIGN_OUT}),
      provideLifekitServiceWorker({enabled: false}),
      provideWhatsNew({
        version: '3.2.0',
        url: WHATS_NEW_URL,
        storageKey: 'devclaw.whatsNew.lastSeen',
      }),
      provideAppMark('dc')
    );
    const composed = await observe(provideLifekitApp(options));

    expect(composed).toEqual(byHand);
    expect(composed).toMatchObject({
      presets: ['lifekit', 'carbon', 'linear'],
      syncedToAccount: true,
      accountMode: 'dark',
      accountSeed: '#112233',
      user: {label: 'Ada Lovelace'},
      signedOut: {cleared: 1, to: [['/oauth2/sign_out']]},
      mark: 'dc',
    });
    expect(composed.saveFailure).toHaveLength(1);
  });

  it('puts the app at its own colour, or the one it passes', async () => {
    await observe(provideLifekitApp(options));
    expect(TestBed.inject(APP_SEED)).toBe('#8e3b8a');

    await observe(provideLifekitApp({...options, seed: '#0a0b0c'}));
    expect(TestBed.inject(APP_SEED)).toBe('#0a0b0c');
  });

  it('offers a preset the app brings next to the shipped ones', async () => {
    const app = await observe(provideLifekitApp({...options, presets: [BRAND_PRESET]}));
    expect(app.presets).toEqual(['lifekit', 'carbon', 'linear', 'brand']);
  });

  it('uses the store the app passes for appearance and sign-out', async () => {
    const clear = vi.fn();
    class OwnStore {
      public readonly appearance = signal<AppearancePreference | null>(null);
      public loads = 0;

      public patch(_: Partial<AccountPreferences>): Promise<boolean> {
        return Promise.resolve(true);
      }

      public load(): Promise<void> {
        this.loads += 1;
        return Promise.resolve();
      }

      public clear(): void {
        clear();
      }
    }
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {provide: LOCAL_STORAGE, useValue: memoryStorage()},
        provideHttpClient(withXhr()),
        provideHttpClientTesting(),
        {provide: DOCUMENT, useValue: pageWith({origin: 'https://app.test', assign: vi.fn()})},
        {provide: OwnStore, useClass: OwnStore},
        provideLifekitApp({...options, store: OwnStore}),
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    expect(TestBed.inject(APPEARANCE_STORE)).toBe(TestBed.inject(OwnStore));
    expect(TestBed.inject(OwnStore).loads).toBe(1);
    TestBed.inject(GATEWAY_ACCOUNT).signOut();
    expect(clear).toHaveBeenCalledOnce();
  });

  it("keeps the default What's new marker per app and the version it was given", async () => {
    const app = await observe(
      provideLifekitApp({...options, appId: 'fs', whatsNew: undefined, serviceWorker: false}),
      provideLifekitServiceWorker({enabled: false})
    );
    expect(app.whatsNew).toEqual({version: '3.2.0', storageKey: 'fs.whatsNew.lastSeen'});
  });

  it('says what a failed save says, in the words the app gives', async () => {
    const app = await observe(provideLifekitApp({...options, saveErrorMessage: 'Not saved.'}));
    expect(app.saveFailure).toEqual([['Not saved.']]);
  });

  it('registers no worker for an app that ships none', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideLifekitApp({...options, serviceWorker: false})],
    });
    expect(TestBed.inject(SwRegistrationOptions, null, {optional: true})).toBeNull();
  });

  it('gives an app with no mark yet the default one rather than failing', async () => {
    const app = await observe(provideLifekitApp({...options, appId: 'bs'}));
    expect(app.mark).toBe('lk');
  });

  it('rejects an app it does not know', () => {
    expect(() => provideLifekitApp({...options, appId: 'zz' as 'dc'})).toThrow(/unknown app "zz"/);
  });
});
