# PWA checklist

Installable, offline-tolerant apps use Angular's own `@angular/pwa` / `@angular/service-worker` —
Angular owns the service worker. This repo owns the shared pieces on top of it:

- `AppUpdateService` from `@lifekit-hq/core/pwa` (optional peer: `@angular/service-worker`) —
  exposes an `updateReady` signal, `reload()`, and checks for updates when the app returns to the
  foreground.
- `PushSubscriptionService` from `@lifekit-hq/core/pwa` — the browser half of Web Push over
  `SwPush`, as signals: `isSupported`, `isStandalone`, `requiresInstall` (iOS, not installed),
  `permission`, `subscription`. `subscribe(serverPublicKey)` must run from a user gesture and
  returns the `PushSubscriptionJSON` for the app to POST to its own backend; `matchesKey()` (async,
  reads the live subscription) detects VAPID rotation, `unsubscribe()` drops the subscription, and
  `subscriptionChanges` / `notificationClicks` pass through from `SwPush`. It does no HTTP — each
  app owns its backend, keys and preferences. Inert when the service worker is disabled.
- `PUSH_BACKEND` / `PushBackend` and `resyncPushSubscription()` from `@lifekit-hq/core/pwa` — the app's
  server half of Web Push (`publicKey()`, `register(sub)`, `unregister(endpoint)`), which
  `cmn-push-row` from `@lifekit-hq/ui` uses for the notification opt-in; `resyncPushSubscription()`
  re-sends the browser's subscription once per load.
- `provideLifekitServiceWorker()` from `@lifekit-hq/core/pwa` — the shared registration (after the
  app is stable, `updateViaCache: 'none'`, off in dev) and the `ngsw-config.json` template; see
  [docs/SERVICE-WORKER.md](docs/SERVICE-WORKER.md).
- `<lk-update-prompt>`, `<lk-offline-banner>` and `<lk-install-hint>` from
  `@lifekit-hq/elements`.

Icons, `theme-color`, the manifest's colours and icons, and the head markup follow the
[browser-chrome standard](docs/BROWSER-CHROME.md), which `@lifekit-hq/tokens` ships and
`lifekit-chrome-check` enforces. Each app owns its own app name, URL rules and server config.
Before shipping an app as a PWA, check:

- [ ] **Keep Angular's `assetGroups`.** The generated `ngsw-config.json` caches the app shell
      (HTML, JS, CSS, icons). Don't replace it with a hand-rolled strategy.
- [ ] **Exclude every backend-served navigable path in `navigationUrls`.** The service worker
      answers navigation requests with `index.html`. Any path the server renders itself (auth
      callbacks, file downloads, health pages) must be listed as a `"!/path/**"` exclusion, or the
      app shell will shadow it.
- [ ] **No `dataGroups` over authenticated or personal data** unless that is a deliberate,
      reviewed decision. The default is: cache the shell, never the data.
- [ ] **Serve `ngsw-worker.js` with `Cache-Control: no-cache`**, never `immutable` and never with
      a long max-age. A stale worker script means clients never learn that an update exists.
- [ ] **Set `viewport-fit=cover` and pad for the safe area.** Use
      `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover">`
      and `env(safe-area-inset-*)` padding on fixed headers, footers and tab bars so notches and
      home indicators don't cover content.
