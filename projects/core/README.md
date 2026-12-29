# @lifekit-hq/core

Angular signal-store features and helpers for the lifekit apps (`withAsyncStatus`,
`withUrlSync`, `ApiService`, …), plus the framework-free
`@lifekit-hq/core/format` and the `@lifekit-hq/core/pwa` entry points, and
`@lifekit-hq/core/preferences` (device and account preference storage) and
`@lifekit-hq/core/routing` (`provideAppTitle(appName)`, the `Page · App` tab title) and
`@lifekit-hq/core/errors` (`statusOf`, `httpFailureText`) and
`@lifekit-hq/core/monitoring` (`provideErrorReporter`, the shared browser error reporter).

## `withAsyncStatus`

Request status for a store: `status` (`'idle' | 'loading' | 'success' | 'error'`) and `errorCode`,
with the `isLoading`, `hasError` and `errorMessage` computeds and `setLoading()`, `setSuccess()`,
`setError(code)` and `setIdle()`. `errorMessage` resolves the code through `ErrorMessageService` and
falls back to `defaultErrorMessage` (default: "Something went wrong. Try again.").

```ts
signalStore(withAsyncStatus({defaultErrorMessage: 'Could not load accounts.'}));
```

### Several requests in one store: `withNamedAsyncStatus`

`withNamedAsyncStatus(name, config?)` is the same feature with every member prefixed by `name`, so one
store can track independent requests, each with its own status, error code and message. Call it once
per request with a distinct name; the features compose like any other `signalStoreFeature`.

```ts
signalStore(
  withNamedAsyncStatus('profile'),
  withNamedAsyncStatus('events', {defaultErrorMessage: 'Could not load events.'})
);
// profileStatus, profileErrorCode, isProfileLoading, hasProfileError, profileErrorMessage,
// setProfileLoading, setProfileSuccess, setProfileError(code), setProfileIdle
// eventsStatus, eventsErrorCode, isEventsLoading, hasEventsError, eventsErrorMessage, …
```

The name is the state field prefix (`profileStatus`) and, capitalised, the infix in computeds and
methods (`isProfileLoading`, `setProfileLoading`). It must be a string literal so the members are
typed, and two features in one store need different names (or they overwrite each other).

## `withUrlSync`

Two-way sync between store state and the query string. Each schema entry maps one state field to one
query param. A param equal to its `default` is left out of the URL.

```ts
signalStore(
  withState<LedgerState>(INITIAL),
  withUrlSync<LedgerState>({
    query: {param: 'q', default: ''},
    page: {param: 'page', default: 1, codec: 'number'},
    'filters.category': {param: 'category', default: [], codec: 'csv'},
    'filters.type': {param: 'type', default: ''},
  })
);
```

### Nested fields

A key is a state field (`query`) or a dot path into an object field (`'filters.category'`), so one
`filters` object can be spread over several flat params (`?category=food,travel&type=debit`). Writing
a nested param replaces only that path; its sibling fields are kept.

### Codecs

`codec` is `'string'` (default), `'number'`, `'boolean'`, `'csv'` or your own `{encode, decode}`.

- `'csv'` maps a `string[]` to one comma-separated param (`?category=a,b`). On read it also accepts
  repeated params (`?category=a&category=b`) and merges them with any CSV values; empty items are
  dropped.
- A custom codec may add `decodeAll(raw: readonly string[])` to read every occurrence of a repeated
  param. Without it only the first occurrence is read.

### Following the URL

The URL is read when the store is created and again on every later `queryParamMap` change, so
navigating on the same, reused route (`/transactions?type=debit` → `/transactions?type=credit`)
updates the state. After init, a param absent from the URL resets its field to the schema `default`;
at init it leaves the initial state untouched. The feature's own URL writes (`replaceUrl: true`) are
not read back.

## `TabPreloadStrategy`

A router preloading strategy for the tab-bar destinations, so the first visit to a tab does not wait
for its lazy chunk. A route opts in with `data: {tabPreload: true}`; every other lazy route loads on
demand, as it does without a strategy.

```ts
export const APP_ROUTES: Routes = [
  {path: 'budgets', data: {tabPreload: true}, loadComponent: () => import('./budgets')},
  {path: 'settings', loadComponent: () => import('./settings')}, // on demand
];

provideRouter(APP_ROUTES, withPreloading(TabPreloadStrategy), withLkViewTransitions());
```

A chunk loads on an idle moment after the first navigation has painted (two animation frames, then
`requestIdleCallback` with a 4s timeout, a timer where that is missing), never during startup. It
does not load at all when the reader asked to save data (`saveData`), the connection is metered
(`type === 'cellular'`) or slow (`2g`), and it checks again at the idle moment in case that changed
while it waited. The Network Information API does not exist in Safari, so on iOS (where these apps
run installed) the tabs always preload: nothing can be known, and the chunks are small.

## `withLkViewTransitions()`

Optional. `cmn-app-layout` already fades the page in on a route change, in every app, with no router
feature; add this one for the old page to fade out as the new one fades in, and the shell stands down
for it.

The router's view-transition feature for lifekit apps. It is Angular's `withViewTransitions()`, with
the page crossfade kept to navigations that change the matched route: a tab switch, opening a detail
page. Use it in place of the bare `withViewTransitions()`, which crossfades every navigation, including
the `replaceUrl` writes a URL-synced store makes on each filter, search and range change. During that
fade the page is a frozen snapshot and taps and hovers go to the transition overlay.

The transition is skipped (`skipTransition()`: the DOM updates at once) when the matched route configs
are the same, so only params, query params or the fragment changed, or when the reader prefers
reduced motion. The other `withViewTransitions()` options, such as `skipInitialTransition`, pass
through unchanged. An `onViewTransitionCreated` you pass runs only for a transition that goes ahead.
The crossfade's timing (`--cmn-duration-medium`, `--cmn-ease-standard`) comes from the
`::view-transition-old/new(root)` rule in `@lifekit-hq/tokens/theme.css`.

## Money and numbers: `@lifekit-hq/core/format`

All money and number display goes through one formatter ([guardrails](../../docs/design/guardrails.md)
$1 and $2): CLDR through `Intl`, the narrow symbol first (`₴18,981.48`), the ISO code only when
another currency on the same screen shares the symbol, and a sign on every non-zero delta.

```ts
formatMoney(18981.48, 'UAH'); // '₴18,981.48'
formatMoney(-12.5, 'USD', {delta: true}); // '-$12.50'
formatMoney(10, 'CAD', {screenCurrencies: ['USD', 'CAD']}); // 'CAD 10.00'
formatNumber(0.042, {percent: true, delta: true, fractionDigits: 1}); // '+4.2%'
```

`locale` defaults to `en-IE`; in Angular use the `cmnMoney` and `cmnNumber` pipes from
`@lifekit-hq/ui`, which pass the app's `LOCALE_ID`. A missing or non-finite value formats as `''`.
Apps do not format currency themselves: `lifekit/no-local-currency-format` in `@lifekit-hq/config`
flags a local `Intl.NumberFormat`, `toLocaleString` or `currency` pipe.

## Failed calls as a sentence: `@lifekit-hq/core/errors`

`statusOf(error)` is the HTTP status of a failed call (`0` means the request never got a response), or
`null` for an error that carries none. `httpFailureText(error, {unreachable, fallback, readers?})`
picks the sentence to show: `unreachable` for status `0`, otherwise the first sentence a body reader
finds, otherwise `fallback`. The wording stays the app's; the helper only decides which one applies.

The built-in readers, tried in order, take `detail`, `errors` (an array or a field map, joined with a
space), `error`, and a plain-text body (markup such as a proxy's HTML page is skipped). Pass `readers`
to replace them with your own `(body) => string | null` functions.

```ts
httpFailureText(err, {
  unreachable: 'You appear to be offline.',
  fallback: 'Something went wrong. Try again.',
});
```

## `@lifekit-hq/core/preferences`

Where an option is stored, by tier. The tiers and the server contract are in
[`docs/APP-SHELL-STANDARD.md`](../../docs/APP-SHELL-STANDARD.md).

- `devicePreference<T>(key, default, options?)` is a signal backed by `LOCAL_STORAGE` for options that
  belong to this browser. Keys are `cmn-*` or `lk.<app>.*`. Storage that throws or holds a bad value
  falls back to the default; the signal keeps working in memory.
- `accountPreferencesStore<P>(endpoint?)` is a signal store over `GET` and `PATCH
/api/me/preferences`: it loads once, applies each `patch` at once, saves in order and rolls a
  failed change back, reporting through `PREFERENCE_SAVE_ERROR_HANDLER` (`provideToastPreferenceErrors()`
  in `@lifekit-hq/ui` turns that into a toast). In an Angular app change appearance through
  `AppearanceService` from `@lifekit-hq/ui`, which writes the theme cache and this store together
  (`provideAccountAppearance()` in `@lifekit-hq/ui` wires it with the default `AppPreferencesStore`
  exported here); `patchAppearance` is for code that has no theme cache.
- `AccountPreferences` and `AppearancePreference` (`{theme: 'system' | 'light' | 'dark', seed?}`, choices only, never derived CSS) are the shared types; an app extends
  `AccountPreferences` with its own fields.

```ts
export const AppPreferencesStore = accountPreferencesStore<AppPreferences>();

const prefs = inject(AppPreferencesStore);
await prefs.load();
await prefs.patchAppearance({theme: 'dark'}); // resolves false after a rollback, never rejects
```

## Error reporting: `provideErrorReporter`

One reporter for every Angular app: uncaught errors go to the shared tracker through Sentry's Angular
SDK (`@sentry/angular`, an optional peer dependency; install it in the app). The one line an app adds
to its `ApplicationConfig`:

```ts
import {provideErrorReporter} from '@lifekit-hq/core/monitoring';

providers: [provideErrorReporter(environment.errorReporter)]; // {dsn, release, environment}
```

`dsn`, `release` and `environment` come from the app's own config. With no `dsn` (missing or empty)
the provider registers nothing and sends nothing, so local and test builds need no branch.

What it sends and what it never does:

- Errors only: no tracing, no session replay, no user, no IP address from the browser, no input
  breadcrumbs.
- `scrubEvent` runs on every event before it leaves the browser. It drops query strings and
  fragments from every URL, drops request bodies, cookies and headers, and replaces anything shaped
  like an email address (also `%40`-encoded in a URL path), an amount, an account or card number, an
  IBAN or a token with `[redacted]`, in the message, stack frames, breadcrumbs, tags and extra data.
  `scrubText` and `scrubUrl` are exported for tests.
- The tracker still sees the connecting address of the request; set the tracker's own "do not store
  IP" option on the receiving project.

## One error story: `provideLifekitErrors`

`provideLifekitErrors` (in `@lifekit-hq/core/monitoring`) is the one provider an Angular app adds to
handle errors the same way as every other lifekit app. An app that does not add it changes nothing.

```ts
import {ToastService} from '@lifekit-hq/ui';
import {provideLifekitErrors} from '@lifekit-hq/core/monitoring';

providers: [provideLifekitErrors({toast: ToastService, reporter: environment.errorReporter})];
```

It installs:

- An `ErrorHandler` that reports every error through `provideErrorReporter` (no `dsn`, nothing is
  sent) and, for a non-HTTP error thrown before the first routed page has rendered, draws one crash
  screen: "Something went wrong", the error's name only (no message, stack or URL) and a Reload
  button. Once a page has rendered a stray error is reported but never blanks the app.
- An HTTP interceptor that shows one error toast per failed call, then rethrows so the caller still
  sees the failure. The text is the `errorCode`'s message from `ERROR_MESSAGES` when the app maps
  one, else the problem details' `detail` (read with `detailReader`), else its `title`, followed by
  `(trace <traceId>)` when the body carries one. Status 0 reads as offline and 401 is left to the
  app's sign-in flow. An error toast stays until dismissed (guardrails F1). A request whose caller
  shows its own failure, such as a form's field errors, sets `SKIP_ERROR_TOAST` in its `HttpContext`.

`toast` is a token and not an import because `@lifekit-hq/ui` depends on this package; the shared
`ToastService` satisfies it.

### What every API must answer

Every API answers an error as RFC 9457 problem details (`application/problem+json`): `type`,
`title`, `status`, `detail`, plus two extensions, `errorCode` (a stable snake_case code) and
`traceId` (the id of the request's trace, so a toast can be matched to a log line).

- ASP.NET Core: `AddProblemDetails()` with a `CustomizeProblemDetails` callback that adds `traceId`
  from `Activity.Current?.Id ?? HttpContext.TraceIdentifier`, and an `IExceptionHandler` that maps each
  exception to a status, a `detail` safe to show and its `errorCode`.
- FastAPI: an exception handler (for `HTTPException`, `RequestValidationError` and a catch-all
  `Exception`) that returns a `JSONResponse` with media type `application/problem+json` and the same
  fields.

`detail` is shown to people, so it never carries a stack trace, SQL or a secret.
