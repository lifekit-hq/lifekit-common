# Component Strategy Audit — lifekit-hq/lifekit-common

**Status:** Ratified 2026-08-28 by the merge of [#17](https://github.com/lifekit-hq/lifekit-common/pull/17)
**Tracks:** [#5](https://github.com/lifekit-hq/lifekit-common/issues/5)
**Blocks:** [#3](https://github.com/lifekit-hq/lifekit-common/issues/3) (look-and-feel pass)
**Audited:** 2026-08-26

---

## What is already settled (do not re-litigate)

The 2026-08-26 ruling (`system/proposals.md → 2026-08-26-lifekit-common-reuse-boundary`) closed
two questions that were in scope of this audit:

- **Substrate:** layered, not "web components long-term" (see §"Layered substrate rule" below).
  `@lifekit-hq/tokens` is the ecosystem theming contract.
- **Charting:** Chart.js behind the framework-free `charts-core` package. Pilot: `lk-line-chart`
  in `projects/elements` (issue #10). Angular chart wrappers (`area-chart`, `bar-chart`, etc.) are
  the strangler targets.

This document covers only the **remaining decisions** for the Angular components in
`projects/ui/src/lib/components/`.

## The library has stopped growing

Ruled 2026-12-21: keep the components the library has and add no new generic control. An app takes
a new control from Angular Material, themed by
[`material-bridge.css`](../projects/tokens/README.md). A piece only one app uses lives in that app.
A control that needs real rework is rebuilt over Angular Material or Angular Aria. This overrides
rules 2 and 3 below wherever they would add a component. `scripts/check-component-roster.mjs`
enforces it against [`component-roster.json`](component-roster.json): what the library declared when
growth stopped, plus an `added` entry, naming two apps, for a shared pattern or a rebuild.

## Layered substrate rule

Components are split by whether they carry framework behaviour. This replaces the earlier
"web components long-term" wording and the strict rule that every component converts to Lit.
The app shell (`cmn-app-layout`, top bar, tab bar, sheets) and every `cmn-*` component stay
Angular, because `@lifekit-hq/ui` has only Angular consumers and a web-component shell would
rebuild the router, focus and overlay handling Angular and the CDK already provide. `lk-*`
elements are only for framework-free leaves, such as the install, offline and update prompts. How
the shell behaves on a phone is in [PHONE-CONTRACT.md](PHONE-CONTRACT.md).

1. **Use-anywhere layer.** Tokens, CSS and `charts-core` stay framework-free, so any consumer,
   Angular or not, can use them directly.
2. **New simple leaves are born as Lit elements.** A new simple-leaf component (no framework
   behaviour: button, badge, card, chip, icon, prompts, charts) is created as a Lit element in
   `projects/elements`. Angular consumes it natively as a custom element, with no wrapper.
   Existing simple leaves convert only when they are touched, in strangler order.
3. **Behavioural and templated components stay Angular.** Components such as data-table,
   dialog, app-layout, command-palette, async-state and forms-bound controls stay in
   `projects/ui`, built on Angular Aria and the CDK. They get no Lit twin and no wrapper layer.
   Their inputs, events and slots are named to the `lk-*` element conventions so a later port
   is mechanical.
4. **CI enforcement.** A new component classed `simple-leaf` cannot land as an Angular
   component. `scripts/check-strategy-coverage.mjs` fails when a directory under
   `projects/ui/src/lib/components/` has `simple-leaf` in the **Complexity** column and is not on
   the frozen `LEGACY_SIMPLE_LEAVES` list in that script. How a component is classed:
   `simple-leaf` means presentational only (inputs and slots, token CSS, no forms integration,
   overlay, focus management, service or router use); `interactive` means it owns behaviour
   (events, state, `ControlValueAccessor`, CDK); `templated` means it composes projected
   templates or slots. Class the component honestly in the inventory table: a simple leaf is
   built in `projects/elements`, not added here. The legacy list only shrinks, and the check
   also fails if an entry outlives its directory or classification.
5. **Revisit trigger.** The behavioural half is reconsidered only when a second framework
   consumer is real and not deferred.

---

## Allowed decisions

Each component row carries exactly one of:

| Value             | Meaning                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `keep-own`        | Own implementation is the right call — deliberate native/CDK-backed choice, or Angular-specific orchestration concern; look-and-feel pass applies here |
| `wrap-base`       | Delegate more behaviour to an existing framework-agnostic base (e.g., thin the Angular wrapper once the host migrates to Lit)                          |
| `element-rewrite` | Convert to a Lit element in `projects/elements` per the strangler strategy; look-and-feel pass lands with the rewrite, not before                      |
| `delete`          | Remove — no active consumer found and functionality is covered elsewhere                                                                               |

---

## Usage evidence notes

The **Usage evidence** column counts the non-spec, non-story source files in each consumer's
`origin/main` that reference the component's selector or exported class, measured 2026-10-06:

- `fs` — `finance-sentry` (`bbf54d5f`)
- `dash` — `lifekit-dashboard` (`2f61e16`)
- `devclaw` is not a column: at measurement its console had not yet moved to this library (it is Angular on it now)
  and referenced none of the `cmn-*` components (0 files for every row).

Counts are files, not occurrences, so a component used five times in one template counts once.
`0` means no consumer references it today. `sidebar-nav`, `top-bar` and `bottom-tab-bar` are
rendered only through `app-layout`, so their own counts understate real use. Rows marked `new`
were added after the port and keep that note.

Counts are a point-in-time measurement; re-measure before relying on them for a `delete` decision.

---

## Component inventory table

> Machine-checked by `scripts/check-strategy-coverage.mjs` (run in CI).
> Decision must be one of: `keep-own` | `wrap-base` | `element-rewrite` | `delete`.

| Component           | Usage evidence                                                                  | Complexity  | Decision        | Rationale                                                                                                                                                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------- | ----------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| about-section       | new (added for the app-shell Settings standard); fs 0 · dash 0                  | templated   | keep-own        | Version row plus the What's new link from `whatsNewMenuItem()`, in a `settings-section`; service-bound app-shell concern                                                                                                                              |
| account-avatar      | new (added for the account standard); fs 0 · dash 0                             | interactive | keep-own        | Picture-or-initials disc that owns per-URL load-failure state (`error` event falls back to initials) and exports the `AccountIdentity` shape; composed by the menu header and `more-page`, so it moves with the app shell                             |
| account-section     | new (added for the app-shell Settings standard); fs 0 · dash 0                  | templated   | keep-own        | Read-only identity rows (name, email) from the layout `account`, with an optional caption; app-shell concern                                                                                                                                          |
| alert               | fs 39 · dash 0                                                                  | interactive | keep-own        | Variant/dismiss pattern; depends on `icon` component — rewrite alongside `icon` after the Lit icon pilot lands                                                                                                                                        |
| alert-item          | fs 2 · dash 0                                                                   | interactive | keep-own        | Relative-time formatting, read/dismiss events, swipe actions via the shared row swipe frame, inline dynamic colours; finance-sentry notification pattern; too complex to convert before simpler leaves are done                                       |
| allocation-bar      | new (added for finance-sentry Home's allocation row, #184); fs 0 · dash 0       | interactive | keep-own        | Proportional split bar plus a label · percent · amount legend; composes `cmn-async-state` (Angular, no Lit twin) for loading/empty/error, and `segmentClick` turns legend rows into buttons                                                           |
| app-mark            | new (added for the per-app mark hook, basket #87); fs 0 · dash 0                | templated   | keep-own        | Inline SVG of the app's lifekit mark in the accent tokens so it follows the seed, a user's colour and light/dark; app set once with `provideAppMark()`, which also keeps the SVG favicon on the chosen colour                                         |
| app-layout          | fs 1 · dash 1                                                                   | templated   | keep-own        | Angular app-shell orchestrator (SidebarNav + TopBar + BottomTabBar composition, router/event concerns); convert only once the app shell itself migrates to elements                                                                                   |
| appearance-settings | new (added for the app-shell Settings standard); fs 0 · dash 0                  | interactive | keep-own        | Theme mode and seed colour for the Appearance section; reads and writes `AppearanceService` (local cache plus account sync) and hosts `lk-theme-picker`; service-bound app-shell concern                                                              |
| area-chart          | fs 1 · dash 0                                                                   | simple-leaf | element-rewrite | charts-core Lit path established by `lk-line-chart` pilot (#10); canvas + Chart.js has no Angular deps — next in the chart rewrite queue                                                                                                              |
| async-state         | fs 0 · dash 0                                                                   | templated   | keep-own        | Signal-based state machine; its named slots (`skeleton`, `empty`, `error-action`) fall back to built-in markup when nothing is projected, the same contract as a Lit `<slot>` with fallback content                                                   |
| auth-page           | new (added for the sign-in frame, #306); fs 0 · dash 0                          | templated   | keep-own        | Signed-out page frame: `main` landmark, app mark, `h1` title, lead, a content slot and a `[footer]` slot for the legal links in one centred `cmn-card`; composes `app-mark` and `card`; the sign-in itself (passkey, redirect) stays in the app       |
| badge               | fs 0 · dash 0                                                                   | simple-leaf | element-rewrite | Pure CSS + slot wrapper, no framework logic; textbook custom-element target                                                                                                                                                                           |
| bar-chart           | fs 1 · dash 0                                                                   | simple-leaf | element-rewrite | Same charts-core Lit path as `area-chart`                                                                                                                                                                                                             |
| bottom-tab-bar      | new (added for app-layout phone mode); fs 0 · dash 0 (composed by `app-layout`) | interactive | keep-own        | Phone navigation for `app-layout` below md: primary tabs plus a More sheet (CDK focus trap, badge support); app-shell concern, moves with the shell                                                                                                   |
| button              | fs 45 · dash 2                                                                  | interactive | element-rewrite | No Angular CDK deps; variants + slots model maps cleanly to Lit; high-value early pilot — button is the most reused primitive                                                                                                                         |
| card                | fs 18 · dash 4                                                                  | simple-leaf | element-rewrite | Wrapper div + slot + token CSS; no logic beyond host-binding                                                                                                                                                                                          |
| chart-frame         | new (added for the chart wrapper, #264); fs 0 · dash 0                          | templated   | keep-own        | Frame every chart sits in: title, a Table chip swapping the plot for the data table (composes `chip` and `chart-a11y`), a caption under it; plot is projected, so library-agnostic                                                                    |
| chat                | fs 7 · dash 0                                                                   | interactive | wrap-base       | Shell wraps the Deep Chat web component (already framework-agnostic); Angular glue should thin to a Lit micro-wrapper once the host migrates                                                                                                          |
| checkbox            | new (added for login/register forms); fs 0 · dash 0                             | interactive | element-rewrite | Button + `role=checkbox` + `aria-checked` (incl. mixed) + projected label; same shape as `chip`/`toggle`, Angular forms integration (CVA)                                                                                                             |
| chip                | fs 13 · dash 0                                                                  | simple-leaf | element-rewrite | Button + `aria-pressed` + CSS; simpler than `button`, same Lit path                                                                                                                                                                                   |
| command-palette     | fs 1 · dash 1                                                                   | interactive | keep-own        | Grouped keyboard navigation + real-time search; CDK Dialog integration; bespoke interaction model for lifekit navigation                                                                                                                              |
| copy-button         | new (added for CmnClipboardService, #301); fs 0 · dash 0                        | interactive | keep-own        | Icon button that copies through `CmnClipboardService` and shows "Copied" or "Copy failed" on itself for two seconds (a timer plus idle/copied/failed state); composes `button`, so it stays Angular                                                   |
| danger-zone         | new (added for the app-shell Settings standard); fs 0 · dash 0                  | interactive | keep-own        | Destructive Settings section; its button opens the shared confirm dialog and `confirmed` fires only after confirmation; depends on `button` and the dialog service                                                                                    |
| data-table          | fs 3 · dash 0                                                                   | templated   | keep-own        | CDK table is the correct foundation; column projection via `contentChildren` is Angular-idiomatic; see §"Expensive components" below                                                                                                                  |
| dialog              | fs 24 · dash 2                                                                  | templated   | keep-own        | Extends `CdkDialogContainer`; focus-trap, `aria-modal`, keyboard dismiss come from CDK; see §"Expensive components"                                                                                                                                   |
| date-range          | new (added for ledger filter bar); fs 0 · dash 0                                | interactive | keep-own        | `ControlValueAccessor` over two native `type=date` inputs emitting `{from, to}`; Angular forms integration, same native-control rationale as `input`/`select`                                                                                         |
| description-list    | new (added for key-value data, #198); fs 0 · dash 0                             | templated   | keep-own        | Label and value pairs as `<dl>`/`<dt>`/`<dd>`; items capture their projected value as a template the list draws into each `<dd>`, so no wrapper element breaks `<dl>` content rules                                                                   |
| disclosure-row      | fs 2 · dash 0                                                                   | templated   | keep-own        | Named `ng-content` slots (status/actions) with a toggle button (`aria-expanded`); institution+amount is a finance-domain pattern; reasonable Lit target later once slot API is stable                                                                 |
| donut-chart         | fs 3 · dash 0                                                                   | simple-leaf | element-rewrite | charts-core Lit path; chrome/legend variants map to attributes and slots                                                                                                                                                                              |
| drawer              | fs 0 · dash 0                                                                   | templated   | keep-own        | Extends `CdkDialogContainer`, opened as a CDK Dialog: `role=dialog`, `aria-modal`, focus trap and return, page hidden from AT; entering/open/closing state machine; see §"Expensive components"                                                       |
| empty-state         | fs 20 · dash 3                                                                  | simple-leaf | element-rewrite | Icon + required title and body + a `first-use`/`no-results`/`error` kind + optional primary and secondary actions (built-in buttons or `[cta]`/`[secondary]` slots); no state of its own                                                              |
| error-summary       | new (added for guardrail V2, #188); fs 0 · dash 0                               | interactive | keep-own        | Lists the errors its `cmn-form-field`s show, each linking to its field, and moves focus to the summary on a submit with errors; reads fields through a root registry keyed by the form directive, so Angular-only; no Lit twin                        |
| filter-bar          | new (added for the phone list standard); fs 0 · dash 0                          | interactive | keep-own        | Search row plus a Filters button that opens a consumer `cmnFilterBarSheet` template through `CmnDrawerService` (bottom sheet on a phone, side drawer from `md`); removable applied-filter chips; drawer/overlay behaviour                             |
| form-field          | fs 26 · dash 0                                                                  | templated   | keep-own        | `ControlValueAccessor` integration with `ReactiveFormsModule`; `contentChild` of `input` or `textarea`; no Lit forms pattern decided                                                                                                                  |
| icon                | fs 13 · dash 0                                                                  | simple-leaf | element-rewrite | Lucide + custom SVG registry; high-value early pilot — icon is a foundational leaf depended on by many other components                                                                                                                               |
| input               | fs 30 · dash 0                                                                  | interactive | keep-own        | `ControlValueAccessor`; signal-based value/disabled; integrates with `form-field` and `ReactiveFormsModule`                                                                                                                                           |
| institution-avatar  | fs 6 · dash 0                                                                   | simple-leaf | element-rewrite | Image-with-fallback-to-initials; token-based sizing; no framework deps                                                                                                                                                                                |
| line-chart          | fs 0 · dash 0                                                                   | simple-leaf | element-rewrite | Lit replacement `lk-line-chart` already exists in `projects/elements` (#10); this Angular wrapper is the primary strangler target                                                                                                                     |
| list-item-row       | fs 8 · dash 0                                                                   | templated   | keep-own        | Five named `ng-content` slots (avatar/body/meta/amount/actions); swipe actions via the shared row swipe frame; finance-specific layout; slot combinatorics map awkwardly to Lit today                                                                 |
| list-section        | new (added for the phone list standard); fs 0 · dash 0                          | templated   | keep-own        | Named `ng-content` aside slot beside a heading, rows projected into an optional `cmn-card`; heading is sticky under the shell top bar on a phone                                                                                                      |
| menu                | fs 8 · dash 0                                                                   | interactive | keep-own        | `CdkConnectedOverlay` for smart positioning + viewport clamping; APG menu button keys (arrows, Home/End, typeahead via `FocusKeyManager`, focus returns to trigger); overlay lifecycle                                                                |
| month-stepper       | new (added for Budgets and Flow breakdown); fs 4 · dash 0                       | interactive | keep-own        | `model()` two-way `Date` binding with min/max clamping and arrow-key stepping; depends on `icon`                                                                                                                                                      |
| more-page           | new (added for the account standard); fs 0 · dash 0                             | interactive | keep-own        | Phone More tab: overflow nav, account card, Settings/extras/Sign out rows; `RouterLink` navigation and an `itemSelect` output reported to the app; composes `card`, `list-item-row` and `account-avatar`; app-shell concern                           |
| page                | new (the page template layer, design-root-cause first slice); fs 0 · dash 0     | templated   | keep-own        | The page template (`kind`: list, detail, form, settings, overview, chat, split): owns gutter, reading width, large title and section rhythm, and takes the title over from `app-layout` through DI (`PageFrameService`); moves with the shell         |
| page-header         | fs 15 · dash 5                                                                  | interactive | keep-own        | Depends on `ButtonComponent` internally; action button with loading/disabled state                                                                                                                                                                    |
| page-scroll         | new (added for the fill-scroll contract); fs 0 · dash 0                         | interactive | keep-own        | Focusable scroll region (`tabindex=0`, optional `role=region` + label) that takes the height a `fill` page has left; the one scroller on a list page                                                                                                  |
| price-block         | new (added for the price block mechanics, #265); fs 0 · dash 0                  | interactive | keep-own        | Price, a change pill coloured by the period's sign, dotted baseline, underlined period tabs and a crosshair with one combined pill, on `chart-frame`; composes `tag` and `icon` and the `charts-core` price builders, so it stays Angular             |
| prose               | new (added for body copy in a page, #327); fs 0 · dash 0                        | templated   | keep-own        | Projects a page's body copy (an intro, a disclaimer, `<p>` paragraphs) at the preset's `max-w-prose` measure with a paragraph gap, so a long paragraph stays under the `line-length` aim in any page kind; a block of `cmn-page`, so it stays Angular |
| push-row            | new (added for the notification opt-in, #308); fs 0 · dash 0                    | interactive | keep-own        | Switch plus inline alert driven by `PushSubscriptionService` and the app's `PUSH_BACKEND` (async subscribe/register with failure rollback); composes `toggle` and `alert`, so it stays Angular                                                        |
| search-input        | new (added for ledger filter bar); fs 0 · dash 0                                | interactive | keep-own        | `ControlValueAccessor` over native `type=search` with leading icon and clear button; Angular forms integration, depends on `icon`                                                                                                                     |
| secret-reveal       | new (added for the shown-once secret, #307); fs 0 · dash 0                      | interactive | keep-own        | Warning, mono secret block with `copy-button`, optional Share through `navigator.share`, and Done; the secret is an input and never stored, so Done is the host's cue to drop it; composes `alert`, `button` and `copy-button`, so it stays Angular   |
| segmented           | new (added for the Appearance settings mode choice); fs 0 · dash 0              | interactive | keep-own        | `role=radiogroup` over native buttons with roving tabindex and arrow/Home/End stepping; `model()` two-way value; keyboard and focus behaviour                                                                                                         |
| select              | fs 4 · dash 0                                                                   | interactive | keep-own        | Native `<select>` for plain single mode (§"finance-sentry#319 history"); `showSearch`/`multiple` use an APG combobox + CDK overlay listbox, `cmn-chip` chips for `multiple`; absorbed `multi-select`                                                  |
| selectable-card     | fs 8 · dash 1                                                                   | interactive | element-rewrite | Button + named slots (leading/body/trailing) + `aria-pressed`; maps cleanly to Lit                                                                                                                                                                    |
| session-section     | new (added for the app-shell Settings standard); fs 0 · dash 0                  | templated   | keep-own        | Sign out row with a `(signOut)` output, last in the Settings order; app-shell concern                                                                                                                                                                 |
| setting-row         | new (added for the app-shell Settings standard); fs 0 · dash 0                  | templated   | keep-own        | Label and description beside a projected control; labelled group for assistive technology; slot-based, app-shell concern                                                                                                                              |
| settings-page       | new (added for the app-shell Settings standard); fs 0 · dash 0                  | templated   | keep-own        | Default Settings frame: Account, the app's own sections, About, a footer slot, then Session, each block hideable with a stated reason; composes `account-section`, `about-section` and `session-section`; app-shell concern                           |
| settings-section    | new (added for the app-shell Settings standard); fs 0 · dash 0                  | templated   | keep-own        | Titled Settings block with a heading column from md up and an optional per-section Save; slot-based, app-shell concern                                                                                                                                |
| sidebar-nav         | fs 0 · dash 0 (composed by `app-layout`)                                        | interactive | keep-own        | Collapsible nav with collapsed signal, badge support, responsive width transition; app-shell concern                                                                                                                                                  |
| skeleton            | fs 17 · dash 0                                                                  | simple-leaf | element-rewrite | Bar plus shape presets (row, stat, chart, section) drawn with a token-coloured sheen; no state                                                                                                                                                        |
| stat-card           | fs 4 · dash 1                                                                   | interactive | keep-own        | Depends on `SkeletonComponent`; delta formatting with trending icons; child-component dependency                                                                                                                                                      |
| status-indicator    | fs 0 · dash 0                                                                   | simple-leaf | element-rewrite | Status badge + dot + optional timestamp; pure token CSS                                                                                                                                                                                               |
| status-page         | new (added for the sign-in frame, #306); fs 0 · dash 0                          | templated   | keep-own        | Preset (signed-out, no-access, unreachable, not-found) title, lead, a primary and a secondary action on `auth-page`; the page decides what each action does through `action` and `secondaryAction`; composes `auth-page` and `button`                 |
| tab-group           | fs 0 · dash 0                                                                   | interactive | keep-own        | `model()` two-way binding for `activeTab`; APG tabs (roving tabindex, arrows/Home/End select, `aria-controls`, `role=tabpanel`); routed mode (`routerLink` tabs in a `nav`, `aria-current`) uses `RouterLink`/`RouterLinkActive`, so it stays Angular |
| tag                 | fs 15 · dash 1                                                                  | simple-leaf | element-rewrite | Five-variant badge; trivially simple                                                                                                                                                                                                                  |
| textarea            | new (added for the problem-report sheet); fs 0 · dash 0                         | interactive | keep-own        | `ControlValueAccessor` over a native `<textarea>` with `rows` and a `maxlength` counter; same API and native-control rationale as `input`, projects into `form-field`                                                                                 |
| tile-grid           | new (added for detail-view disclosure, #262); fs 0 · dash 0                     | templated   | keep-own        | One shared panel drawn under the pressed tile's row; panels are `ng-template`s read by `contentChildren`, the row break follows `BreakpointObserver`, the open tile rides the router fragment; Angular-only, no Lit twin                              |
| toast               | fs 5 · dash 0                                                                   | interactive | keep-own        | Dismiss event + aria role + `toast.service.ts` service layer; keep Angular until service strategy is decided                                                                                                                                          |
| toggle              | fs 2 · dash 1                                                                   | interactive | element-rewrite | Switch button + thumb animation + `aria-checked`; `role="switch"` + boolean attribute = clean Lit mapping                                                                                                                                             |
| token-list-row      | new (added for the revoke list, #307); fs 0 · dash 0                            | templated   | keep-own        | Label, secret prefix, issued and last-used times through `cmnRelativeTime`, and Revoke (a "Revoked" tag once revoked); composes `button` and `tag` and the Angular relative-time pipe, so it stays Angular                                            |
| top-bar             | fs 0 · dash 0 (composed by `app-layout`)                                        | interactive | keep-own        | Uses `MenuComponent`; event orchestration (back/page actions/search/theme/avatar); app-shell concern                                                                                                                                                  |
| verdict-header      | new (added for the verdict-first detail header, #263); fs 0 · dash 0            | templated   | keep-own        | Status word, up to two `cmn-tag` pills, a caveat and a price with a day-change pill; stacked-to-opposite layout and signed percent-plus-amount formatting; composes `cmn-tag` and `cmn-icon`, so it stays Angular                                     |
| whats-new           | new (added for What's new as a library feature, #268); fs 0 · dash 0            | interactive | keep-own        | Release list over `cmn-async-state` plus `CmnWhatsNewService` (seen marker, notes fetch, the sheet through `CmnDrawerService`); drawer, shell and `MenuItem.dot` are Angular, so it stays Angular                                                     |

**Summary:** 56 keep-own · 17 element-rewrite · 1 wrap-base · 0 delete

---

## Own-vs-base verdict — expensive components

These five components were the primary focus of the "should we use ng-zorro?" question. Each
verdict is grounded in a code-read of the current implementation.

### select

**What it does today:** a `ControlValueAccessor`. The plain single mode wraps a native HTML
`<select>` element; `showSearch` and `mode="multiple"` render a bespoke WAI-ARIA APG combobox with
a listbox popup in a CDK overlay, and `multiple` shows each pick as a removable `cmn-chip`. Supports
`size` variants (`sm`/`md`/`lg`), `allowClear`, `hasError`, and `placeholder`. Exposes computed
CSS classes via `SIZE_CLASSES` and `ICON_SIZE` maps. No external stylesheet or third-party widget.

**The finance-sentry#319 rationale — fetched verbatim from the PR body via unauthenticated
GitHub REST API (`GET https://api.github.com/repos/lifekit-hq/finance-sentry/pulls/319`,
2026-08-26; repo is public).
[finance-sentry#319](https://github.com/lifekit-hq/finance-sentry/pull/319) — title:
"fix(ui): UI hardening sweep — native cmn-select (drop ng-zorro), chart labels, dev-cache":**

> **`cmn-select` rebuilt on a native `<select>`; ng-zorro removed entirely.** `cmn-select` was
> built on ng-zorro's `<nz-select>`, but ng-zorro's CSS and icon registration were never wired up
> — so the control rendered broken _and_ threw an unregistered-icon runtime error. ng-zorro had
> exactly one consumer, so rather than pull in the whole antd theme, `cmn-select` now uses a
> native `<select>` + design tokens + a Lucide chevron (same public API). Removes
> `ng-zorro-antd` from both package.json files and the lockfile.
> Fixes #312 (budgets category selector broken), #314 (icon runtime error), #315 (two icon
> systems / drop ng-zorro).

**Verdict: keep-own.** The native `<select>` gives us a11y and keyboard type-ahead at zero cost
and zero dependency surface, so the plain single mode keeps it. The custom combobox covers only
what a native control cannot: option search and multi-select chips, built on the CDK overlay and
`cmn-chip` with no new dependency. Further affordances (async option loading, option grouping with
avatars) are not current requirements; when they land, the correct replacement is a Lit combobox
element (element-rewrite), not ng-zorro.

---

### data-table

**What it does today:** Wraps `CdkTableModule` for row/header rendering. Column definitions
are projected via `contentChildren(CmnColumnComponent)`, which carry `CmnCellDirective` and
`CmnHeaderCellDirective` templates. Adds token-based styling, skeleton loading state, pagination
controls (previous/next, page numbers and a page-size choice opt-in), opt-in column sorting
(client or server), cell truncation with a tooltip, an optional summary row, empty-cell and
empty-row handling, a sticky header, and row-click events (rows are
keyboard-activatable and highlighted only when `rowsActionable` is set). Generic over the row type `T`.
Below `md` (768px), columns that declare a `listSlot` render as stacked list rows (leading,
primary, secondary, trailing, trailing-secondary) instead of table rows; `mode` pins either layout.

**Verdict: keep-own.** `CdkTableModule` is already a "base library" — it provides the virtual
DOM diffing for table rows without prescribing styles. The custom layer adds our token-based
styling and the column-projection API. A third-party table (ng-zorro `nz-table`, Angular Material
`mat-table`) would be larger, opinionated about its own theming, and harder to override. The
current CDK-backed approach is correct. It stays Angular under the layered rule; a port is revisited only once a second framework consumer is real,
and would need a slot/content-query model for column definitions that does not exist in the Lit ecosystem yet.

---

### dialog

**What it does today:** `CmnDialogContainerComponent` extends `CdkDialogContainer` and adds
token-based chrome: size variants (`sm`/`md`/`lg`/`full`) via `SIZE_CLASSES`, optional title
bar with close button, `aria-modal` and `role="dialog"`, and `disableClose` guard. A companion
`CmnConfirmDialogComponent` and `CmnDialogActionsComponent` handle the common confirm pattern.
The bare variant (`dialog-bare-container.component.ts`) omits the chrome for custom layouts.
Below `md` the container re-presents itself per the `phone` open option: `'sheet'` (default, grabber,
swipe and backdrop dismiss, keyboard-safe), `'full-screen'` (default for `size: 'full'`) or
`'action-sheet'` (`confirm()`, with `cancelLabel`). It shares the drawer's pull-down controller
(`CmnSheetDrag`); see "Dialogs on a phone" in `PHONE-CONTRACT.md`.

**Verdict: keep-own.** CDK Dialog provides focus trapping, WAI-ARIA compliance, keyboard
dismiss, and scroll blocking for free. ng-zorro's `nz-modal` would duplicate this at larger
bundle cost and its own theming layer. The CDK extension model is the correct foundation.

---

### drawer

**What it does today:** `CmnDrawerService` opens the drawer as a CDK Dialog whose container,
`CmnDrawerContainerComponent`, extends `CdkDialogContainer`, so a drawer is a modal dialog: it
carries `role="dialog"` and `aria-modal="true"`, is named by its title, takes focus when it opens,
keeps Tab inside it, gives focus back to the opener when it closes, and hides the page behind it
from assistive technology. CDK keeps one record of open dialogs for drawers and `cmn-dialog`
alike, so a confirm opened over a drawer leaves the page hidden when it closes. The container
manages an `entering → open → closing` state machine via `requestAnimationFrame` and reacts to
`drawerRef.beforeClose$` to trigger the CSS closing state; the ref disposes the overlay after the
exit, which closes the CDK dialog with it. Title is a `signal()` set by the opening call. Below
`md` it opens as a bottom sheet (drag handle with drag-to-dismiss, 90dvh max height, safe-area
padding) and re-lays out if the viewport crosses `md` while open; `mode` pins the side panel or
the sheet.

**Verdict: keep-own.** CDK Dialog handles the overlay, focus and modal semantics; the container
adds the animation state machine and token-based chrome. ng-zorro's `nz-drawer` would again bring
its own stylesheet and theming layer. The CDK-backed pattern is correct and the same one `dialog`
is built on.

---

### command-palette

**What it does today:** Opened as a CDK Dialog (reusing `dialog`'s infrastructure). Implements
grouped keyboard navigation (↑/↓/Enter/Escape), real-time search filtering, and group-header
rendering. Items are injected via `CMN_DIALOG_DATA`. Animations are inline keyframes.
No third-party autocomplete or list-box library.

**Verdict: keep-own.** The command palette's interaction model (grouped search over navigation
items, K-shortcut to open) is bespoke to lifekit's product shell and does not map to any
commodity widget. Adding ng-zorro or Angular Material just for a search input + virtual list
would be wasteful. The custom implementation is appropriately minimal for the requirement.

---

## finance-sentry#319 history

[finance-sentry#319](https://github.com/lifekit-hq/finance-sentry/pull/319) — "fix(ui): UI
hardening sweep — native cmn-select (drop ng-zorro), chart labels, dev-cache" — deliberately
dropped ng-zorro's `nz-select` and replaced it with a native `<select>`. Verbatim from the
PR body, fetched via unauthenticated GitHub REST API
(`GET https://api.github.com/repos/lifekit-hq/finance-sentry/pulls/319`, 2026-08-26; repo is
public; no comments — body is the complete decision record):

> **`cmn-select` rebuilt on a native `<select>`; ng-zorro removed entirely.** `cmn-select` was
> built on ng-zorro's `<nz-select>`, but ng-zorro's CSS and icon registration were never wired up
> — so the control rendered broken _and_ threw an unregistered-icon runtime error. ng-zorro had
> exactly one consumer, so rather than pull in the whole antd theme, `cmn-select` now uses a
> native `<select>` + design tokens + a Lucide chevron (same public API). Removes
> `ng-zorro-antd` from both package.json files and the lockfile.
> Fixes #312 (budgets category selector broken), #314 (icon runtime error), #315 (two icon
> systems / drop ng-zorro).

The critical point for this audit: ng-zorro was not rejected on philosophical grounds — it was
broken in production (CSS and icon registration were never wired up) and had exactly one consumer,
making a full antd integration unjustifiable. The native `<select>` was the minimal correct fix.
This audit confirms that verdict stands (see §select verdict above).

---

## UX continuity policy

The full UI/UX policy, of which this section is the loading and refresh chapter, is
[design/guardrails.md](design/guardrails.md): the eight principles, the plain rules with their
reasons, and every rule with the check that enforces it.

Every lifekit product applies one policy for how a screen behaves while data loads, refreshes or
is absent. The policy lives here; the primitives (`cmn-skeleton`, `cmn-async-state`,
`cmn-empty-state`, `cmn-page`) enforce some rules today and the rest are targets they
grow into (see the status table below).

1. **Skeletons, not spinners or "Loading…" text.** A first load shows a skeleton shaped like the
   final content, so the page does not reflow when data arrives.
2. **Loading is not empty.** An empty state is shown only after a load has succeeded with no
   results. Never flash "nothing here" before the data lands.
3. **Keep cached data while refreshing.** A refetch, poll or revalidation keeps the previous
   data on screen and signals progress unobtrusively. Replace content with a skeleton only when
   there is nothing to show yet.
4. **No micro-flashes.** Delay a loading indicator briefly so a fast response never flickers
   in, and once shown keep it for a minimum time so it does not blink away.
5. **No layout shift.** Reserve space for async content (skeleton dimensions, fixed row heights,
   stable page width) so nothing jumps as it resolves.
6. **Errors keep context.** A failed refresh keeps the last good data and offers a retry; a
   failed first load shows an error state in place of the skeleton.
7. **One page frame.** Pages sit in a page template, `cmn-page` (the 1200px frame inset by
   `--cmn-page-gutter`, the kind's reading width, the title and the page rhythm), so width,
   padding and rhythm match across products. `cmn-page-container` is gone since 5.0.

| Rule                                 | Status   | Where                                                                             |
| ------------------------------------ | -------- | --------------------------------------------------------------------------------- |
| 1. Skeletons, not spinners           | Enforced | `cmn-async-state` renders `cmn-skeleton` or its `[skeleton]` slot                 |
| 2. Loading is not empty              | Enforced | `cmn-async-state` never shows empty while `idle` or `loading`                     |
| 3. Keep cached data while refreshing | Enforced | `keepContent` keeps and dims it on a refresh; on by default                       |
| 4. No micro-flashes                  | Enforced | `showDelay` 200ms and `minDisplay` 400ms by default                               |
| 5. No layout shift                   | Partial  | `cmn-page` width; `cmn-skeleton` `shape` presets copy the real component box      |
| 6. Errors keep context               | Partial  | `errorPlacement="above"` keeps content; `retryable` / `[error-action]` hold Retry |
| 7. One page frame                    | Enforced | `cmn-page`; the screen check (`@lifekit-hq/tokens/screen`) on each app's routes   |

Apps use `cmn-async-state` and `cmn-skeleton` rather than local loading markup; rules marked
Target or Partial are not yet guaranteed by the primitives and must be handled in the app until they are.

The phone chapter of this policy (what the shell guarantees and what a page declares on a phone)
is [PHONE-CONTRACT.md](PHONE-CONTRACT.md). Where the two overlap, the rules above win.

The colour system's use is in [design/patterns.md](design/patterns.md). The reference registry, the
named gaps and the per-pattern compare-against links belong to each app's own pattern page; Finance
Sentry's is [patterns.md](https://github.com/lifekit-hq/finance-sentry/blob/main/docs/design/patterns.md).

---

## Sequencing note — what unblocks issue #3

Issue #3 is the look-and-feel pass (typography, spacing, colour, motion tokens applied
systematically). That pass executes only on **ratified rows marked `keep-own`** — `element-rewrite`
components receive their look-and-feel when they are converted to Lit, not before.

Execute #3 in this order to maximise visible impact per unit of work:

### Tier 1 — atomic primitives (unblock everything else)

`button` · `icon` · `badge` · `tag` · `chip` · `skeleton` · `status-indicator` · `toggle`

These appear on virtually every screen. Finishing them first means every subsequent tier gets
the correct atoms. Note: `button` and `icon` are `element-rewrite` — their look-and-feel work
IS the rewrite; include them here as coordination points.

### Tier 2 — form layer

`input` · `textarea` · `select` · `checkbox` · `form-field`

Every data-entry flow depends on these. Polish them before touching any page that has a form.

### Tier 3 — content containers and feedback

`card` · `empty-state` · `toast` · `alert` · `alert-item` · `async-state`

### Tier 4 — navigation shell

`sidebar-nav` · `top-bar` · `bottom-tab-bar` · `app-layout` · `tab-group` · `page` · `page-header`

### Tier 5 — data and overlays

`dialog` · `drawer` · `menu` · `data-table` · `command-palette`

### Tier 6 — domain-specific

`disclosure-row` · `list-item-row` · `stat-card` ·
`selectable-card` · `institution-avatar` · `month-stepper` · `chat` · `tile-grid`

Within each tier, order is the author's call. `selectable-card` has an
`element-rewrite` decision but carries `interactive` complexity — it is included in Tier 6 as a
coordination reminder, not as a look-and-feel target.
