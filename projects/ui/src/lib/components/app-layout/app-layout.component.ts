import {Location} from '@angular/common';
import {
  ApplicationRef,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed, toSignal} from '@angular/core/rxjs-interop';
import {createUrlTreeFromSnapshot, NavigationEnd, Router} from '@angular/router';
import {type ThemeMode} from '@lifekit-hq/core/preferences';
import {AppUpdateService} from '@lifekit-hq/core/pwa';
import {filter, map} from 'rxjs';

import {isOutputObserved} from '../../chart-click/output-observed';
import {AppearanceService} from '../../services/appearance/appearance.service';
import {CmnDialogService} from '../../services/dialog/dialog.service';
import {CmnDrawerService} from '../../services/drawer/drawer.service';
import {CmnPageActionsService} from '../../services/page-actions/page-actions.service';
import {PresetService} from '../../services/preset/preset.service';
import {CmnPullRefreshService} from '../../services/pull-refresh/pull-refresh.service';
import {CmnShellService} from '../../services/shell/shell.service';
import {ThemeService} from '../../services/theme/theme.service';
import {CMN_APP_VERSION} from '../../tokens/app-version';
import {prefersReducedMotion} from '../../tokens/motion';
import {CMN_OVERLAY_INSET_BOTTOM} from '../../tokens/overlay-inset';
import {type AccountIdentity} from '../account-avatar/account-avatar.component';
import {BottomTabBarComponent} from '../bottom-tab-bar/bottom-tab-bar.component';
import {CommandPaletteComponent} from '../command-palette/command-palette.component';
import {
  type CommandPaletteItem,
  type PaletteResult,
} from '../command-palette/command-palette-item.model';
import {CmnDialogBareContainerComponent} from '../dialog/dialog-bare-container.component';
import {type MenuItem} from '../menu/menu.component';
import {isRouteMenuItem} from '../menu/route-menu-item';
import {type NavItem, SidebarNavComponent} from '../sidebar-nav/sidebar-nav.component';
import {TopBarComponent, type TopBarLargeTitle} from '../top-bar/top-bar.component';
import {ACCOUNT_SIGN_OUT_ID} from './account-menu';
import {defineAppChromeElements} from './app-chrome-elements';
import {AppLayoutContext} from './app-layout-context';
import {stackNotices} from './notice-stack';
import {
  type BackTarget,
  leafRoute,
  type PageAction,
  type PageChromeData,
  readPageChrome,
  resolveBack,
} from './page-chrome';
import {PageFrameService} from './page-frame';
import {overflowNavItems, phoneTabItems} from './phone-tabs';
import {PullRefresh} from './pull-refresh';
import {PullRefreshIndicatorComponent} from './pull-refresh-indicator.component';
import {fadeRouteChanges} from './route-fade';
import {matchTab, ShellNavigationService} from './shell-navigation.service';

export {type NavItem} from '../sidebar-nav/sidebar-nav.component';
export * from './account-menu';
export * from './app-layout-context';
export * from './page-chrome';
export {PageFrameService} from './page-frame';
export {LAST_TAB_STORAGE_KEY} from './shell-navigation.service';

/**
 * Palette action id the layout handles itself: flips light and dark and pins the result.
 *
 * @deprecated A toggle can never go back to System. Offer `APPEARANCE_PALETTE_ITEMS` instead; this id
 * is still handled so existing palettes keep working.
 */
export const PALETTE_THEME_ACTION = '_theme';

/** Palette action ids the layout handles itself: set the appearance mode, System included. */
export const PALETTE_APPEARANCE_ACTIONS = {
  system: '_theme:system',
  light: '_theme:light',
  dark: '_theme:dark',
} as const;

/**
 * The standard palette entries for appearance: "Appearance: System", "Light" and "Dark". Spread them
 * into `paletteItems`; the layout applies the choice through `AppearanceService`, so the cache and
 * the account are written together (see `docs/APP-SHELL-STANDARD.md`).
 */
export const APPEARANCE_PALETTE_ITEMS: readonly CommandPaletteItem[] = [
  {
    id: PALETTE_APPEARANCE_ACTIONS.system,
    label: 'Appearance: System',
    icon: 'Monitor',
    group: 'Actions',
  },
  {id: PALETTE_APPEARANCE_ACTIONS.light, label: 'Appearance: Light', icon: 'Sun', group: 'Actions'},
  {id: PALETTE_APPEARANCE_ACTIONS.dark, label: 'Appearance: Dark', icon: 'Moon', group: 'Actions'},
];

const APPEARANCE_MODE_BY_ACTION: Readonly<Record<string, ThemeMode>> = {
  [PALETTE_APPEARANCE_ACTIONS.system]: 'system',
  [PALETTE_APPEARANCE_ACTIONS.light]: 'light',
  [PALETTE_APPEARANCE_ACTIONS.dark]: 'dark',
};

/** One of the PWA notices `cmn-app-layout` renders for `pwaNotices`. */
export type PwaNotice = 'update' | 'offline' | 'install';

const PALETTE_PAGES_GROUP = 'Pages';
const PALETTE_ACTIONS_GROUP = 'Actions';
const PALETTE_FALLBACK_ICON = 'Settings2';
const PALETTE_SIGN_OUT_ICON = 'LogOut';

const ALL_PWA_NOTICES: readonly PwaNotice[] = ['update', 'offline', 'install'];

/** Where the account lives on a phone: the More page, or the top bar's avatar menu. */
export type AccountOnPhone = 'more' | 'avatar';

/**
 * The signed-in account shown as the top bar avatar and its menu. `name`, `email` and
 * `pictureUrl` put an identity header at the top of the menu (and on the More page); an app that
 * passes only `label` and `menuItems` keeps the menu as it was. Build `menuItems` with
 * `accountMenu()`.
 */
export interface AppLayoutAccount extends AccountIdentity {
  /** Avatar text: initials, a name, or an email; the top bar reduces it to initials. */
  label: string;
  menuItems: MenuItem[];
}

/**
 * The large title of a page without a template: it lines up with `cmn-page`'s frame
 * box, and the page's own top padding spaces it. A `cmn-page` draws its own title instead (see
 * `PageFrameService`), so its gutter and the gap under the title have one owner.
 */
const LARGE_TITLE_BOX_CLASSES =
  'mx-auto w-full max-w-[1200px] shrink-0 px-cmn-4 pt-cmn-4 md:px-cmn-8 md:pt-cmn-8';

/** Only the phone shell shows the tab bar; the other shells show the sidebar or its rail. */
const PHONE_ONLY_CLASSES = 'hidden';

/** Phone overlay: in the phone shell the bars sit over main instead of in flow. */
const OVERLAY_TOP_BAR_CLASSES = 'absolute inset-x-0 top-0 z-30';
const OVERLAY_TAB_BAR_CLASSES = 'absolute inset-x-0 bottom-0 z-30';
/**
 * Notices (install hint, offline banner, update prompt) sit at the top of main, in flow below the
 * top bar, and scroll away with the content: a notice that stayed pinned would cover the page
 * (the install hint sat over a page's first heading on a phone).
 *
 * They sit in the page frame's box (the 1200px cap, inset by the page gutter), so a notice starts
 * on the page's one left edge rather than running edge to edge (PHONE-CONTRACT.md) and a group gap
 * separates notices that are showing.
 */
const NOTICES_BASE_CLASSES =
  'mx-auto flex w-full max-w-[1200px] shrink-0 flex-col ' +
  'px-cmn-page-gutter empty:hidden ' +
  // The gap sits on a notice that has another showing above it (see `stackNotices`), not on the
  // column: a notice that is not showing is a box with no height and must cost the page nothing.
  '[&>[data-cmn-notice-stacked]]:mt-cmn-group-gap';
/**
 * Overscroll stops at main: it never chains to the browser (its own pull-to-refresh, page bounce).
 * A tab root that registers a reload gets the shell's pull to refresh in its place
 * (`CmnPullRefreshService`). Main takes keyboard focus so a page with nothing focusable in it still
 * scrolls from the keyboard.
 */
const MAIN_BASE_CLASSES =
  'flex-1 overflow-y-auto overscroll-y-contain ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus';
/**
 * Main follows a pull with no transition and settles back or holds on the expressive curve, as a
 * sheet does; Reduce Motion never moves it at all (see `PullRefresh`).
 */
const MAIN_PULL_SETTLE_CLASSES =
  ' transition-transform duration-cmn-medium ease-cmn-expressive-decelerate motion-reduce:transition-none';
/**
 * Clears the top bar by its measured cover (`--cmn-content-inset-top`). Scrolling an element into
 * view also clears anything pinned (`--cmn-sticky-top`, 0 while notices scroll with the content).
 */
const MAIN_OVERLAY_TOP_CLASSES =
  'pt-[var(--cmn-content-inset-top,0px)] ' +
  'scroll-pt-[calc(var(--cmn-content-inset-top,0px)+var(--cmn-sticky-top,0px))]';
/**
 * Clears the floating tab bar and floating action by their measured cover
 * (`--cmn-content-inset-bottom`). The padding follows the content frame and the spacer after it
 * (see `publishContentInsets`), so the last row clears the bar whatever the page is made of.
 */
const MAIN_OVERLAY_BOTTOM_CLASSES =
  'pb-[var(--cmn-content-inset-bottom,0px)] scroll-pb-[var(--cmn-content-inset-bottom,0px)]';
/**
 * A `cmn-page fill` anywhere in main marks itself `data-cmn-fill`. While one is showing
 * the page frame is a column that is exactly what main has left below the title and notices, and
 * whatever the route renders into it (the page's own host element) takes all of it, so a page
 * needs no height classes of its own: its `fill` page and a scrolling child
 * (`cmn-page-scroll`) are the only things that size. Non-fill pages keep the frame as it was.
 */
// Spelled out in full: Tailwind finds classes by scanning for whole class names.
const PAGE_FRAME_FILL_CLASSES =
  'has-[[data-cmn-fill]]:flex has-[[data-cmn-fill]]:flex-col ' +
  'has-[[data-cmn-fill]]:[&>:not(router-outlet)]:min-h-0 ' +
  'has-[[data-cmn-fill]]:[&>:not(router-outlet)]:flex-1';
/** The phone overlay's page frame: it fills what is left of main below the title and notices. */
const PAGE_FRAME_OVERLAY_CLASSES = `flow-root h-[calc(100%-var(--cmn-page-above,0px))] ${PAGE_FRAME_FILL_CLASSES}`;
/**
 * Outside the overlay the frame does not exist as a box (`contents`): page hosts size against main
 * itself. With a fill page it becomes that box, and main becomes a column so the title and notices
 * keep their height and the frame takes the rest: main does not scroll at any width.
 */
const PAGE_FRAME_PLAIN_CLASSES = `contents has-[[data-cmn-fill]]:min-h-0 has-[[data-cmn-fill]]:flex-1 ${PAGE_FRAME_FILL_CLASSES}`;
const MAIN_FILL_CLASSES = 'has-[[data-cmn-fill]]:flex has-[[data-cmn-fill]]:flex-col';
/** What sits above the page frame in main (large title, notices): the frame is that much shorter. */
const PAGE_ABOVE_PROPERTY = '--cmn-page-above';
/** Breathing room between the last row and the bar or floating action it scrolls clear of. */
const INSET_BREATHING_PX = 8;

/**
 * The CSS custom properties the shell publishes on main (its scroll container), in px. 0 outside
 * the phone overlay, where nothing covers main. Pages read them through `var()` with a 0px fallback.
 */
export const CMN_CONTENT_INSET_PROPERTIES = {
  /** How far the top bar covers main's top edge. */
  top: '--cmn-content-inset-top',
  /** How far the tab bar and the floating action (plus breathing room) cover main's bottom edge. */
  bottom: '--cmn-content-inset-bottom',
  /** Where a content sticky header sticks, below main's top padding: 0, as the notices scroll away. */
  sticky: '--cmn-sticky-top',
} as const;

@Component({
  selector: 'cmn-app-layout',
  imports: [
    BottomTabBarComponent,
    PullRefreshIndicatorComponent,
    SidebarNavComponent,
    TopBarComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ShellNavigationService, PageFrameService, AppLayoutContext],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {'(window:keydown)': 'onWindowKeydown($event)'},
  template: `
    <!-- Sized by CSS alone, no script measures or sets its height. Pinned with fixed/inset-0, not
         viewport units: h-screen/h-dvh overshoot the real viewport in iOS home-screen apps, which
         scrolls the document -->
    <!-- touch-manipulation: a double tap never zooms the page -->
    <div class="fixed inset-0 flex touch-manipulation bg-surface-bg">
      <!-- The sidebar, or its rail, outside the phone shell; the phone shell has the bottom tab bar -->
      <cmn-sidebar-nav
        [items]="navItems()"
        [activeRoute]="effectiveActiveRoute()"
        [versionLabel]="effectiveVersionLabel()"
        [versionDot]="versionDot()"
        [versionClickable]="versionClickable()"
        [brand]="brand()"
        [rail]="shellMode() === 'rail'"
        [search]="titleInBar()"
        [class]="sidebarClasses()"
        (navClick)="onSidebarClick($event)"
        (searchClick)="onSearchClick()"
        (collapsedChange)="collapsedChange.emit($event)"
        (versionClick)="versionClick.emit()"
      />
      <div class="relative flex min-h-0 min-w-0 flex-1 flex-col">
        <cmn-top-bar
          [class]="overlay() ? overlayTopBarClasses : ''"
          [overlay]="overlay()"
          [title]="barTitle()"
          [showBack]="back() !== null"
          [actions]="pageActions()"
          [largeTitle]="largeTitleMode()"
          [scrolled]="scrolled()"
          [isDark]="isDark()"
          [showThemeToggle]="showThemeToggle()"
          [avatarLabel]="effectiveAvatarLabel()"
          [avatarMenuItems]="effectiveAvatarMenuItems()"
          [avatarIdentity]="account()"
          [showAvatar]="showAvatar()"
          [showSearch]="!titleInBar()"
          [avatarPending]="accountPending() && account() === undefined"
          (searchClick)="onSearchClick()"
          (themeToggle)="onThemeToggle()"
          (avatarMenuSelect)="onAvatarMenuSelect($event)"
          (backClick)="onBack()"
          (actionClick)="onPageAction($event)"
        />
        <!-- Pull to refresh: the chip sits under the bar in the gap the pulled main opens -->
        <cmn-pull-refresh-indicator
          [style.top.px]="pullTop()"
          [progress]="pull.progress()"
          [refreshing]="pull.phase() === 'refreshing'"
          [offset]="pull.offset()"
          [dragging]="pull.dragging()"
          [hidden]="pull.phase() === 'idle'"
          class="absolute inset-x-0 z-20"
        />
        <span class="sr-only" role="status">{{
          pull.phase() === 'refreshing' ? 'Refreshing' : ''
        }}</span>
        <!-- In the phone overlay main carries the measured content insets as custom properties -->
        <main
          #main
          [class]="mainClass()"
          [style.transform]="pull.transform()"
          [style.--cmn-fab-clearance.px]="fabClearance()"
          tabindex="0"
        >
          <!-- The page's large title, declared in route data; shrinks into the top bar on scroll -->
          @if (shellTitle(); as text) {
            <div [class]="largeTitleBoxClasses">
              <h1
                #largeTitle
                class="font-headline text-cmn-3xl break-words font-semibold text-text-primary"
              >
                {{ text }}
              </h1>
            </div>
          }
          <div #notices [class]="noticesClasses" data-cmn-notices>
            @if (showsNotice('update')) {
              <lk-update-prompt
                [ready]="updateReady()"
                (lk-update-prompt-reload)="onUpdateReload()"
              />
            }
            @if (showsNotice('offline')) {
              <lk-offline-banner />
            }
            @if (showsNotice('install')) {
              <lk-install-hint />
            }
            <ng-content select="[cmnAppLayoutNotice]" />
          </div>
          <!-- The frame page hosts size against; whatever overflows it gets a spacer in the overlay -->
          <div #page [class]="pageFrameClass()"><ng-content /></div>
          <div #pageOverflow aria-hidden="true"></div>
        </main>
        <!-- Hidden while a bottom sheet is open; the slot's own element keeps its fixed position -->
        <div #fab [class]="sheetOpen() ? 'hidden' : 'contents'">
          <ng-content select="[cmnAppLayoutFab]" />
        </div>
        <cmn-bottom-tab-bar
          [items]="phoneTabs()"
          [more]="phoneMore()"
          [activeRoute]="phoneActiveRoute()"
          [floating]="overlay()"
          [class]="tabBarClasses()"
          (navClick)="onTabClick($event)"
        />
      </div>
    </div>
  `,
})
export class AppLayoutComponent {
  private readonly router = inject(Router);
  private readonly appRef = inject(ApplicationRef);
  private readonly dialog = inject(CmnDialogService);
  private readonly themeService = inject(ThemeService);
  private readonly appearance = inject(AppearanceService);
  private readonly location = inject(Location);
  private readonly pageActionsService = inject(CmnPageActionsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly shell = inject(ShellNavigationService);
  private readonly shellService = inject(CmnShellService);
  private readonly pageFrame = inject(PageFrameService);
  private readonly pullRefresh = inject(CmnPullRefreshService);
  private readonly sheets = inject(CmnDrawerService);
  private readonly injector = inject(Injector);
  private readonly context = inject(AppLayoutContext);
  private readonly appVersion = inject(CMN_APP_VERSION, {optional: true}) ?? '';

  /** The account is set to live on the More page (the phone shell's default) and there is one to show. */
  private readonly accountOnMore = computed<boolean>(
    () =>
      (this.accountOnPhone() ?? 'more') === 'more' &&
      this.moreRoute() !== '' &&
      (this.account() !== undefined || this.accountPending())
  );
  private paletteOpen = false;

  /** The notices `pwaNotices` asks for. */
  private readonly noticeSet = computed<ReadonlySet<PwaNotice>>(() => {
    const wanted = this.pwaNotices();
    if (wanted === false) {
      return new Set();
    }
    return new Set(wanted === true ? ALL_PWA_NOTICES : wanted);
  });

  /** `AppUpdateService`, once the update prompt is asked for and the app has a service worker. */
  private readonly updates = computed<AppUpdateService | undefined>(() => {
    if (!this.noticeSet().has('update')) {
      return undefined;
    }
    try {
      return this.injector.get(AppUpdateService);
    } catch {
      return undefined;
    }
  });

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly topBarRef = viewChild.required(TopBarComponent, {read: ElementRef});
  private readonly tabBarRef = viewChild.required(BottomTabBarComponent, {read: ElementRef});
  private readonly noticesRef = viewChild.required<ElementRef<HTMLElement>>('notices');
  private readonly fabRef = viewChild.required<ElementRef<HTMLElement>>('fab');
  private readonly pageRef = viewChild.required<ElementRef<HTMLElement>>('page');
  private readonly pageOverflowRef = viewChild.required<ElementRef<HTMLElement>>('pageOverflow');
  private readonly largeTitleRef = viewChild<ElementRef<HTMLElement>>('largeTitle');
  /** The large title on screen: the page template's, or the shell's own. */
  private readonly titleElement = computed<HTMLElement | undefined>(
    () => this.pageFrame.titleElement() ?? this.largeTitleRef()?.nativeElement
  );
  /** The large title has scrolled under the top bar; set by an IntersectionObserver only. */
  private readonly largeTitleScrolledAway = signal(false);

  private readonly routerUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(event => event.urlAfterRedirects)
    ),
    {initialValue: this.router.url}
  );
  /** The page being shown (deepest primary route), whose data declares the chrome. */
  private readonly page = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map(() => leafRoute(this.router.routerState.snapshot.root))
    ),
    {initialValue: leafRoute(this.router.routerState.snapshot.root)}
  );
  private readonly theme = toSignal(this.themeService.activeTheme$, {initialValue: 'light'});
  /** Nav items that are not phone tabs: they live behind the More page. */
  private readonly overflowItems = computed<NavItem[]>(() =>
    overflowNavItems(this.navItems(), this.tabRoutes())
  );

  /** The screen on show is a destination itself (a tab or the More page), not something opened from one. */
  private readonly tabRoot = computed<boolean>(() => {
    const path = this.routerUrl().split(/[?#]/, 1)[0];
    return (
      path === this.moreRoute() ||
      this.navItems().some(
        item => item.route === path || (item.childrenAreRoot && path.startsWith(`${item.route}/`))
      )
    );
  });

  private readonly hasTabBar = computed<boolean>(
    () => this.navItems().length > 0 || this.moreRoute() !== ''
  );

  /** Every route the shell treats as a destination: the nav items and the More page. */
  private readonly destinations = computed<string[]>(() => {
    const more = this.moreRoute();
    const routes = this.navItems().map(({route}) => route);
    return more ? [...routes, more] : routes;
  });

  public readonly navItems = input<NavItem[]>([]);
  /**
   * Route (from `navItems`) shown as active. Left unset, the layout derives it from the router's
   * current URL; set it only to override that.
   */
  public readonly activeRoute = input<string | undefined>(undefined);
  /** Top-bar title for pages that declare none in route data (`data.title` takes precedence). */
  public readonly title = input<string>('');
  /**
   * Renders the top bar's light/dark toggle (both desktop and phone). Off by default: the toggle can
   * only flip between light and dark and pin the result, so it can never go back to System. The
   * override lives in Settings (`cmn-appearance-settings`) and in the palette
   * (`APPEARANCE_PALETTE_ITEMS`).
   */
  public readonly showThemeToggle = input<boolean>(false);
  /**
   * The signed-in account; takes precedence over `avatarLabel` and `avatarMenuItems`. A menu item
   * whose id is an absolute path (the Settings item `accountMenu()` builds) is navigated by the
   * layout itself; `avatarMenuSelect` still reports every selection, so an app handles only
   * Sign out (`ACCOUNT_SIGN_OUT_ID`) and its own extras.
   */
  public readonly account = input<AppLayoutAccount | undefined>(undefined);
  /**
   * Where the account lives in the phone shell. `more`: on the More page (`cmn-more-page`), and
   * the top bar drops its avatar; `avatar`: the avatar and its menu stay in the top bar. Left
   * unset it is `more` when `moreRoute` is set, and `avatar` otherwise: with no More page, or no
   * `account` for it to show (the deprecated `avatarLabel` / `avatarMenuItems` only reach the
   * avatar menu), there is nowhere else to reach the account, so `more` also keeps the avatar.
   * Outside the phone shell the avatar always shows.
   */
  public readonly accountOnPhone = input<AccountOnPhone | undefined>(undefined);
  /**
   * The session has not resolved yet, so `account` is not known. The shell still draws, in full,
   * and the account's place is held: a placeholder disc in the top bar, and no avatar at all in the
   * phone shell when the account lives on the More page, so nothing moves when `account` arrives.
   * Gate the page content on the session, never this shell (`docs/PHONE-CONTRACT.md`, "First
   * paint"). Left `false`, a missing `account` reads as "no account", as before.
   */
  public readonly accountPending = input<boolean>(false);
  /** @deprecated Goes once both apps pass `account`; `account` takes precedence. */
  public readonly avatarLabel = input<string>('');
  /** @deprecated Goes once both apps pass `account`; `account` takes precedence. */
  public readonly avatarMenuItems = input<MenuItem[]>([]);
  /**
   * Entries for the command palette, which the layout owns: the search button and Cmd/Ctrl-K
   * open it, choosing a page entry navigates there, and the built-in appearance actions
   * (`APPEARANCE_PALETTE_ITEMS`) set System, Light or Dark.
   */
  public readonly paletteItems = input<CommandPaletteItem[] | undefined>(undefined);
  /**
   * Left unset, the palette lists the app's pages: every nav item, the account menu's route items
   * (Settings), the appearance actions (`APPEARANCE_PALETTE_ITEMS`) and Sign out when the account
   * menu has it. Set, it is the whole list, as before.
   */
  public readonly paletteExtras = input<CommandPaletteItem[]>([]);
  /**
   * Renders the PWA notices in the notices slot, in this order: `update` (the prompt that reloads
   * into a downloaded version; the layout owns `AppUpdateService`), `offline` (the banner) and
   * `install` (the home-screen hint). `true` is all three, an array picks some. `update` is inert
   * until the app provides the service worker (`provideLifekitServiceWorker`).
   */
  public readonly pwaNotices = input<boolean | readonly PwaNotice[]>(false);
  /** The sidebar footer's version. Left unset it is the one `provideAppVersion` gave. */
  public readonly versionLabel = input<string | undefined>(undefined);
  /** Marks the sidebar's version footer with a dot, e.g. while there is something new to read. */
  public readonly versionDot = input<boolean>(false);
  /** Product name shown in the sidebar header; defaults to "Lifekit". */
  public readonly brand = input<string>('Lifekit');
  /**
   * Routes (from `navItems`) shown as bottom tabs in the phone shell, in this order, at
   * most four. Empty means the first four nav items. Every other nav item is reached from the
   * More page (`moreRoute`).
   */
  public readonly tabRoutes = input<string[]>([]);
  /**
   * The route of the app's own More page. Set, the phone tab bar ends in a "More" tab that opens
   * it like any other tab: a page the app fills (the nav items past the tabs, account items,
   * anything else), with its title and back declared in route data like every page. The tab is
   * active on this route and on any nav item that is not a tab; a dot marks it while one of
   * those items has a badge. Left empty there is no More tab, so nav items past the tabs are not
   * reachable on a phone. The phone shell only: the sidebar never lists it.
   */
  public readonly moreRoute = input<string>('');
  /**
   * Opt-in edge-to-edge phone layout, for PWAs that draw under the status bar: in the phone shell the top
   * bar and a floating tab bar sit translucent over main, which scrolls under both and is padded
   * (including safe-area insets) so nothing is hidden at rest. Only the phone shell (see
   * `CmnShellService`) takes the overlay; the rail and the sidebar are unchanged.
   */
  public readonly phoneOverlay = input<boolean>(false);
  /**
   * Height in px that a consumer's floating action button (e.g. a chat launcher) occupies above
   * the tab bar, including its own gap to the bar. With `phoneOverlay`, main reserves this much
   * extra space at the bottom so the last row scrolls clear of the button instead of under it.
   * 0 (default) reserves nothing; it has no effect outside the phone shell or without `phoneOverlay`,
   * where the button is expected not to overlap content. Project the button into the
   * `[cmnAppLayoutFab]` slot and the layout hides it while a bottom sheet is open. Banners
   * project into `[cmnAppLayoutNotice]`: they render in flow below the top bar, never over it.
   */
  public readonly floatingActionClearance = input<number>(0);
  /**
   * The PC shell option: in the full sidebar shell (840px and up) the page title is the top bar's
   * heading and the page draws none, so content starts right under the bar, and search moves from
   * the bar into the sidebar. The phone tab bar and the rail (600 to 839px) keep the large title
   * and the bar's search, and so does every app that leaves this off.
   */
  public readonly desktopTitleBar = input(false, {transform: booleanAttribute});

  /**
   * A nav item was pressed. A notification for the sidebar, which leaves navigating to the app;
   * on the phone tab bar the shell also navigates (the tab's last screen, or its root on a
   * re-tap), so an app must not navigate on this event itself or it fights the shell.
   */
  public readonly navClick = output<NavItem>();
  public readonly collapsedChange = output<boolean>();
  /** The sidebar's version footer was pressed. Binding it makes the footer a button; unbound it stays static text. */
  public readonly versionClick = output<void>();
  public readonly searchClick = output<void>();
  public readonly themeToggle = output<void>();
  public readonly avatarMenuSelect = output<MenuItem>();
  /**
   * The user chose Sign out: the account menu's item (`ACCOUNT_SIGN_OUT_ID`), the More page's row
   * or the palette's entry. The app ends the session; `avatarMenuSelect` and `paletteAction` still
   * report it too, so existing handlers keep working, but they no longer need to test for it.
   */
  public readonly signOut = output<void>();
  /** A palette action entry was chosen (the built-in theme toggle is handled by the layout). */
  public readonly paletteAction = output<string>();
  /**
   * A top-bar action the page declared in `data.actions` was pressed (also delivered to the page
   * through `CmnPageActionsService`).
   */
  public readonly pageAction = output<string>();

  public readonly phoneTabs = computed<NavItem[]>(() =>
    phoneTabItems(this.navItems(), this.tabRoutes())
  );

  /** The More tab, or undefined when the app declares no More page. */
  public readonly phoneMore = computed<NavItem | undefined>(() => {
    const route = this.moreRoute();
    if (!route) {
      return undefined;
    }
    const overflow = this.overflowItems();
    // The account lives on the More page, so an account item that wears a dot (What's new, unread)
    // puts one on the tab: it is the only door to it.
    const accountDot =
      this.accountOnMore() && this.effectiveAvatarMenuItems().some(item => item.dot);
    return {
      label: 'More',
      icon: 'Ellipsis',
      route,
      badge: () =>
        overflow.reduce((total, item) => total + (item.badge?.() ?? 0), 0) + (accountDot ? 1 : 0),
    };
  });

  public readonly mainClass = computed<string>(() => {
    const base = this.overlay()
      ? `${MAIN_BASE_CLASSES} ${MAIN_OVERLAY_TOP_CLASSES} ${MAIN_OVERLAY_BOTTOM_CLASSES}`
      : `${MAIN_BASE_CLASSES} ${MAIN_FILL_CLASSES}`;
    return this.pull.dragging() ? base : base + MAIN_PULL_SETTLE_CLASSES;
  });

  /** The sidebar footer's version: the input, else the app's `provideAppVersion`. */
  protected readonly effectiveVersionLabel = computed<string>(
    () => this.versionLabel() ?? this.appVersion
  );

  protected readonly updateReady = computed<boolean>(() => this.updates()?.updateReady() ?? false);

  /** The palette's entries: the app's own list, else the standard one derived from the shell. */
  protected readonly effectivePaletteItems = computed<CommandPaletteItem[]>(() => {
    const explicit = this.paletteItems();
    if (explicit) {
      return explicit;
    }
    const menu = this.effectiveAvatarMenuItems();
    return [
      ...this.navItems().map(item => ({
        id: item.route,
        label: item.label,
        icon: item.icon,
        group: PALETTE_PAGES_GROUP,
      })),
      ...menu
        .filter(item => isRouteMenuItem(item) && !item.disabled)
        .map(item => ({
          id: item.id,
          label: item.label,
          icon: item.icon ?? PALETTE_FALLBACK_ICON,
          group: PALETTE_PAGES_GROUP,
        })),
      ...APPEARANCE_PALETTE_ITEMS,
      ...menu
        .filter(item => item.id === ACCOUNT_SIGN_OUT_ID)
        .map(item => ({
          id: item.id,
          label: item.label,
          icon: item.icon ?? PALETTE_SIGN_OUT_ICON,
          group: PALETTE_ACTIONS_GROUP,
        })),
      ...this.paletteExtras(),
    ];
  });

  /** The shell this window and device call for: tab bar, rail or sidebar. */
  protected readonly shellMode = this.shellService.mode;

  /** The PC title-bar option is on and the full sidebar is showing. */
  protected readonly titleInBar = computed<boolean>(
    () => this.desktopTitleBar() && this.shellMode() === 'sidebar'
  );

  /** The phone overlay applies: opted in, and the phone shell is showing. */
  protected readonly overlay = computed<boolean>(
    () => this.phoneOverlay() && this.shellService.isPhone()
  );

  protected readonly pageFrameClass = computed<string>(() =>
    this.overlay() ? PAGE_FRAME_OVERLAY_CLASSES : PAGE_FRAME_PLAIN_CLASSES
  );

  /** What the current page declares in route data, or null when it declares nothing. */
  protected readonly chrome = computed<PageChromeData | null>(() =>
    readPageChrome(this.page().data)
  );

  protected readonly back = computed<BackTarget>(() =>
    resolveBack(this.chrome(), {
      isTabRoot: this.tabRoot(),
      hasHistory: !!this.router.lastSuccessfulNavigation()?.previousNavigation,
    })
  );

  /** The page's large title: the one its route declares, else the one its `cmn-page` declares. */
  protected readonly largeTitle = computed<string>(
    () => this.chrome()?.title || this.pageFrame.declaredTitle()
  );

  /** The title the shell draws itself: none while a page template draws its own. */
  protected readonly shellTitle = computed<string>(() =>
    this.pageFrame.pageOwnsTitle() || this.titleInBar() ? '' : (this.chrome()?.title ?? '')
  );

  protected readonly barTitle = computed<string>(() => this.largeTitle() || this.title());

  protected readonly largeTitleMode = computed<TopBarLargeTitle>(() => {
    if (!this.largeTitle() || this.titleInBar()) {
      return 'none';
    }
    return this.largeTitleScrolledAway() ? 'collapsed' : 'visible';
  });

  protected readonly pageActions = computed<PageAction[]>(() => this.chrome()?.actions ?? []);

  protected readonly isDark = computed<boolean>(() => this.theme() === 'dark');

  protected readonly effectiveActiveRoute = computed<string>(() => {
    const explicit = this.activeRoute();
    if (explicit !== undefined) {
      return explicit;
    }
    return matchTab(this.routerUrl(), this.destinations());
  });

  /** What the tab bar highlights: a nav item behind the More page lights the More tab. */
  protected readonly phoneActiveRoute = computed<string>(() => {
    const active = this.effectiveActiveRoute();
    const more = this.moreRoute();
    return more && this.overflowItems().some(item => item.route === active) ? more : active;
  });

  protected readonly effectiveAvatarLabel = computed<string>(
    () => this.account()?.label ?? this.avatarLabel()
  );

  protected readonly effectiveAvatarMenuItems = computed<MenuItem[]>(
    () => this.account()?.menuItems ?? this.avatarMenuItems()
  );

  /** The phone shell shows the account on the More page, so the top bar leaves its avatar out. */
  protected readonly showAvatar = computed<boolean>(
    () => !(this.accountOnMore() && this.shellService.isPhone())
  );

  protected readonly fabClearance = computed<number | null>(() => {
    const clearance = this.floatingActionClearance();
    return this.overlay() && this.hasTabBar() && clearance > 0 ? clearance : null;
  });

  protected readonly sidebarClasses = computed<string>(() =>
    this.shellService.isPhone() ? PHONE_ONLY_CLASSES : 'block'
  );

  protected readonly tabBarClasses = computed<string>(() => {
    if (!this.shellService.isPhone()) {
      return PHONE_ONLY_CLASSES;
    }
    return this.overlay() ? OVERLAY_TAB_BAR_CLASSES : '';
  });

  protected readonly noticesClasses = NOTICES_BASE_CLASSES;

  /** Content has scrolled under the top bar (main is off its top edge). */
  protected readonly scrolled = signal(false);

  /** Where (px, from the top of the shell column) the bar ends and the pull's indicator starts. */
  protected readonly pullTop = signal(0);

  /**
   * Pull to refresh runs on a tab root that has registered a reload (`CmnPullRefreshService`) and
   * has no sheet over it. The gesture listens only then, so every other screen keeps a plain,
   * passive scroller.
   */
  protected readonly pullEnabled = computed<boolean>(
    () => this.tabRoot() && this.pullRefresh.available() && !this.sheetOpen()
  );

  /** The gesture and its indicator are the shell's; the reload is the page's. */
  protected readonly pull = new PullRefresh({
    enabled: () => this.pullEnabled(),
    refresh: () => this.pullRefresh.refresh(),
    reduceMotion: () => prefersReducedMotion(this.document.defaultView),
    engaged: () => {
      const bar = this.topBarRef().nativeElement as HTMLElement;
      this.pullTop.set(bar.offsetTop + bar.offsetHeight);
    },
  });

  protected readonly sheetOpen = this.sheets.sheetOpen;

  protected readonly largeTitleBoxClasses = LARGE_TITLE_BOX_CLASSES;
  protected readonly overlayTopBarClasses = OVERLAY_TOP_BAR_CLASSES;
  protected readonly overlayTabBarClasses = OVERLAY_TAB_BAR_CLASSES;

  constructor() {
    // The shell puts the design preset in effect (the stored choice, else Warm) whatever the app
    // configures; the Design control and `data-preset` need nothing from the app.
    inject(PresetService);
    this.pageFrame.connect(
      () => this.chrome()?.title ?? '',
      () => this.titleInBar()
    );
    this.shell.connect({
      scroller: () => this.main().nativeElement,
      tabs: () => this.destinations(),
      activeTab: () => this.effectiveActiveRoute(),
    });
    this.context.connect({
      navItems: this.navItems,
      tabRoutes: this.tabRoutes,
      account: this.account,
      versionLabel: this.effectiveVersionLabel,
      signOut: () => this.signOut.emit(),
    });
    effect(() => {
      if (this.noticeSet().size > 0) {
        defineAppChromeElements();
      }
    });
    this.flushOnNavigationEnd();
    this.publishContentInsets();
    fadeRouteChanges(this.router, () => this.main().nativeElement, this.destroyRef);
    effect(onCleanup => onCleanup(stackNotices(this.noticesRef().nativeElement)));
    effect(onCleanup => {
      if (this.pullEnabled()) {
        onCleanup(this.pull.attach(this.main().nativeElement));
      }
    });
    effect(onCleanup => {
      const main = this.main().nativeElement;
      const update = (): void => this.scrolled.set(main.scrollTop > 0);
      main.addEventListener('scroll', update, {passive: true});
      update();
      onCleanup(() => main.removeEventListener('scroll', update));
    });
    // A plain effect, not afterRenderEffect: the title element exists once its query resolves, the
    // observers report asynchronously, and afterRenderEffect costs every consumer ~1.8 kB of runtime.
    effect(onCleanup => {
      const title = this.titleElement();
      if (!title || typeof IntersectionObserver === 'undefined') {
        return;
      }
      const main = this.main().nativeElement;
      let observer: IntersectionObserver | undefined;
      // Rebuilt when main resizes: under the phone overlay the top bar covers main's top padding,
      // so the title counts as gone once it passes under the bar, and that padding is per size.
      const resize = new ResizeObserver(() => {
        observer?.disconnect();
        const covered = parseFloat(getComputedStyle(main).paddingTop) || 0;
        observer = new IntersectionObserver(
          ([entry]) => {
            const rootTop = entry.rootBounds?.top ?? 0;
            this.largeTitleScrolledAway.set(
              !entry.isIntersecting && entry.boundingClientRect.bottom <= rootTop
            );
          },
          {root: main, rootMargin: `-${covered}px 0px 0px 0px`}
        );
        observer.observe(title);
      });
      resize.observe(main);
      onCleanup(() => {
        resize.disconnect();
        observer?.disconnect();
      });
    });
  }

  /**
   * Renders the new page and the chrome it declares (title, gutter, bars) in one pass. The router
   * activates a page synchronously, which draws its template but not its bindings; those wait for
   * the next scheduled change detection, so a paint in between shows the page without the large
   * title or the page gutter and the next one moves everything by that much. Running the tick
   * here, in the same task as the activation, leaves no paint in between.
   */
  private flushOnNavigationEnd(): void {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => this.appRef.tick());
  }

  /**
   * Measures what covers main in the phone overlay and publishes it on main (see
   * `CMN_CONTENT_INSET_PROPERTIES`), so content clears the bars whatever their height: safe-area
   * insets, a taller tab bar, a floating action. Written straight to main's style from the
   * ResizeObserver, which runs before paint, so the first frame is already padded.
   *
   * The page content sits in a frame that fills main's content box below the large title and the
   * notices, which is what an `h-full` page host resolves against, so a short page never makes
   * main scroll. Content longer than the frame overflows it, past any
   * padding on main, so a spacer after the frame is sized to that overflow: main's bottom padding
   * then lands after the last row, whether the content is bare, several siblings, or inside a host
   * that caps its own height.
   */
  private publishContentInsets(): void {
    effect(onCleanup => {
      const main = this.main().nativeElement;
      const page = this.pageRef().nativeElement;
      const pageOverflow = this.pageOverflowRef().nativeElement;
      const clearance = this.fabClearance() ?? 0;
      const root = this.document.documentElement;
      if (!this.overlay() || typeof ResizeObserver === 'undefined') {
        for (const property of Object.values(CMN_CONTENT_INSET_PROPERTIES)) {
          main.style.removeProperty(property);
        }
        main.style.removeProperty(PAGE_ABOVE_PROPERTY);
        root.style.removeProperty(CMN_OVERLAY_INSET_BOTTOM);
        pageOverflow.style.removeProperty('height');
        return;
      }
      const topBar = this.topBarRef().nativeElement as HTMLElement;
      const tabBar = this.tabBarRef().nativeElement as HTMLElement;
      const notices = this.noticesRef().nativeElement;
      const fab = this.fabRef().nativeElement;
      const title = this.largeTitleRef()?.nativeElement;
      const measure = (): void => {
        const box = main.getBoundingClientRect();
        const bar = topBar.getBoundingClientRect();
        const nav = (tabBar.querySelector('nav') ?? tabBar).getBoundingClientRect();
        const top = bar.height ? Math.max(0, bar.bottom - box.top) : 0;
        // The declared clearance stacks on the tab bar; a measured floating action covers both.
        let bottom = nav.height ? Math.max(0, box.bottom - nav.top) + clearance : 0;
        for (const action of Array.from(fab.children)) {
          const rect = action.getBoundingClientRect();
          if (rect.height) {
            bottom = Math.max(bottom, box.bottom - rect.top);
          }
        }
        const insets = {
          top,
          bottom: bottom > 0 ? bottom + INSET_BREATHING_PX : 0,
          sticky: 0,
        };
        for (const [key, property] of Object.entries(CMN_CONTENT_INSET_PROPERTIES)) {
          main.style.setProperty(property, `${Math.ceil(insets[key as keyof typeof insets])}px`);
        }
        // The same bottom cover for overlays outside main (toasts): main ends on the viewport's bottom edge.
        root.style.setProperty(CMN_OVERLAY_INSET_BOTTOM, `${Math.ceil(insets.bottom)}px`);
        const padding = parseFloat(getComputedStyle(main).paddingTop);
        const above = page.getBoundingClientRect().top - box.top + main.scrollTop - padding;
        main.style.setProperty(PAGE_ABOVE_PROPERTY, `${Math.max(0, Math.ceil(above))}px`);
        pageOverflow.style.height = `${Math.ceil(Math.max(0, page.scrollHeight - page.clientHeight))}px`;
      };
      const observer = new ResizeObserver(measure);
      const observeAll = (): void => {
        observer.disconnect();
        const targets = [main, topBar, tabBar, notices, ...fab.children, ...page.children];
        if (title) {
          targets.push(title);
        }
        for (const target of targets) {
          observer.observe(target, {box: 'border-box'});
        }
      };
      observeAll();
      measure();
      // Children added or removed anywhere in the page change what overflows the frame, which no
      // resize reports; only the slots' own children are (un)observed.
      const changes = new MutationObserver(records => {
        if (records.some(record => record.target === fab || record.target === page)) {
          observeAll();
        }
        measure();
      });
      changes.observe(fab, {childList: true});
      changes.observe(page, {childList: true, subtree: true});
      onCleanup(() => {
        observer.disconnect();
        changes.disconnect();
        root.style.removeProperty(CMN_OVERLAY_INSET_BOTTOM);
      });
    });
  }

  /** The footer is a button only when the app listens; this layout forwards the output either way. */
  protected versionClickable(): boolean {
    return isOutputObserved(this.versionClick);
  }

  protected onWindowKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.openPalette();
    }
  }

  protected showsNotice(notice: PwaNotice): boolean {
    return this.noticeSet().has(notice);
  }

  protected onUpdateReload(): void {
    void this.updates()?.reload();
  }

  /**
   * A sidebar or rail item was pressed. The layout moves to it, except on the phone where the
   * tab bar (not the sidebar) navigates; `navClick` reports it either way.
   */
  protected onSidebarClick(item: NavItem): void {
    this.navClick.emit(item);
    if (!this.shellService.isPhone()) {
      void this.router.navigateByUrl(item.route);
    }
  }

  protected onSearchClick(): void {
    this.searchClick.emit();
    this.openPalette();
  }

  /**
   * A bottom tab was pressed. `navClick` still reports it, but the shell moves: it reopens the
   * tab's last screen, or on the active tab scrolls to the top and then pops to the tab root.
   */
  protected onTabClick(item: NavItem): void {
    this.navClick.emit(item);
    this.shell.selectTab(item.route);
  }

  protected onBack(): void {
    const back = this.back();
    if (back?.kind === 'parent') {
      this.shell.returnTo(
        this.router.serializeUrl(createUrlTreeFromSnapshot(this.page(), [back.parent]))
      );
    } else if (back?.kind === 'history') {
      this.location.back();
    }
  }

  protected onPageAction(action: PageAction): void {
    if (action.route) {
      this.navigateFromPage(action.route);
    }
    this.pageActionsService.press(action.id);
    this.pageAction.emit(action.id);
  }

  protected onAvatarMenuSelect(item: MenuItem): void {
    if (isRouteMenuItem(item)) {
      void this.router.navigateByUrl(item.id);
    }
    this.avatarMenuSelect.emit(item);
    if (item.id === ACCOUNT_SIGN_OUT_ID) {
      this.signOut.emit();
    }
  }

  protected onThemeToggle(): void {
    this.themeToggle.emit();
    this.appearance.toggle();
  }

  private openPalette(): void {
    if (this.paletteOpen) {
      return;
    }
    this.paletteOpen = true;
    const ref = this.dialog.open<PaletteResult | undefined, CommandPaletteItem[]>(
      CommandPaletteComponent,
      {
        data: this.effectivePaletteItems(),
        container: CmnDialogBareContainerComponent,
        hasBackdrop: false,
        panelClass: [],
        autoFocus: false,
        disableClose: true,
      }
    );
    this.destroyRef.onDestroy(() => ref.close());
    ref.afterClosed().subscribe(result => {
      this.paletteOpen = false;
      if (result) {
        this.handlePaletteResult(result);
      }
    });
  }

  /** Navigates to an absolute path, or one relative to the current page (`..`). */
  private navigateFromPage(path: string): void {
    void this.router.navigateByUrl(createUrlTreeFromSnapshot(this.page(), [path]));
  }

  private handlePaletteResult(result: PaletteResult): void {
    if (result.type === 'navigate') {
      void this.router.navigateByUrl(result.id);
    } else if (result.id === PALETTE_THEME_ACTION) {
      this.appearance.toggle();
    } else if (Object.hasOwn(APPEARANCE_MODE_BY_ACTION, result.id)) {
      this.appearance.setMode(APPEARANCE_MODE_BY_ACTION[result.id]);
    } else {
      this.paletteAction.emit(result.id);
      if (result.id === ACCOUNT_SIGN_OUT_ID) {
        this.signOut.emit();
      }
    }
  }
}
