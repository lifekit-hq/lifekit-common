# `provideLifekitApp`: one bootstrap call

`provideLifekitApp()` (`@lifekit-hq/ui`) composes the providers every lifekit app repeats in its
`app.config.ts`, so the apps behave the same way without each opting into each piece. It is additive:
every provider it composes stays exported and works on its own.

```ts
provideLifekitApp({
  appId: 'dc',
  version: VERSION, // 'x.y.z'
  userinfoUrl: '/oauth2/userinfo',
  signOutUrl: origin => `/oauth2/sign_out?rd=${encodeURIComponent(`${origin}/`)}`,
  store: AppPreferencesStore, // optional, default `AppPreferencesStore` from `@lifekit-hq/core/preferences`
});
```

## What it composes

| Option                                 | Composes                                                                                | Default                                                              |
| -------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `appId`                                | picks the app: its default colour and, where it has one, its mark                       | required: `lk`, `fs`, `dc`, `bs` or `bk`                             |
| `store`                                | `provideAccountAppearance(store)`, the store `provideGatewayAccount` clears at sign-out | `AppPreferencesStore`                                                |
| `saveErrorMessage`                     | `provideToastPreferenceErrors(message)`                                                 | "Could not save that change. It was undone."                         |
| `presets`                              | `provideDesignPresets(...presets)`: only for a preset the app brings itself             | none: Lifekit, Carbon and Linear are always offered                  |
| `userinfoUrl`, `signOutUrl`, `account` | `provideGatewayAccount({...})` (`account`: `settingsRoute`, `extras`)                   | required: the two URLs                                               |
| `serviceWorker`                        | `provideLifekitServiceWorker(options)`; `false` registers none                          | `ngsw-worker.js`, on in production builds                            |
| `version`, `whatsNew`                  | `provideWhatsNew({storageKey, ...whatsNew, version})`                                   | `storageKey` is `<appId>.whatsNew.lastSeen`; `url` `/whats-new.json` |
| `appMark`                              | `provideAppMark(appId, appMark)`, for an app that has a mark                            | favicon follows the user's colour                                    |
| `seed`                                 | `APP_SEED`: the app's default colour (`#rrggbb`) the Appearance picker starts from      | `APP_SEEDS[appId].seed`                                              |

`bs` (backstage) has no mark yet: it gets no `provideAppMark` and keeps the default `lk` mark until
one is drawn in `@lifekit-hq/tokens/brand/mark`.

What it does not cover stays in the app: the router, `HttpClient` and its interceptors, icons, the
error handler and title strategy, `provideAppVersion`, and any app initializer of its own.

## Equivalence

`provide-lifekit-app.spec.ts` boots an app once on `provideLifekitApp` and once on the hand-composed
set (`provideAccountAppearance`, `provideToastPreferenceErrors`, `provideDesignPresets`,
`provideGatewayAccount`, `provideLifekitServiceWorker`, `provideWhatsNew`, `provideAppMark`), answers
the same two requests and asserts both end up the same: presets offered, appearance synced and loaded
from the account, the save-failure toast, the signed-in account and what Sign out clears and where it
goes, the worker options, the What's new config and the mark.

## How each app's providers map

Read from each app's `app.config.ts` on `main`.

| App                      | Hand-written today                                                                                                                                                                                                                                                                      | Becomes                                                                                                                                                                                                                              |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| lifekit-dashboard (`lk`) | `provideAppearanceSync(AppPreferencesStore)`, `provideToastPreferenceErrors()`, `provideWhatsNew({version, storageKey: 'lifekit-dashboard.whatsNew.lastSeen', includeOwnerNotes})`, an initializer calling `load()`, `provideServiceWorker('sw.js', ...)`                               | `provideLifekitApp({appId: 'lk', version, store: AppPreferencesStore, whatsNew: {storageKey: 'lifekit-dashboard.whatsNew.lastSeen', includeOwnerNotes}, serviceWorker: {script: 'sw.js'}, ...})`. Its push-resync initializer stays. |
| devclaw (`dc`)           | `provideAppearanceSync(AppPreferencesStore)`, `provideToastPreferenceErrors()`, `provideWhatsNew({version, url: 'whats-new.json', storageKey})`, a `load()` initializer, `provideServiceWorker('ngsw-worker.js', {enabled: !isDevMode() && !DEMO})`                                     | `provideLifekitApp({appId: 'dc', version, store: AppPreferencesStore, whatsNew: {url: 'whats-new.json', storageKey: 'devclaw.whatsNew.lastSeen'}, serviceWorker: {enabled: !DEMO ? undefined : false}, ...})`.                       |
| backstage (`bs`)         | `provideAppearanceSync(AppPreferencesStore)`, `provideToastPreferenceErrors()`, `provideWhatsNew({version, storageKey: 'backstage.whatsNew.lastSeen'})`; no service worker                                                                                                              | `provideLifekitApp({appId: 'bs', version, store: AppPreferencesStore, whatsNew: {storageKey: 'backstage.whatsNew.lastSeen'}, serviceWorker: false, ...})`.                                                                           |
| finance-sentry (`fs`)    | `provideAppPreferences()` (= `provideAppearanceSync` + `provideToastPreferenceErrors`), `provideAppServiceWorker()` (`ngsw-worker.js`, production only), no `provideWhatsNew` here                                                                                                      | `provideAppPreferences()` and `provideAppServiceWorker()` become the one call, with `appId: 'fs'`. It adds What's new (`version`) and the `provideAppMark('fs')` it does not have today.                                             |
| basket (`bk`)            | `provideLucideIcons`, `provideAppMark('bk')`, `provideAppPreferences()` (= `provideAppearanceSync` + load and clear following the session), `provideToastPreferenceErrors()`, `provideDesignPresets({id: 'lifekit', label: 'Lifekit'})`, `provideWhatsNew`, `provideAppServiceWorker()` | `provideLifekitApp({appId: 'bk', ...})` replaces the mark, toast, presets (Lifekit is built in; the `provideDesignPresets` line goes), What's new and service worker lines.                                                          |

Two things differ for apps that sign in with their own session rather than the oauth2 gate
(finance-sentry, basket, backstage). `provideAccountAppearance` loads the store at start, and
`provideGatewayAccount` reads `userinfoUrl`. An app whose account follows its own session (basket
loads on sign-in and clears on sign-out) keeps `provideAppearanceSync` and its session effect and
uses the individual providers until it moves to the gate. `provideLifekitApp` is built for the apps
behind the gate: lifekit-dashboard and devclaw today.

Adopting it is each app's own follow-up: its `app.config.ts` changes in its own repo, after the
release that carries `provideLifekitApp` is installed.
