# Phone app contract

How a lifekit web app behaves on a phone, as one page. The shell (`cmn-app-layout` and its parts)
guarantees the chrome and the behaviour around it; a page only declares what is its own. This is
the mobile chapter of the [UX continuity policy](STRATEGY.md#ux-continuity-policy): where the policy
already rules (loading, empty, error, page frame), the policy wins and this page adapts it. The
browser-level chrome (tab title, icons, `theme-color`, manifest) is the
[browser chrome standard](BROWSER-CHROME.md). The UI/UX policy as a whole, with the principle each
rule sits under and the check that enforces it, is [design/guardrails.md](design/guardrails.md).

## Decisions behind it

- **PWA only.** A Home Screen web app, no native wrapper. Haptics, widgets and background refresh
  are accepted losses.
- **One structure, the iOS one, in the Instrument look.** Back chevron on the left, a large title
  that shrinks into the bar, sheets with half and full stops. No per-platform modes. Material 3
  accepts the same structure (title, back, tabs and sheets map one to one).
- **The shell and `cmn-*` stay Angular**, built on Angular Aria and the CDK. `lk-*` elements are
  only for framework-free leaves such as the install, offline and update prompts (see the
  [layered substrate rule](STRATEGY.md#layered-substrate-rule)).
- **No financial data on the device.** The service worker caches the app shell only. Old numbers
  stay visible while refreshing, in memory, for the length of a session.

## What the shell guarantees

A page gets all of this without writing any code for it.

| Area           | Guarantee                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab bar        | Navigation only, 3-5 destinations, one-word labels that never truncate, always visible except under a sheet. It is the iOS tab bar: edge to edge on the bottom edge, 49pt of items and only `env(safe-area-inset-bottom)` below them, no margin, translucent over the content. The last tab, More, opens a page the app builds, never a sheet. Badges for critical info only.                                                                                                                                                                                       |
| Tab state      | Each tab remembers its last screen. Launch restores the last tab. Re-tapping the active tab scrolls to top, then pops to the tab root.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Top bar        | Owns the title, the back chevron (no "Back" text) and a trailing actions slot. A 44pt bar below `md` (the safe area on top of that); from `md` Carbon's 48px header. While the page's large title is showing and the page is at the top, the bar is transparent with no hairline (the iOS scroll-edge appearance), so it never reads as an empty band; any scroll gives it its material back, and the large title shrinks into it. No page renders its own back button or title; a `cmn-page` draws the route's large title in its frame, handed over by the shell. |
| Back           | Back goes to the route's `parent`, or to history when there is none. A deep link to a detail still has a way up. The system swipe back works and is never overridden.                                                                                                                                                                                                                                                                                                                                                                                               |
| Scroll         | The shell owns the scroller. Back restores the scroll position. Overscroll does not chain to the browser (`overscroll-behavior-y: contain`); a tab root that registers a reload gets pull to refresh in its place (see "Pull to refresh").                                                                                                                                                                                                                                                                                                                          |
| Sheets         | `cmn-drawer` (half and full stops, grabber, drag to dismiss) and `cmn-dialog` (below `md`, see "Dialogs on a phone") share one drag controller. Do not open two at once.                                                                                                                                                                                                                                                                                                                                                                                            |
| Content insets | The shell measures its pinned chrome and publishes it as insets, so content never sits under the top bar, and the last row of a page scrolls clear of the tab bar and the floating action. See "Content clears the chrome".                                                                                                                                                                                                                                                                                                                                         |
| Overlays       | Install hint, offline banner and update prompt sit in the content area, below the top bar. They never cover the top bar or the tab bar. The floating action hides while a sheet is open.                                                                                                                                                                                                                                                                                                                                                                            |
| Touch          | 44pt hit areas for every chrome control, and on a phone for every `cmn-*` and `lk-*` control in the content too. Chrome text is not selectable. Keyboard hints are hidden on touch (`(hover: none)`).                                                                                                                                                                                                                                                                                                                                                               |
| Safe areas     | Top bar, tab bar and sheets pad `env(safe-area-inset-*)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Zoom           | Nothing zooms by accident: the document viewport is `width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover` (never `user-scalable=no`, so a deliberate pinch still works), the shell sets `touch-action: manipulation`, and fields are 16px.                                                                                                                                                                                                                                                                                                     |
| Layout by size | Under 600px: tab bar. 600-839px: collapsed sidebar as a rail (64px in the default Lifekit preset, 48px in Carbon). 840px and up: the 256px sidebar. A landscape phone (short, coarse pointer) keeps the tab bar.                                                                                                                                                                                                                                                                                                                                                    |
| Appearance     | Follows the system light or dark setting by default. The override lives in Settings. `theme-color` matches the surface, per the browser chrome standard.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Motion         | Brief and purposeful. Everything fades or stops under Reduce Motion.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

The top bar's theme toggle is off by default (`showThemeToggle`), because it can only flip between
light and dark and never back to System. The override lives in Settings (`cmn-appearance-settings`)
and in the command palette ("Appearance: System / Light / Dark"). Where an app turns the toggle on,
below 360px a page with two or more actions loses it so the title stays readable.

Below 360px, a page with more than two actions keeps only its first action inline and moves the
rest into a "More actions" menu (Angular CDK menu: arrow keys, Escape, focus returns to the
trigger). Each item keeps its action id, `route` and `disabled`. With back, search and avatar the
title keeps at least 64px at 320px and 359px. From 360px every action stays inline and the theme
toggle, where an app has turned it on, stays visible; with three actions the title there is about 28px.

### Scroll and tab state

The shell does this itself, in `cmn-app-layout`, with no page code and no router feature to enable
(the router's `withInMemoryScrolling` only sees the window, and the scroller here is `<main>`):

- **Back and forward** restore the scroll of the screen they return to. Any other navigation
  starts a new screen at the top; a change of query or fragment only keeps the scroll. A restore
  waits for content that loads late, and gives way as soon as the reader scrolls.
- **Each tab remembers its last screen**, scrolled where it was left, for the session.
- **Re-tapping the active tab** scrolls to the top; once there, a second tap pops to the tab root
  and the tab forgets the popped screen. Under Reduce Motion the scroll is instant.
- **Launch restores the last tab.** The last tab is kept in `localStorage` (`cmn-last-tab`, ignored
  when storage is blocked) and reopened when the app starts at `/`. A deep link is never
  redirected.
- `<main>` sets `overscroll-behavior-y: contain`, so the browser's own pull-to-refresh and page
  bounce are off. The shell replaces the first with its own on a tab root (below). The top bar, tab
  bar and sidebar are not text-selectable.

On the phone tab bar `navClick` is a notification: the shell does the navigating. An app that also
navigates on that event fights the shell (a re-tap would pop to the root before it can scroll to the
top), so it should drop that handler. The sidebar still leaves navigating to the app.

### Pull to refresh

A tab root reloads its data when it is pulled down from the top (Apple HIG, Refreshing content: the
refresh control). The gesture and its indicator are the shell's, so no app draws its own; the reload
is the page's. `overscroll-behavior-y: contain` keeps the browser from running its own refresh on
top of it, and a tab root that registers nothing has no pull, as before.

```html
<cmn-page [reload]="store.load" [reloading]="store.isLoading()">...</cmn-page>
```

```ts
// or, from a store or a component that is not a `cmn-page`:
registerPullRefresh(() => store.load(), {busy: store.isLoading});
```

- **A tab root only.** The page on show is a destination of the shell (a tab or the More page, or the
  children of a tab whose nav item sets `childrenAreRoot`, e.g. `/months` redirecting to `/months/2026-11`). A
  pushed screen does not pull, and neither does anything while a sheet is open.
- **The reload is a hook the page's store provides.** `[reload]` on `cmn-page` or
  `registerPullRefresh()` (both register with `CmnPullRefreshService`; the latest registration
  wins). A hook may return nothing, a promise or an observable. The indicator stays until a returned
  promise or observable settles and `busy` (the store's `isLoading`) is false, and for at least a
  long motion duration so an instant reload still reads as one. `busy` is first read after the next
  render, since a `cmn-page` `[reloading]` input trails the store, and the wait ends if the page is
  destroyed (its registration withdrawn) first. A reload that throws ends the
  refresh; the store shows its own error.
- **It starts only at the top.** The touch must begin with nothing scrolled between the touched
  element and `<main>`, so a `cmn-page-scroll` list pulls from its own top and scrolls otherwise.
  Upward and sideways touches (a row swipe, a chip row) are left to the page, and a second finger
  or a cancelled touch drops the pull. Once a pull starts the browser's own handling of the touch is
  cancelled, so it is not also a scroll.
- **It feels like the iOS control.** The content follows the finger at half its travel, up to
  96px; past 64px of movement letting go refreshes, short of it the content settles back. While the
  reload runs the content rests 48px down (one control height) under a round indicator, and the
  arc spins. The settle uses `--cmn-duration-medium` on `--cmn-ease-expressive-decelerate`, and the
  indicator fades on `--cmn-duration-short` (see DESIGN.md, Motion).
- **Reduce Motion.** The content never moves. The indicator fades in under the top bar as the pull
  grows, at the same distance, and spins while the reload runs (a spinner keeps turning). Releasing
  past the threshold still refreshes.
- **Offline and last synced.** A failed or offline reload is shown by the state pattern, not by
  the gesture: the store sets its status and `cmn-async-state` shows the offline banner or panel
  with "Last synced". A page that offers the pull shows that state like any other.
- **The visible control stays.** A pull is a gesture for a touch reader. An app also gives a
  keyboard, a screen reader and a switch reader a way to reload (Retry in `cmn-async-state`, a menu
  item, a command palette entry) that calls `CmnPullRefreshService.refresh()` or the store directly.
  The shell announces "Refreshing" in a live region while the gesture's reload runs.

### The More tab

In the phone shell (under 600px, or a landscape phone) the tab bar shows up to four destinations and, when the app sets `moreRoute`, a last
**More** tab. More is an ordinary page that the app declares as a route and fills itself; the shell
supplies no content for it.

```html
<cmn-app-layout [navItems]="navItems" [tabRoutes]="tabRoutes" moreRoute="/more">
  <router-outlet />
</cmn-app-layout>
```

```ts
{path: 'more', component: MorePage, data: {title: 'More'}}
```

- The More page is a tab root: it shows its `title` and no back chevron, remembers its scroll, and a
  re-tap scrolls to top, then pops to the root, like any other tab.
- The More tab is highlighted on the More page and on any nav item that is not a tab. It shows a dot
  while any of those items has a badge.
- Nav items left off `tabRoutes` stay in the sidebar or rail. On a phone they are reached
  from the More page, which links to them. Pages reached from More set `parent: '/more'`.
- Without `moreRoute` there is no More tab, and a nav item beyond the fourth is not reachable from
  the tab bar.

#### The account on a phone

On a phone the account surface is the More page, not an avatar in the top bar. `cmn-app-layout`
takes `accountOnPhone`: `more` (the default whenever `moreRoute` is set) drops the top bar's avatar
in the phone shell, and `avatar` keeps it. `more` with no `moreRoute`, or with no `account` (an app
still on the deprecated `avatarLabel` / `avatarMenuItems`, which `cmn-more-page` does not read),
keeps the avatar too, so the account never becomes unreachable. Wider windows always show the avatar
and its menu.

```html
<cmn-app-layout [navItems]="navItems" [tabRoutes]="tabRoutes" moreRoute="/more" [account]="account">
  <router-outlet />
</cmn-app-layout>
```

```ts
protected readonly account: AppLayoutAccount = {
  label: user.name, name: user.name, email: user.email, pictureUrl: user.picture,
  menuItems: accountMenu({settingsRoute: '/settings', extras: [whatsNewMenuItem(whatsNew.hasUnread())]}),
};
```

- **One menu everywhere.** `accountMenu()` returns Settings, then the app's extras, then Sign out
  (label "Sign out", separated by a divider), with the same ids, icons and order in every app. The
  Settings item's id is its route, so the layout and `cmn-more-page` navigate there themselves;
  the app handles `avatarMenuSelect` (or `cmn-more-page`'s `itemSelect`) for `ACCOUNT_SIGN_OUT_ID`
  and its extras only.
- **Identity.** `AppLayoutAccount` takes `name`, `email` and `pictureUrl`; a name or an email puts
  an identity header, as text and not an item, at the top of the menu and on the More page. An
  account that passes only `label` and `menuItems` keeps the menu it had.
- **`cmn-more-page`** is the page to declare for `moreRoute`: the overflow nav (`items`, with
  `tabRoutes`), an account card with the identity, Settings and the extras, Sign out in a card of
  its own, and `versionLabel`. It owns no sign-in. It is a routed page template like `cmn-page`:
  it roots on `<cmn-page kind="list">`, so the large title (the route's `data.title`), the gutter and
  the section rhythm come from the template, the screen check finds its `data-cmn-page` (C0 passes),
  and `lifekit/page-root` accepts a component whose template root is `<cmn-more-page>`. The app puts
  it on the route, or wraps it in a component whose template is just `<cmn-more-page …/>`; it adds no
  `cmn-page` around it.

### Content clears the chrome

In the phone shell the top bar and the tab bar sit over `<main>`, the scroller, so content can
scroll under their translucent surfaces. The shell measures what is pinned over each end with a
ResizeObserver and publishes it on `<main>` (`CMN_CONTENT_INSET_PROPERTIES`), so nothing depends
on a fixed bar height, safe-area insets included:

| Custom property              | Value                                                                                                                                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--cmn-content-inset-top`    | The top bar's height, safe area included. `<main>`'s top padding.                                                                                                                                             |
| `--cmn-content-inset-bottom` | What covers main's bottom: the tab bar plus any declared `floatingActionClearance`, or up to the floating action's top when that sits higher, plus 8px of breathing room. Where the page's end padding stops. |
| `--cmn-sticky-top`           | Always 0px: the notices (offline, install, update) scroll with the content, so nothing is pinned under the top bar. Where a sticky header sticks.                                                             |

Outside the phone shell all three are unset, and everything that reads them falls back to 0px.

The shell also publishes the bottom cover on the document root as `--cmn-overlay-inset-bottom`
(`CMN_OVERLAY_INSET_BOTTOM`), the same cover as `--cmn-content-inset-bottom` since `<main>` ends on the viewport's bottom edge, for overlays that live
outside `<main>`. The toast stack sits that far up plus 24px, and never below the bottom safe
area; outside the phone shell the property is unset.

- **Top.** `<main>` pads its top by `--cmn-content-inset-top`, and its `scroll-padding-top` adds
  the notices, so focusing or scrolling to an element never leaves it under the chrome.
- **Bottom.** The shell owns the clearance, whatever the page is built from. `<main>` pads its end
  by `--cmn-content-inset-bottom` (and `scroll-padding-bottom` reads the same inset), and projects
  the page into a frame that fills main's content box below the large title and the notices,
  followed by a spacer the shell sizes to the frame's overflow. So the last row clears the tab bar after bare content following a page
  template, after two sibling top-level pages (no gap opens between them), and after an
  `h-full` host whose content overflows it. A page adds no end inset of its own.
- **Page height.** A page is as tall as its content unless it is a fill page. A `cmn-page fill`
  holding a `cmn-page-scroll` is bounded to the frame below the large title and notices at every width:
  the shell makes that frame exactly what main has left (in the overlay and outside it), so main does
  not scroll and the `cmn-page-scroll` is the only scroller. The page's own host element needs no height
  classes. A `fill` page without a `cmn-page-scroll` is at least the frame tall on a phone and grows
  with its content, so main scrolls it and its bottom padding stays above the tab bar; the cap applies
  from `md`.
  A page without `fill` keeps the frame as it was: `h-full` resolves to the frame's height, so a short page
  under a large title and notices leaves main nothing to scroll, and a chat-style
  host (`relative flex h-full` with an internal scroller) fills exactly the visible area and main
  does not scroll. The spacer is re-measured when the page's children, their sizes or the chrome
  change; content that only grows through images or CSS-only changes is not observed. A `sticky`
  element that is a direct child of the page frame releases once the frame ends, so keep sticky
  headers inside a page or section.
- **Sticky headers.** A sticky offset inside `<main>` counts from its padding edge, which is
  already below the top bar. So a sticky header uses `top: var(--cmn-sticky-top, 0px)`, never
  `--cmn-content-inset-top`: that would count the top bar twice and leave a gap of its height.
  `cmn-list-section` does this for you.

## What a page declares

Pages declare these in route data and templates. No per-page header, back or sheet code.

```ts
// Typed as PageChromeData from @lifekit-hq/ui. A page reacts to its actions through
// CmnPageActionsService: inject(CmnPageActionsService).on('add').
{path: 'accounts', component: AccountsPage, data: {title: 'Accounts', actions: [{id: 'add', label: 'Add account', icon: 'Plus'}]}},
{path: 'accounts/:id', component: AccountPage, data: {title: 'Account', parent: '/accounts'}},
```

A route that declares none of these keeps the layout's `title` input and gets no back chevron.

| Declaration | Rule                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`     | Under 15 characters. Shown once: in the top bar and as the large title, never repeated in the content.                                                  |
| `parent`    | The route the back chevron returns to. Required on every page that is not a tab root.                                                                   |
| `actions`   | Trailing top-bar actions, at most a few. Anything a gesture can do also has a visible control.                                                          |
| Detail kind | A quick look opens a **sheet**. A full record **pushes a page** with back. Do not mix the two for the same kind of record.                              |
| States      | Wrap async content in the state pattern below. A page never builds its own loading, empty or error markup.                                              |
| Fields      | Forms use `cmn-form-field`. Money fields set `inputmode="decimal"`, every field sets `enterkeyhint`, and `autocomplete` is set where the kind is known. |
| Long lists  | A filtered or grouped list is built from the shared parts below, not hand-rolled rows and headers.                                                      |

### Long lists

The parts of a long list page (transactions, alerts, events) are shared, so every app filters,
groups and scrolls a list the same way. The list scrolls inside the page and nothing else does: put
the rows in a `cmn-page-scroll` inside `cmn-page fill`. It takes the height left under the
filters, so no page needs its own height or overflow classes.

```html
<cmn-page kind="list" fill>
  <cmn-filter-bar
    [(query)]="query"
    [activeCount]="activeFilters()"
    [applied]="appliedChips()"
    (remove)="dropFilter($event)"
    (clear)="clearFilters()"
    placeholder="Search transactions"
    sheetTitle="Transaction filters"
  >
    <lk-chip-row label="Period" cmnFilterBarQuick></lk-chip-row>
    <ng-template let-close="close" cmnFilterBarSheet>
      <!-- the filter form; a Done button calls close() -->
    </ng-template>
  </cmn-filter-bar>

  <cmn-page-scroll label="Transactions">
    @for (day of days(); track day.date) {
    <cmn-list-section [heading]="day.label">
      <span cmnListSectionAside>{{ day.total }}</span>
      @for (row of day.rows; track row.id) {
      <cmn-list-item-row ... />
      }
    </cmn-list-section>
    }
  </cmn-page-scroll>
</cmn-page>
```

| Part                             | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cmn-filter-bar`                 | The filter flow: a search field (`[(query)]`), a Filters button badged with `activeCount`, a `cmnFilterBarQuick` slot for a quick-filter row, and the `applied` filters as removable chips with Clear (`remove`, `clear`). A `cmnFilterBarSheet` template opens from the Filters button as a bottom sheet on a phone and a side drawer from `md`. The bar keeps no filter state.                                                                                                     |
| `lk-chip-row`                    | Quick filters on one line: a period, a status, an account. Scrolls sideways with an edge fade and snap, never truncates a label, keeps the selected chip in view, shows counts as badges, single or multi select, 44px chips.                                                                                                                                                                                                                                                        |
| `cmn-segmented` / `lk-segmented` | A short parameter choice (a view mode, a chart period): five segments or fewer, short noun labels. Cells are equal and as wide as the widest label, and never narrower than their own: a row that needs more than its container scrolls inside itself (chosen cell kept in view, page never widens) rather than truncate. `lk-segmented` warns in development when it overflows. More choices, or long labels, use `lk-chip-row`; a rarely changed setting such as sort uses a menu. |
| `cmn-page-scroll`                | The one scroller of a list page: takes the height `cmn-page fill` has left and scrolls its rows inside it, keyboard reachable, with sticky headings stuck to its top edge. `label` names it as a region. Needs a `fill` container; an empty list or an empty state fills the same space.                                                                                                                                                                                             |
| `cmn-list-section`               | One group of rows under a heading: a day of transactions, a severity of alerts. The heading is an `h2` that names the section, with a `cmnListSectionAside` slot for a total or count; the rows sit in an unpadded `cmn-card` (`card` false leaves them bare). On a phone the heading sticks flush under the top bar while its rows scroll past, and the next heading pushes it out.                                                                                                 |

#### Swipe actions on a row

A row that has a quick action on a phone takes it as a swipe (Apple HIG, Lists and tables): the
leading edge holds the affirmative action (tick, mark read), the trailing edge the destructive one
(delete, dismiss). `cmn-list-item-row` and `cmn-alert-item` carry it, with the same inputs and
outputs, so no app builds its own gesture:

```html
<cmn-list-item-row
  label="Oat milk"
  trailingIcon="Ellipsis"
  [swipeLeading]="{label: 'Done', icon: 'Check', tone: 'positive'}"
  [swipeTrailing]="{label: 'Remove', icon: 'Trash2', tone: 'danger'}"
  (swipeLeadingAction)="store.tick(item)"
  (swipeTrailingAction)="store.remove(item)"
/>
```

A row whose text is more than a label and one truncated sublabel keeps its content and still swipes:

- **A list row with a free body.** Project the text as a `[body]` element of `cmn-list-item-row`; it
  replaces `label` and `sublabel` and may hold a link, tags and a wrapped multi-line note (a
  watchlist row: ticker link, exchange, added date, the owner's note). `label` still names the row
  ("Remove AAPL"). Use a plain row, not `action`: a link cannot sit inside the button an `action` row
  is. A tap on that link while the row is open only shuts the row; it does not follow the link.
- **An alert item.** `cmn-alert-item` takes `swipeLeading` (mark read) and `swipeTrailing`
  (dismiss) and emits `swipeLeadingAction` and `swipeTrailingAction`; the actions are named after the
  alert's title ("Dismiss Sync failed"). Its title control and its Dismiss X stay.

- **The visible control stays.** A swipe is a shortcut for a touch reader, never the only way: the row
  keeps its quiet trailing icon, its menu or its button for the same action, so a reader who never
  finds the gesture, or cannot make it, loses nothing. A page that swipes and has no visible control
  for the action fails this contract.
- **A keyboard and a screen reader reach the same actions.** Each action is a real button inside the
  row, named `<action> <row label>` ("Remove Oat milk"). Focus on one slides the row open to show it;
  Escape or moving focus away puts it back, and pressing an action closes the row and moves focus to
  the row's visible control, so focus never sits on a button the row now covers.
  A tray whose action the row already shows as a visible control (an alert's Dismiss X, the title
  that marks it read; any row action flagged `duplicated`) is `inert` while closed, so a reader meets
  that action once; a swipe still opens it. A tray no visible control repeats stays reachable.
- **Reduce Motion.** The row slides on the medium duration step and snaps open or shut for a reader
  who asked for reduced motion. The row still follows the finger while it is held, because that is the
  reader's own movement.
- **Touch only, and it leaves the scroll alone.** A mouse never swipes. A touch that goes more up or
  down than sideways is the page's scroll and the row does not move. One row is open at a time:
  touching anywhere else, or tapping the row, shuts it, and that tap only shuts it: the row's own
  action does not also run.
- **A swipe reveals, it does not commit.** The action runs when its button is pressed, so a slip of
  the thumb never deletes anything; there is no full-swipe-to-act.

#### Reading a chart with a finger

`cmn-price-block` (and any chart that scrubs) is read by dragging across its plot. On a phone that
is a touch, so the gesture has to leave the page's own scroll alone. Checked on Chromium's real
touch pipeline at 320, 360 and 390 wide (`e2e/phone/price-block-touch.spec.ts`: `hasTouch`,
`isMobile`, DevTools touch events). That is emulation of a phone, not a physical device:

- **A horizontal drag reads, a vertical one scrolls.** The plot sets `touch-action: pan-y`, so the
  browser keeps vertical panning and hands the sideways movement to the chart. A horizontal drag
  across the plot moves the crosshair, the headline price, the change pill and the combined pill; the
  page does not scroll sideways under it. A vertical drag that starts on the plot scrolls the page and
  leaves no read behind.
- **The pill is never under the finger.** The one combined tooltip pill (date and every series'
  value) sits in a band reserved above the plot, not beside the point, so a thumb or finger on the plot
  never covers it. It stays inside the screen at both ends of the plot. The cost is a blank band above
  the plot at rest.
- **Let go and it is gone.** Lifting the finger removes the crosshair and pill and puts the headline
  and change pill back to the period's last price.
- **The period tabs are touch targets.** All six are at least 44x44 at 320 wide (the row bleeds
  `cmn-2` past the card's padding below `md` to get there) and a tap selects the period.
- **Not by touch alone.** The same read is on the keyboard (Tab to the plot, Left, Right, Home, End,
  Escape) and in the chart's live region and Table chip.

#### Paging a long list

A list longer than one page of rows ends in `lk-infinite-list`, not a Load More button or a pager.
It wraps the rows, owns no data, and a store drives it through the paging contract:

| Store signal        | List binding / event           | Meaning                                                                     |
| ------------------- | ------------------------------ | --------------------------------------------------------------------------- |
| has another page    | `[hasMore]`                    | There is a cursor, or the last page was full.                               |
| append in flight    | `[loading]`                    | Skeleton rows show and no further page is asked for.                        |
| append failed       | `[failed]`                     | An inline "Couldn't load more" with Try again shows; the list stops asking. |
| fetch next page     | `(lk-infinite-list-load-more)` | The end is within reach and nothing is in flight, failed or finished.       |
| fetch the same page | `(lk-infinite-list-retry)`     | The reader pressed Try again; the store clears `failed` and fetches.        |

```html
<lk-infinite-list
  [hasMore]="store.hasMore()"
  [loading]="store.isAppending()"
  [failed]="store.appendFailed()"
  (lk-infinite-list-load-more)="store.loadNextPage()"
  (lk-infinite-list-retry)="store.loadNextPage()"
>
  @for (day of days(); track day.date) {
  <cmn-list-section [heading]="day.label">...</cmn-list-section>
  }
</lk-infinite-list>
```

The first page is not the list's job: `cmn-async-state` draws the first load (a skeleton shaped like the list) and
the list appears once rows exist. Appending sets `loading` and keeps the rows on screen: the store appends the page, it does not replace the list. A short page that leaves the end in
reach asks again until the screen is full.

### Sheet or page

| Use a sheet when                                          | Use a page when                                         |
| --------------------------------------------------------- | ------------------------------------------------------- |
| The user peeks at one record and returns to the same list | The record has its own sections, actions or a deep link |
| The task is short, one decision or a few fields           | The task needs the keyboard and scrolling for a while   |
| Nothing in it needs to be linked to or restored           | The user may arrive from a notification or a shared URL |

Sheets that hold input ask for confirmation before a swipe dismisses unsaved changes. An alert has
at most three buttons. A destination in the tab bar is a page, never a sheet.

### Dialogs on a phone

Below `md` a `cmn-dialog` is never a centred card (Apple HIG). The caller picks the presentation
with `phone` on `CmnDialogService.open()`; from `md` up the option is ignored and the dialog is the
centred card it always was.

| `phone`             | HIG name     | Use it for                                | Behaviour                                                                                                                                                                              |
| ------------------- | ------------ | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'sheet'` (default) | Sheet        | A form or a quick look                    | Anchored to the bottom, grabber, swipe down or tap the backdrop to dismiss, never taller than the screen minus the status bar, content scrolls above the keyboard, pads the safe area. |
| `'full-screen'`     | Full screen  | A long multi-step flow (the stepper)      | Fills the screen, clear of the status bar and home indicator. No swipe: it is left by its close button or its own Cancel and Finish. The default for `size: 'full'`.                   |
| `'action-sheet'`    | Action sheet | A short list of actions or a confirmation | Floating card inset from the edge with the choices, and a separate Cancel card below it (`cancelLabel`, hidden under `disableClose`). `confirm()` uses it.                             |

`phone: 'dialog'` pins the centred card on a phone too, for a case that cannot be a sheet.

`disableClose` removes the swipe, the backdrop tap, Escape and the close affordances in every
mode. The sheet slides in and out unless the user prefers reduced motion. A `cmn-dialog-actions`
bar pins to the bottom of a sheet or full-screen body; in an action sheet its buttons stack.

### State pattern

`cmn-async-state` covers every state, built on the policy's rules (skeletons, loading is not
empty, keep cached data, errors keep context). A page binds `status`, `isEmpty`, `offline` and
`lastSynced`, sets `retryable` and handles `(retry)`:

```html
<cmn-async-state
  [status]="status()"
  [isEmpty]="rows().length === 0"
  [offline]="offline()"
  [lastSynced]="lastSynced()"
  emptySubMessage="Transactions appear here after the next sync."
  retryable
  (retry)="reload()"
>
  <!-- the content -->
</cmn-async-state>
```

Offline beats error, and error beats empty, so a failed or offline load never reads as "no data".

Calm loading is the default (guardrails S3, S4): `keepContent` is on, `showDelay` is 200ms,
`minDisplay` is 400ms and `crossfade` is on. A region that needs the old behaviour sets
`[keepContent]="false"` (which also drops the crossfade and its wrapper), `[crossfade]="false"` or a
delay of `0`.

| Input           | Does                                                                                                                                                                                                                                                                                                 |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `keepContent`   | On by default. A refresh keeps the loaded content on screen, dimmed, instead of swapping it for the skeleton. A first load (nothing to keep) still shows the skeleton. The dim follows `showDelay`.                                                                                                  |
| `showDelay`     | Milliseconds a load must last before any loading indicator shows; 200 by default (`ASYNC_STATE_SHOW_DELAY_MS`). Until then the content already on screen stays put, so a fast load shows no flash.                                                                                                   |
| `minDisplay`    | Milliseconds an indicator that has shown stays up, so it never flashes away; 400 by default (`ASYNC_STATE_MIN_DISPLAY_MS`). Not applied to a kept (dimmed) body: fresh content replaces it at once.                                                                                                  |
| `crossfade`     | Follows `keepContent` when unset (on by default, off with `[keepContent]="false"`, which then projects the content with no wrapper). The content fades in (`--cmn-duration-short`) when it replaces the skeleton; content already there at first render paints at once; nothing under Reduce Motion. |
| `skeletonShape` | Draws the placeholder as a `cmn-skeleton` part preset (`row`, `section`, `stat`, `chart`; `skeletonRows` rows) instead of the default bars; a projected `[skeleton]` still wins.                                                                                                                     |

A skeleton goes on a container, never inside the text it stands for. `cmn-skeleton` draws a bar by
default; `shape` draws a component's whole silhouette from that component's own geometry, so the
page does not move when the content arrives:

| `shape`   | Stands in for                                  | Notes                                                                                                                    |
| --------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `row`     | `cmn-list-item-row` (avatar, two lines, value) | `count` rows (default 1), divided like the real rows. Put them in the same `cmn-card` the real rows use.                 |
| `section` | `cmn-list-section`                             | The sticky-heading height, then a card of `count` rows (default 3).                                                      |
| `stat`    | `cmn-stat-card`                                | Label, value and delta.                                                                                                  |
| `chart`   | `cmn-line-chart` card                          | The plot keeps the chart's own height (`h-48`); `aspect` (`16 / 9`) reserves a ratio instead for a chart sized by ratio. |
| `price`   | `cmn-price-block` card                         | Title row, price and change pill, the `h-64` plot, and the period tab row, to the sub-pixel height of the loaded block.  |

The page presets draw the body of a whole `cmn-page` of one kind, so a first load is the same
blocks in the same order as the loaded page. The page draws its own title and gutter; the preset
sits inside it and is `display: contents`, so the page column's section gap lies between its
blocks as it does between the real ones only when the preset is a direct child of the `cmn-page`
column: put `<cmn-skeleton shape="...">` straight in `cmn-page`. Inside `cmn-async-state` the
column's section gap does not apply to a page preset's blocks (`cmn-async-state` has no display of
its own), so they would stack flush; give `skeletonShape` a part preset (`row`, `section`, `stat`,
`chart`) there, never a page preset. `e2e/phone/skeleton-pages.spec.ts` holds each page preset to a
loaded page of its kind within 8px, at 390 and 1280 ([SCREEN-CHECK.md](SCREEN-CHECK.md#the-library-holds-its-own-page-presets-to-it)).

| `shape`    | Page kind       | Draws                                                                                                                                                                    | `count`              |
| ---------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------- |
| `list`     | `list`          | Two `section`s                                                                                                                                                           | Rows per section (3) |
| `card`     | `list` or other | One card: a title line over lines of text                                                                                                                                | Lines of text (3)    |
| `detail`   | `detail`        | An intro, a facts section (the `cmn-description-list` rows), then a section of two rows                                                                                  | Fact rows (4)        |
| `overview` | `overview`      | A grid of four `stat` cards over two `section`s. The rail is not drawn: below xl it stacks under the main column, below the fold, so its arrival moves nothing on screen | Rows per section (3) |

A region with no `skeletonShape` and no projected `[skeleton]` still falls back to three generic
bars, which match nothing; name the shape of the content in every region.

The sweep is one `--color-skeleton-sheen` band moving by `transform` over `--color-skeleton`, a
token held apart from `surface-raised` so a skeleton reads as a placeholder in light and dark. It
stops under Reduce Motion and leaves the still block. Presets are `aria-hidden`; the region's
`role="status"` "Loading" carries the announcement. The suite holds each preset to within 8px of
the loaded component at 375, 390 and 402 (`Conformance/Skeleton Geometry`).

| State   | Shows                                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading | A skeleton shaped like the content, the old content while refreshing.                                                                                  |
| Empty   | Only after a successful load with no results. Explains the section and offers action.                                                                  |
| Error   | In place of the skeleton on a first load, a banner over the last good data otherwise. Always with Retry. Never shown as empty.                         |
| Offline | What still works, plus the time of the last sync. Never blocks content, never covers the chrome. A banner over content, or a panel when there is none. |

### First paint

A cold start draws something at once: the shell, then the page's own shape. The session call
decides what is in the content, never whether the chrome shows. Sources: HIG Loading and Launching
(show something right away; a launch screen that resembles the first screen); Carbon Loading
pattern (a skeleton that matches the content); web.dev CLS.

- **The shell does not wait for the session.** Render `cmn-app-layout` unconditionally and gate
  only what goes inside it. The nav items are static and the title comes from route data, so the
  top bar, the tab bar or sidebar and the large title are all there on the first frame. A route
  guard that waits for the session holds the navigation, and with it the route data: give the boot
  page a `title` (`<cmn-page kind="list" title="Goals">`), which the route's own title replaces.
- **Hold the account's place.** Set `[accountPending]="true"` until the session resolves. The top bar
  draws a placeholder disc where the avatar goes (nothing on a phone whose account lives on the More
  page), never a "?" avatar, so nothing moves when `account` arrives.
- **Put the page's shape under the title.** While the session resolves the content is a `cmn-page` of
  the route's kind holding the matching skeleton preset (`list`, `detail`, `overview`, `card`), with
  a `role="status"` "Loading" for assistive tech. The loaded page replaces it block for block.
- **No count until it is loaded.** A filter's count (`lk-chip-row` `count`) stays unset or `null`
  while its list loads, so the row never reads "Open 0 Blocked 0 Closed 0 All 0"; a loaded zero is
  a real count and shows.

```html
<cmn-app-layout [account]="session.account()" [accountPending]="session.pending()" [navItems]="nav">
  @if (session.pending()) {
  <cmn-page kind="list"><cmn-skeleton shape="list" /></cmn-page>
  } @else {
  <router-outlet />
  }
</cmn-app-layout>
```

Check: the swap from `Conformance/First Paint` skeleton to the loaded page shifts the layout by at
most 0.1 on a phone (390) and a laptop (1280) for each preset (`e2e/phone/first-paint-cls.spec.ts`);
each preset's parts are held to the loaded component's box by `Conformance/Skeleton Geometry`. A
routed page and its chrome (large title, gutter, bars) render in the same pass, so the shell adds
no layout shift after its first paint at either width (`e2e/phone/shell-first-paint-cls.spec.ts`).

## Forms and notifications

- Keyboard matches content. Validation follows GOV.UK: errors show when the form is submitted,
  never on blur or while typing; a shown error clears as soon as the field is fixed; and an error
  says what went wrong and how to fix it (guardrails V1 to V4). `cmn-form-field` does the timing.
- Push (when it ships) asks for permission after an in-context explainer, has an in-app settings
  page, shows an app-icon badge for unread alerts, and keeps amounts out of the notification text.
- Sign-in is never asked for again while a session is valid. Passkeys are supported when the
  identity provider offers them.

## Accessibility and performance floor

- Targets 44x44pt (28 at the very minimum); text on the Instrument ramp (14px body, a 12px floor
  the suite checks, 16px in inputs per rule 9); 200% text size supported (WCAG 1.4.4); contrast
  4.5:1.
- A cold first load stays within Core Web Vitals "good": LCP at most 2.5 s, INP at most 200 ms,
  CLS at most 0.1.
- Haptics are not possible in an iOS PWA and are not part of the contract.

## The phone standard

The rules every lifekit app keeps on a phone, with the sources behind them and the suite check
that holds each one. A rule marked "follow-up" is the target; its parts and check come later.

1. **Content clears fixed controls.** The shell measures its pinned chrome and publishes the
   insets (above). `<main>` pads its end by the bottom inset and the shell sizes a spacer after
   the page frame, `scroll-padding` reads the same values, and a page host is never capped at the screen's height on a phone. Sources: WCAG
   2.2 SC 2.4.11 and technique C43, failure F110; MDN `scroll-padding` and `env()`; WebKit
   "Designing Websites for iPhone X"; HIG Layout (safe areas). Check: the last content of a list
   page clears the tab bar and the floating action at 375, 390 and 402.
2. **Overlays sit in flow.** Install, offline and update notices render in the notice slot below
   the top bar; a toast sits above the bottom inset, the tab bar and the floating action. Nothing
   covers the chrome. A notice that is not showing costs the page nothing: each notice is its own
   child of the slot (offline banner, update prompt, install hint), an idle one is a box with no
   height, and the group gap sits only between notices that show, so with none showing the slot is
   0px high. Notices scroll with the content and never stay pinned over it. Check: notices sit below
   the top bar and above the tab bar;
   toasts sit above the tab bar and the floating action; with three idle notices the slot is 0px.
3. **Touch targets.** Every interactive element on a phone has a hit area of at least 44x44 CSS
   px. A smaller visual (a 32px chip, a `sm` button) keeps its look and gets a 44px hit area
   (`PHONE_HIT_AREA_CLASSES`, `.cmn-hit-slop`). Phone controls take the same Carbon geometry as the
   desktop (square corners, a 48px `--cmn-control-h`), which is already above the 44px minimum; the
   44px stays the floor for anything drawn smaller and never shrinks with a control's height.
   Inline text links follow WCAG 2.5.8; a link that is a row of its own takes `.cmn-link--row`
   (block padding to 44px) and a small link beside other content takes `.cmn-hit-slop`. Sources: HIG
   Buttons and Accessibility (44pt, 28pt minimum); WCAG 2.5.8 and 2.5.5; M3 48dp. A checkbox in a
   row's avatar slot, a switch, an icon-only button and a chip's × are drawn small and press at 44.
   Check: targets are at least 44 in the phone chrome, on the list page and on every golden screen
   at 390 (`e2e/phone/golden-targets.spec.ts`), and in every component story
   (`e2e/phone/component-targets.spec.ts`, which lists the few controls it exempts and why).
4. **Overflow rows.** A control row never overlaps or clips a label. Segmented controls keep to
   five segments or fewer with equal cells at least as wide as the widest label. A filter with
   counts, more than five options or two dimensions uses `lk-chip-row`; a rarely changed setting
   (sort) uses a menu. Sources: HIG Segmented controls; M3 Segmented buttons and Filter chips; WCAG
   1.4.10, 1.4.12, 1.4.4. Check: no segmented cell or chip label overflows at 375, 390 and 402, and an over-long segmented row never scrolls the page sideways.
5. **Skeletons and states.** Every async region uses `cmn-async-state` with a skeleton shaped like
   the rendered content (the `cmn-skeleton` `shape` presets), on containers only, with no
   indicator for loads under 200ms (`showDelay`, on by default) and a 400ms minimum display time
   once shown (`minDisplay`, on by default). The sweep stops under Reduce Motion. Sources: NN/g "Skeleton Screens 101"; M3
   Progress indicators; Atlassian and Carbon loading; web.dev CLS. Check: each preset's box is
   within 8px of the loaded component's; the state pattern; the layout shift of a first paint
   (see "First paint").
6. **Continuity.** Data on screen stays while it refreshes (`keepContent`, on by default); a tab return paints at
   once and revalidates; scroll restore waits for the data; tab destinations preload on idle, after
   first paint, except under Save-Data or on a metered connection (`TabPreloadStrategy`, `projects/core/README.md`),
   and a tab switch is a View Transition (`withLkViewTransitions()`, `DESIGN.md` Motion). Sources:
   RFC 5861; angular.dev service worker `dataGroups`, route preloading, `@defer`, View Transitions;
   HIG Loading. Check today: back restores scroll.
7. **Motion.** Durations and easings come from tokens (`--cmn-duration-short|medium|long`: 150,
   240 and 400ms; `--cmn-ease-standard|decelerate|accelerate`, Carbon's productive curves, and
   `--cmn-ease-expressive-*` for the sheet and the drawer, with Tailwind `duration-cmn-*` and
   `ease-cmn-*`); only transform and opacity animate;
   under Reduce Motion, movement becomes a fade or nothing (the global block in `theme.css`; a
   spinner is the one thing that keeps turning). Sources: HIG Motion; Carbon motion (`@carbon/motion`)
   tokens; WCAG 2.3.3. Check: no transform animation runs under Reduce Motion, on the skeleton
   and on a sheet.
8. **Lists and pagination.** Phone lists load continuously: an `lk-infinite-list` asks for the
   next page when its end comes within about one screen, shows skeleton rows while the page
   appends, an end marker once there is no more, and an inline retry when a page fails (a
   full-width 44px Load More where `IntersectionObserver` is missing). No page size selectors or
   Prev/Next pagers on a phone. Sources: NN/g "Infinite Scrolling Is Not for Every Website" and
   "Infinite Scrolling: When to Use It". Check: scrolling an `lk-infinite-list` to its end reaches
   the end marker with every page loaded and the last row clear of the tab bar, at 375, 390 and 402.
   - **8a. Sticky section headers.** A grouped long list (transactions by day, alerts by day or
     severity, events) pins the current group's header under the top bar while its rows scroll,
     and the next header pushes it out, as an iOS plain list does. Use `cmn-list-section`. The
     header sticks at `--cmn-sticky-top` (0px: notices scroll away) with an opaque surface fill,
     flush under the top bar. Source: UIKit `UITableView.Style.plain`. Check: the header pins flush
     under the top bar, never overlapping it, at 375, 390 and 402. The rows take Carbon's
     contained-list geometry (at least 48px, a hairline between them, a hover fill only on a
     pressable row) and the header is 14px semibold, at least 40px tall; a disclosure row keeps its
     chevron trailing on the phone, where iOS draws it, and leads with it only from `md`.
9. **Text input.** Inputs, selects and textareas are 16px below `md` (iOS zooms into a focused
   field set smaller) and 48px tall (Carbon's default control height, above the 44px touch
   target), and carry `inputmode`, `enterkeyhint` and
   `autocomplete`. Sheets size with `dvh` and keep the focused field in the visual viewport
   (follow-up). Sources: WebKit `WKWebViewIOS.mm`; MDN `inputmode`, `enterkeyhint`.
10. **Phone sizes.** The shell holds at 320, 360, 375, 390, 393, 412 and 430 wide, at 667 and 932
    tall: nothing scrolls sideways, page content keeps the 16px side gutters, the tab bar ends on
    the screen's bottom edge at 49pt (plus the inset) with every label whole, targets are at least
    44pt, and fields are 16px with `touch-action: manipulation` on the shell. Check: the sweep
    suite (`phone-sweep.spec.ts`), plus the top bar's scroll edge.
11. **Navigation.** The tab bar stays visible with five destinations or fewer and one-word labels,
    badges only for critical information; root pages have a large title that collapses on scroll.
    The bar grows with the text: at 200% root text the labels wrap within their tabs (hyphenated
    where they can be, else broken), the tabs share the bar and the bar gets taller, so no label
    is clipped and the bar never runs wider than the screen; at default text size nothing changes.
    Sources: HIG Tab bars and Toolbars, Typography and Accessibility; WCAG 1.4.4. M3 Navigation bar.
    Check: tab labels, shell by device, and at 200% text no tab label clips
    (`e2e/phone/tab-bar-large-text.spec.ts`).

Touch-sized controls in the landscape phone's and the tablet's chrome (the top bar's account menu
and search, the rail's buttons) are not promised yet: those layouts keep desktop density. The suite
reports them without failing (advisory) until a follow-up decides them.

## Status

The contract is the target. The shell reaches it step by step, and each step adds a check to the
phone conformance suite (`npm run test:phone`). CI runs it with `PHONE_CONFORMANCE=gate`, so every
check fails the build except the advisory ones; a guarantee above is only gating once its check
exists.

| Guarantee                               | Status                                                                                                                                                                                                      |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tab bar, sheets, safe areas             | Built: `cmn-drawer` sheets and phone `cmn-dialog` presentations, More is a page; the dialog stories carry VRT and behaviour specs                                                                           |
| Account on a phone                      | Built: `accountOnPhone`, `accountMenu()`, `cmn-more-page`; no suite check yet                                                                                                                               |
| Top bar title, back, actions            | Built: route data `title`, `parent`, `actions`; the suite checks the title at 320                                                                                                                           |
| Shell-owned scroll and tab state        | Built: checked by the suite's "back restores scroll"; see "Scroll and tab state"                                                                                                                            |
| Pull to refresh                         | Built: `CmnPullRefreshService`, `registerPullRefresh()`, `cmn-page` `[reload]`, the shell's gesture and indicator; unit specs and `e2e/phone/pull-refresh.spec.ts` on a real touch; no suite sweep yet      |
| One state pattern                       | Built: `cmn-async-state`; the suite checks the offline and error states at 320 and 390                                                                                                                      |
| Touch size (44pt chrome, labels, hints) | Built: `--size-touch`, `.cmn-hit-slop`, `PHONE_HIT_AREA_CLASSES`; the suite enforces 44x44 at 390x844, on the list page and on every golden screen, labels at 320, hints; landscape and tablet are advisory |
| Layout by size                          | Built: `CmnShellService` picks tab bar, rail or sidebar; the suite checks each width and device                                                                                                             |
| Appearance                              | Built: `cmn-appearance-settings` in Settings, palette entries, synced through `AppearanceService`                                                                                                           |
| Overlays                                | Built: the notice slot, the toast stack over `--cmn-overlay-inset-bottom`; the suite checks notices sit between the top bar and the tab bar, and toasts above the tab bar and floating action               |
| Content insets                          | Built: measured `--cmn-content-inset-*`; the suite checks the last content clears the tab bar, whatever the page composition                                                                                |
| Long lists (filter, chips, sections)    | Built: `cmn-filter-bar`, `lk-chip-row`, `cmn-list-section`; the suite checks labels and headers                                                                                                             |
| Phone sizes and zoom                    | Built: edge-to-edge 49pt tab bar, 44pt scroll-edge top bar, viewport standard, `touch-action`; the suite sweeps seven widths at two heights                                                                 |
| Text input (16px, 48px)                 | Built: every `cmn-*` field below md; `dvh` sheets and visual viewport are a follow-up                                                                                                                       |
| Skeletons and motion                    | Built: `cmn-skeleton` presets (parts and pages), `cmn-async-state` calm loading, `accountPending` shell, motion tokens; the suite checks preset geometry, first-paint layout shift and Reduce Motion        |
| Continuity and paging                   | Built: `lk-infinite-list`, `TabPreloadStrategy` (idle tab preload, skipped under Save-Data or metered), `keepContent`; the suite checks the end of a continuous list                                        |
