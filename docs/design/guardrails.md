# UI/UX guardrails

lifekit's UI/UX policy in one page: eight principles, each gathering numbered rules, and each rule
names the check that holds it. This file is the stable path the gold standard links.

The one outside bar is [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). The review rubric for any new
screen or flow is [Nielsen's ten usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/) (X4).

Where another page goes into more detail, it applies this one: [STRATEGY.md](../STRATEGY.md) (the UX
continuity policy), [PHONE-CONTRACT.md](../PHONE-CONTRACT.md) (the phone chapter),
[patterns.md](patterns.md) (how components and colour are used), [DESIGN.md](../../DESIGN.md) (the
look and its tokens), [BROWSER-CHROME.md](../BROWSER-CHROME.md) (the drift rules) and
[guardrail-checks.md](guardrail-checks.md) (how each check reads the rules).

These rules are lifekit-wide; what a domain's figures mean belongs to the app's pattern page.

To change a rule, change this page in the same PR as the code and its check. A rule is never dropped
quietly: a rule with no check yet stays here, marked **planned**. A plain rule has no number and no
check of its own; where it has one, the check is named, and its reason is on the line.

Enforcement labels: **exists** (a CI gate held it before this policy), **enforced** (its check landed
since), **planned** (the check is still to build) and **review-only** (PR review holds it). Named checks:
`phone` (`npm run test:phone`), `axe` (the WCAG story gate), `drift` ([BROWSER-CHROME.md](../BROWSER-CHROME.md#design-drift-check)),
`scan` (`npm run design:scan`), `story-state` (`npm run check:story-states`), `consumer-lint` and `stylelint`
(detailed in [guardrail-checks.md](guardrail-checks.md)).

## 1. One kit, no local copies

Every screen is built from the shared kit: the `cmn-*` and `lk-*` components, the tokens in
`@lifekit-hq/tokens`, and one money and number formatter. An app does not rebuild a control, a colour,
a spacing value or a currency format the library already has, so a gap is fixed once, in the library.
Each app's seed sets its accent roles, which meet AA by construction.

- Body text is 14px on a 21px line, not the compact 14/18: the design judge holds multi-line text to
  that. Check: review-only.

| #   | Rule                                                                                                                      | Enforcement                                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| X1  | Zero local copies: no raw `<button>`, `<input>`, `<select>`, `<textarea>` or `<table>` where a `cmn-*` exists             | **enforced**: consumer-lint `lifekit/no-raw-controls`, an error since 6.0; a disable comment gives its reason |
| X2  | Every component has a story for each state its category needs                                                             | **enforced**: story-state                                                                                     |
| C3  | No colour literals outside tokens                                                                                         | **exists**: drift (`color`)                                                                                   |
| Y1  | One family and the five type roles only                                                                                   | **exists**: drift (`font-family`, `text-size`), scan                                                          |
| Y2  | Spacing comes from the 4/8 scale                                                                                          | **enforced**: drift `spacing`                                                                                 |
| N3  | Settings sections follow the APP-SHELL-STANDARD.md §4 order and save model                                                | **review-only**: which sections apply differs per app                                                         |
| Z1  | No `!important`; Reduce Motion's override of animation and transition (M2) is the one disabled exception, with its reason | **enforced**: stylelint `declaration-no-important`; a disable comment gives its reason                        |
| Z2  | No `::ng-deep`: a component is styled through its inputs and tokens, never by reaching into its view                      | **enforced**: stylelint `selector-pseudo-element-disallowed-list`                                             |
| Z3  | No `100vh`: use `100dvh` or `100svh`, so a phone's address bar cannot clip content (P3)                                   | **enforced**: stylelint `declaration-property-value-disallowed-list`                                          |

## 2. One thing first

Each screen leads with one primary number or action, and detail sits behind progressive disclosure.
A toast names one action of two words or fewer, and Undo replaces a confirmation when the action can
be reversed. Nielsen's heuristics review every new flow.

- One banner or modal at a time. Check: review-only.

| #   | Rule                                                                                      | Enforcement                                                                                                   |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| X3  | One primary number per screen; detail behind disclosure                                   | **review-only**: which number is primary is a product decision                                                |
| X4  | The NN/g heuristics pass on every new flow                                                | **review-only**: they judge whole flows                                                                       |
| F4  | One action, two words or fewer; Undo rather than a confirm where the action is reversible | **enforced**: the API shape (one optional `action`), the `WithAction` stories. The wording is **review-only** |

## 3. Always show state

Every region shows what it is doing: a skeleton shaped like the content on a first load, cached data
kept during a refresh, and an empty state only after a successful load. Offline beats error, and error
beats empty; a persistent condition uses an inline banner, never a toast.

- Continuity timings (S3, S4): no indicator before 200ms, held for 400ms once shown, and cached data
  stays on screen while refreshing. Why: a fast refresh never flickers, and a screen of figures never blanks.
- Toasts sit bottom-centre, above the tab bar and the bottom inset, at every width. Why: the thumb
  zone, and one position that never moves between layouts. Check: phone (F5, on a phone).
- A skeleton appears on a first load only, never on buttons, inputs, toasts, menus or modals. Check: review-only.

| #   | Rule                                                                                                                                                                                      | Enforcement                                                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | A first load shows a skeleton shaped like the content; no spinners for regions                                                                                                            | **exists**: phone (skeleton geometry within 8px), async-state spec                                                                                |
| S2  | Loading is never shown as empty; empty only after a successful load                                                                                                                       | **exists**: async-state spec                                                                                                                      |
| S3  | A refresh keeps cached data on screen (`keepContent` on by default)                                                                                                                       | **enforced**: the default, and the async-state spec "calm-loading defaults"                                                                       |
| S4  | No indicator before 200ms; once shown, held for 400ms                                                                                                                                     | **enforced**: `showDelay` 200 and `minDisplay` 400 by default, fake-timer async-state spec                                                        |
| S5  | Offline, then error, then empty; a failed refresh keeps the last data and offers a retry                                                                                                  | **exists**: phone (state pattern at 320 and 390), async-state spec                                                                                |
| S6  | Empty states carry a title and a body; first-use, no-results and error variants                                                                                                           | **enforced**: required `subMessage`, the `kind` input and its spec; story-state (`FirstUse`, `NoResults`, `Error`)                                |
| S7  | Disable only for an unmet prerequisite and say why; hide for no permission; read-only is distinct                                                                                         | **enforced**: story-state (`Disabled` and `ReadOnly` on every field). Why a control is disabled is **review-only**: the prerequisite is app logic |
| F1  | Error toasts and toasts with an action never auto-dismiss                                                                                                                                 | **enforced**: `toast.service.spec.ts` "keeps an error toast up" and "action"                                                                      |
| F8  | A failed API call shows one toast from the problem details body (`detail`, `errorCode`, `traceId`); every API answers errors as RFC 9457 problem details with `errorCode` as an extension | **enforced**: `lifekit-errors.spec.ts` "shows one toast with the detail and trace id"                                                             |
| F2  | Timed toasts pause while hovered or focused (WCAG 2.2.1)                                                                                                                                  | **enforced**: `toast.service.spec.ts` "pause"                                                                                                     |
| F3  | Toasts stack with the newest nearest the thumb; at most three visible                                                                                                                     | **enforced**: `toast.service.spec.ts` "stacking", the `Stacked` story                                                                             |
| F5  | A toast sits above the bottom inset and the tab bar on a phone                                                                                                                            | **enforced**: phone "toasts" check on `PhoneOverlayToast`                                                                                         |
| F6  | Persistent conditions (offline, sync failed) use an inline alert or banner, never a toast                                                                                                 | **review-only**: whether a condition persists is app knowledge                                                                                    |
| T3  | Table loading uses skeleton rows; empty and error sit inside the table frame                                                                                                              | **enforced**: the `Loading`, `Empty` and `Error` stories (story-state); `Error` composes `cmn-async-state` around the table                       |

A failed API call shows one error toast, built from the response (F8). Every API therefore answers an
error as RFC 9457 problem details (`application/problem+json`) with `type`, `title`, `status`,
`detail` and two extensions, `errorCode` and `traceId`. ASP.NET Core: `AddProblemDetails()` plus an
`IExceptionHandler` that maps exceptions to a status, a `detail` safe to show and an `errorCode`.
FastAPI: an exception handler returning the same body. The front end half is `provideLifekitErrors`
in `@lifekit-hq/core/monitoring`.

## 4. Forgiving forms

Validation waits for submit, keeps what someone typed, and moves focus to an error summary. Each error
says what went wrong and how to fix it, with no "please", "sorry", "valid" or "invalid".

- Sheet forms of three fields or fewer move focus to the first invalid field instead of drawing a
  summary (V2). Why: on a phone the summary repeats the same viewport and pushes the fields under the keyboard.
- A shown error clears as soon as the field is valid (V4). Why: on a phone the submit button is often
  under the keyboard, so clearing live confirms the fix without another round trip. An async or server
  error shows after its submit unless the value was edited since.
- A field with no form to submit it shows its error once touched (V1). Why: no submit event can reach it,
  so waiting for one would hide the error for good.
- "Nothing to save yet" may disable Save; invalid input never does (V6). Check: review-only.

| #   | Rule                                                                                                                             | Enforcement                                                                                               |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| V1  | No validation on blur; errors appear on submit. A field with no `[formGroup]`/`ngForm` to submit it shows its error once touched | **enforced**: form-field spec "validation timing"                                                         |
| V2  | Submit shows an error summary and moves focus to it; a short sheet focuses the first invalid field                               | **enforced**: error-summary spec, and the phone suite's `error-summary.spec.ts` focus check               |
| V3  | Error copy says what went wrong and how to fix it; no "please", "sorry", "valid", "invalid"                                      | **enforced**: drift `error-copy`                                                                          |
| V4  | A shown error clears once valid; an async or server error after the submit shows unless the value was edited since               | **enforced**: form-field spec "validation timing"                                                         |
| V5  | Fields carry `autocomplete`, `inputmode` and `enterkeyhint`; 16px on a phone                                                     | 16px **exists**: phone rule 9. Forwarding is **enforced**: input spec "forwards the phone keyboard hints" |
| V6  | Invalid input never disables submit                                                                                              | **review-only**: the disabling condition is app logic, and the library ships no API for it                |
| V7  | Every field has a visible label; a placeholder is never the label                                                                | **exists**: axe label rules                                                                               |
| V8  | Every form control works with Angular forms                                                                                      | **enforced**: a forms spec per control ("Angular forms" in the checkbox and toggle specs)                 |
| F7  | Destructive confirmation is an action sheet on a phone and a dialog on desktop, labelled with the verb                           | **exists**: the dialog's phone presentations, the `ConfirmActionSheet` story, phone (sheets)              |

## 5. Phone first

The phone layout comes first and the desktop adds to it: navigation switches at 600 and 840px, tables
become lists below 600px, and targets are at least 44pt.

- The tab bar, rail and sidebar switch at 600 and 840px (N4). Why: these breakpoints are already built and
  checked, and no web standard sets its own.
- At compact width, structure is sheets instead of dialogs, with 44pt targets (P2) and 16px input
  text (Y3). Why: the 2026-10-16 ruling, held by PHONE-CONTRACT.md rules 3, 9 and 10.
- Below 600px a table is list rows, loaded continuously with no pager (T6). Why: ruled 2026-10-16, held by
  PHONE-CONTRACT.md rules 8 and 8a.
- Charts read by scrub: hold a finger to read a past point, and the headline number follows and snaps
  back on release (Ch3). Why: a phone has no hover, and this is the pattern in Finance Sentry's
  [patterns.md](https://github.com/lifekit-hq/finance-sentry/blob/main/docs/design/patterns.md#chart-period-and-scrub).

| #   | Rule                                                                                   | Enforcement                                                                                |
| --- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| P1  | Nothing scrolls sideways from 320 to 430 wide                                          | **exists**: phone sweep                                                                    |
| P2  | Targets are at least 44pt                                                              | **exists**: phone                                                                          |
| P3  | Content clears fixed chrome                                                            | **exists**: phone (content insets)                                                         |
| N1  | Five or fewer tabs, one-word labels, badges only for critical items                    | **exists**: phone (tab labels, shell by device)                                            |
| N2  | Root pages have a collapsing large title; child pages have back and the parent's title | **exists**: phone (title at 320, scroll edge)                                              |
| N4  | Tab bar, rail and sidebar switch at 600 and 840px                                      | **exists**: phone ("Layout by size")                                                       |
| T6  | Below 600px, tables are list rows with continuous paging and no pager                  | **exists**: phone rule 8                                                                   |
| Y3  | Text is 12px or larger; inputs are 16px on a phone                                     | **exists**: phone                                                                          |
| Ch3 | Scrub works by touch and by arrow keys                                                 | **enforced**: charts-core `scrub` specs (touch and keys) and the line and area chart specs |

## 6. Everyone can use it

Every story passes WCAG 2.2 AA in light and dark, and every clickable element works from the keyboard.
Colour is never the only signal, and every chart has a text alternative and a data table.

- Cmd/Ctrl+K opens the command palette in every app. Why: one shortcut across the suite beats one per
  app. Check: review-only.
- Colour roles are solved in OKLCH against the WCAG floors. Why: AA then holds by construction, and
  OKLCH is CSS-native. Check: seed-aa spec (C1).

| #   | Rule                                                                                          | Enforcement                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| K1  | Every story passes WCAG 2.2 AA in light and dark                                              | **exists**: axe                                                                                                                              |
| K2  | Composite widgets meet their APG keyboard contract (tabs, menu, listbox, radio group, dialog) | **planned**: Playwright keyboard specs per pattern, run like the phone suite                                                                 |
| K3  | A clickable element is keyboard-reachable and has key handlers                                | **enforced**: `@angular-eslint/template/click-events-have-key-events` and `interactive-supports-focus` at error in `@lifekit-hq/config`      |
| K4  | Overlays trap focus and return it on close                                                    | **exists**: phone (overflow menu returns focus), CDK dialog                                                                                  |
| C1  | An app's seed sets its accent roles, which meet AA by construction                            | **exists**: `seed-aa.spec.mjs`                                                                                                               |
| C4  | Colour is never the only signal                                                               | **review-only**: axe cannot see meaning. Stat-card deltas carry an icon, and money deltas a sign ($2)                                        |
| T4  | Sortable headers cycle through ascending, descending and none with `aria-sort`                | **enforced**: the data-table sorting specs (`aria-sort`, the cycle, keyboard) and the `Sorting` and `ServerSorting` stories under axe        |
| Ch1 | Every chart has an accessible name stating the trend, plus a data-table view                  | **enforced**: each chart spec (canvas `role="img"` named by its label and a derived summary; a data table) and a `DataTable` story per chart |

## 7. Quiet motion

Motion is short and quiet. Durations and easings come only from tokens, the longest is 400ms, and only
`transform` and `opacity` animate. Under Reduce Motion, movement becomes a fade or nothing.

- The longest duration is 400ms. Why: a data-first app has no hero transitions to justify more. Check: review-only; M1 holds the tokens.
- Only `transform` and `opacity` animate, and under Reduce Motion movement becomes a fade or nothing (M1, M2). Why: the no-page-jumps ruling (2026-10-07) and WCAG 2.3.3.

| #   | Rule                                                                            | Enforcement                             |
| --- | ------------------------------------------------------------------------------- | --------------------------------------- |
| M1  | Durations and easings come only from tokens; only transform and opacity animate | **exists**: drift (`layout-transition`) |
| M2  | Under Reduce Motion, movement becomes a fade or nothing                         | **exists**: phone (skeleton, sheet)     |

## 8. Numbers you can trust

Every amount goes through one formatter, right-aligned in tabular figures, and an empty cell shows a
dash. A delta carries a sign, an arrow and a colour, never colour alone. Bars and areas start at zero,
gaps are never interpolated, and the fixed-meaning colours never come from a seed.

- Money is symbol first ("₴18,981.48"). An ISO code appears only on a screen where two currencies share
  a narrow symbol, such as USD and CAD. Why: the symbol-first ruling (2026-10-01), and the code tells the
  two apart. Check: $2.
- Gain, loss, flow, asset classes and `category-1` to `category-14` are never seed-derived, so a category
  keeps one colour across screens. Why: ruled 2026-10-07. Check: C2.

| #   | Rule                                                                                | Enforcement                                                                                                                                               |
| --- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T1  | Amounts are right-aligned with tabular figures                                      | **enforced**: `theme.css` sets tabular figures on the page and its fields, measured in both looks by `figures.spec.mjs`; the `AlignedColumns` story       |
| T2  | An empty cell shows "-"                                                             | **enforced**: the data-table "empty cells" specs (a dash plus a screen-reader label) and the `EmptyCells` story                                           |
| T5  | Overflowing text truncates, with the full value on hover and focus                  | **enforced**: `cmnTooltipTruncatedOnly`, its `Truncated` story and the tooltip spec; for table cells the column `truncate` input and the `LongText` story |
| $1  | All money and number display goes through one library formatter                     | **enforced**: `formatMoney`, `cmnMoney` and `cmnNumber`, plus consumer-lint `lifekit/no-local-currency-format`                                            |
| $2  | Deltas carry a sign; an ISO code appears when same-symbol currencies share a screen | **enforced**: `money.spec.ts` across en-IE and uk-UA                                                                                                      |
| C2  | Fixed-meaning colours are never seed-derived                                        | **exists**: `fixed-colours.spec.mjs`                                                                                                                      |
| Ch2 | Bars and areas start at zero; gaps are never interpolated                           | **enforced**: charts-core specs on the bar, area and line builders                                                                                        |
