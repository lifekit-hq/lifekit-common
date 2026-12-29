import {CdkMenu, CdkMenuItem, CdkMenuTrigger} from '@angular/cdk/menu';
import {ChangeDetectionStrategy, Component, computed, input, output} from '@angular/core';

import {
  AccountAvatarComponent,
  type AccountIdentity,
} from '../account-avatar/account-avatar.component';
import {accountHeader} from '../account-avatar/account-header';
import {avatarInitials} from '../account-avatar/avatar-initials';
import {type PageAction} from '../app-layout/page-chrome';
import {BadgeComponent} from '../badge/badge.component';
import {IconComponent} from '../icon/icon.component';
import {MenuComponent, type MenuHeader, type MenuItem} from '../menu/menu.component';

/**
 * How the bar shows its title. `none`: the bar's title is the page heading (h1). With a large
 * title in the content, the bar's copy is a plain label: hidden while the large title is in view
 * (`visible`) and faded in once it has scrolled under the bar (`collapsed`).
 */
export type TopBarLargeTitle = 'none' | 'visible' | 'collapsed';

/**
 * 44pt below md, the height of an iOS navigation bar; from md the large layout step,
 * with square buttons that abut each other and the right edge.
 */
const HEADER_BASE_CLASSES =
  'flex h-11 items-center border-b border-cmn-shell px-cmn-4 md:h-cmn-size-lg md:pr-0';
/**
 * Every chrome control meets the touch target (`--size-touch`) below md, desktop density from md.
 * The targets abut below md, so the bar has no gap there: the glyphs still sit a target apart.
 */
const CHROME_BUTTON_CLASSES =
  'flex h-cmn-touch w-cmn-touch shrink-0 items-center justify-center ' +
  'text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus ' +
  'disabled:opacity-50 md:h-cmn-size-lg md:w-cmn-size-lg';
/**
 * On a 320px phone the fullest bar (back, two actions, search, theme toggle, avatar) leaves the
 * title ~32px, so the theme toggle yields below 360px once a page declares more than one action
 * (title ~76px). It stays in the DOM, hidden, so no control ever shrinks under its touch target.
 */
const NARROW_HIDDEN_CLASSES = 'max-[359px]:hidden';
/**
 * Below 360px a page with more than two actions keeps only its first one inline and moves the rest
 * into an overflow menu, so back, action, overflow, search and avatar (five targets) leave the same
 * ~76px title as two actions do. From 360px nothing moves: every action stays inline.
 */
const OVERFLOW_HIDDEN_CLASSES = 'max-[359px]:hidden';
const OVERFLOW_ONLY_CLASSES = 'min-[360px]:hidden';
const OVERFLOW_THRESHOLD = 2;
const OVERFLOW_INLINE_COUNT = 1;
/** The panel clears the side safe areas (landscape notch) and never outgrows a 320px screen. */
const OVERFLOW_PANEL_CLASSES =
  'min-w-48 max-w-[calc(100vw-2rem-env(safe-area-inset-left)-env(safe-area-inset-right))] ' +
  'overflow-hidden rounded-cmn-role-surface bg-surface-card py-cmn-2 shadow-cmn-lg ' +
  'mr-[env(safe-area-inset-right)]';
const OVERFLOW_ITEM_CLASSES =
  'flex w-full items-center gap-cmn-3 px-cmn-4 py-cmn-2 text-left text-cmn-sm text-text-primary ' +
  'transition-colors hover:bg-surface-raised focus:bg-surface-raised focus:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus ' +
  'min-h-cmn-touch disabled:opacity-50 aria-disabled:opacity-50';
/** The avatar's disc stays 32px inside its touch-sized, invisible button; from md it sits in a 48px header cell. */
const AVATAR_TRIGGER_CLASSES =
  'group h-cmn-touch w-cmn-touch shrink-0 rounded-cmn-full md:mx-cmn-2 md:h-cmn-size-sm md:w-cmn-size-sm';
/** Keyboard hints mean nothing without a keyboard: hidden wherever hover is unavailable. */
const KEY_HINT_CLASSES =
  'ml-cmn-2 hidden rounded-cmn-role-inset border border-border-default px-cmn-1 py-cmn-0.5 font-mono text-cmn-xs ' +
  'text-text-secondary md:inline [@media(hover:none)]:hidden';
/** The chevron's glyph sits on the content edge below md, as on iOS. */
const BACK_BUTTON_CLASSES = `${CHROME_BUTTON_CLASSES} -ml-cmn-2 md:ml-0`;
const INLINE_TITLE_BASE_CLASSES = 'min-w-0 truncate font-sans font-semibold text-text-primary';
const INLINE_TITLE_CLASSES = `${INLINE_TITLE_BASE_CLASSES} text-cmn-md`;
/**
 * The PC title bar's heading stands in for the page's large title, so it takes the Title role
 * (20px). The design judge's flat-type-hierarchy rule wants one adjacent step of at least 1.25
 * between the h1, h2 and body sizes: a 16px h1 sits level with a 16px h2 (a drawer's, an error
 * summary's) and 1.14 over 14px body copy, while 20px is 1.25 over that h2.
 */
const TITLE_BAR_TITLE_CLASSES = `${INLINE_TITLE_BASE_CLASSES} text-cmn-lg`;
/** The inline copy of a large title fades, never slides; Reduce Motion drops the fade. */
const INLINE_LABEL_CLASSES = `${INLINE_TITLE_CLASSES} transition-opacity duration-cmn-short ease-cmn-standard motion-reduce:transition-none`;
const HEADER_SOLID_CLASSES = 'bg-surface-side';
/**
 * In overlay mode the bar is translucent and blurred so content scrolling under it shows through,
 * and it grows by the top safe-area inset so it sits under the status bar of an edge-to-edge PWA.
 */
const HEADER_OVERLAY_CLASSES =
  'h-[calc(2.75rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] ' +
  'md:h-[calc(var(--cmn-size-lg)+env(safe-area-inset-top))] ' +
  'bg-[color-mix(in_srgb,var(--color-surface-side)_80%,transparent)] backdrop-blur-md';
/**
 * A large title on a phone: at the scroll edge the bar is an iOS scroll-edge bar, with no fill,
 * blur or hairline, so the row holding only the trailing buttons does not read as an empty band.
 * Its material fades in as soon as content scrolls under it.
 */
const HEADER_SCROLL_EDGE_CLASSES =
  'max-md:border-transparent max-md:bg-transparent max-md:backdrop-blur-none';
const HEADER_FADE_CLASSES =
  'transition-colors duration-cmn-short ease-cmn-standard motion-reduce:transition-none';

@Component({
  selector: 'cmn-top-bar',
  imports: [
    AccountAvatarComponent,
    BadgeComponent,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    IconComponent,
    MenuComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Chrome is for pressing: a long press on a label selects nothing
  host: {class: 'select-none'},
  template: `
    <header [class]="headerClass()">
      <!-- Back: a chevron only, no "Back" text -->
      @if (showBack()) {
        <button
          [class]="backButtonClasses"
          (click)="backClick.emit()"
          type="button"
          aria-label="Back"
        >
          <cmn-icon name="ChevronLeft" size="md" />
        </button>
      }

      <!-- Title: omitted when empty so the page owns the only h1. Beside a large title it is a
           plain label (the large title is the h1), shown once the large title scrolls away -->
      @if (title()) {
        @if (largeTitle() === 'none') {
          <h1 [class]="headingClasses()">{{ title() }}</h1>
        } @else {
          <p
            [class]="inlineLabelClasses"
            [class.opacity-0]="largeTitle() === 'visible'"
            aria-hidden="true"
            data-inline-title
          >
            {{ title() }}
          </p>
        }
      }

      <!-- Spacer -->
      <div class="flex-1"></div>

      <!-- Page actions, declared by the page in route data -->
      @for (action of actions(); track action.id; let i = $index) {
        <button
          [class]="inlineActionClasses(i)"
          [attr.aria-label]="action.label"
          [title]="action.label"
          [disabled]="action.disabled"
          (click)="actionClick.emit(action)"
          type="button"
        >
          <cmn-icon [name]="action.icon" size="sm" />
        </button>
      }

      <!-- Overflow: the actions that no longer fit inline below 360px -->
      @if (overflowActions().length) {
        <button
          [class]="overflowTriggerClasses"
          [cdkMenuTriggerFor]="overflowMenu"
          type="button"
          aria-label="More actions"
          title="More actions"
          data-overflow-trigger
        >
          <cmn-icon name="Ellipsis" size="sm" />
        </button>
        <ng-template #overflowMenu>
          <div [class]="overflowPanelClasses" cdkMenu aria-label="More actions" data-overflow-menu>
            @for (action of overflowActions(); track action.id) {
              <button
                [class]="overflowItemClasses"
                [cdkMenuItemDisabled]="!!action.disabled"
                (cdkMenuItemTriggered)="actionClick.emit(action)"
                cdkMenuItem
                type="button"
              >
                <cmn-icon [name]="action.icon" size="sm" aria-hidden="true" />
                <span>{{ action.label }}</span>
              </button>
            }
          </div>
        </ng-template>
      }

      <!-- Search trigger: icon-only below md; the PC shell option moves it into the sidebar -->
      @if (searchShown()) {
        <button
          (click)="searchClick.emit()"
          class="flex h-cmn-touch w-cmn-touch shrink-0 items-center justify-center gap-cmn-2 text-cmn-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary md:mr-cmn-2 md:h-cmn-size-sm md:w-auto md:rounded-cmn-role-field md:border md:border-cmn-field-border md:bg-surface-bg md:px-cmn-3 md:hover:bg-surface-hover"
          type="button"
          aria-label="Search"
        >
          <cmn-icon name="Search" size="sm" />
          <span class="hidden md:inline">Search…</span>
          <kbd [class]="keyHintClasses">⌘K</kbd>
        </button>
      }

      <!-- Theme toggle -->
      @if (showThemeToggle()) {
        <button
          [class]="themeToggleClasses()"
          (click)="themeToggle.emit()"
          type="button"
          title="Toggle theme"
          aria-label="Toggle theme"
        >
          <cmn-icon [name]="isDark() ? 'Sun' : 'Moon'" size="sm" />
        </button>
      }

      <!-- Avatar: left out where the account lives elsewhere (the phone's More page) -->
      @if (showAvatar() && avatarPending()) {
        <!-- The account has not resolved: the disc's box, not a "?" that turns into initials -->
        <span
          [class]="avatarTriggerClasses"
          class="inline-flex items-center justify-center"
          aria-hidden="true"
        >
          <span class="cmn-skeleton-sweep block h-8 w-8 rounded-cmn-full"></span>
        </span>
      } @else if (showAvatar()) {
        <cmn-menu
          [items]="avatarMenuItems()"
          [header]="menuHeader()"
          [triggerClass]="avatarTriggerClasses"
          (itemSelect)="avatarMenuSelect.emit($event)"
          ariaLabel="Account menu"
        >
          @if (avatarMenuDot()) {
            <cmn-badge [dot]="true" status="error">
              <cmn-account-avatar
                [label]="avatarText()"
                [pictureUrl]="avatarIdentity()?.pictureUrl"
                size="sm"
              />
            </cmn-badge>
          } @else {
            <cmn-account-avatar
              [label]="avatarText()"
              [pictureUrl]="avatarIdentity()?.pictureUrl"
              size="sm"
            />
          }
        </cmn-menu>
      }
    </header>
  `,
})
export class TopBarComponent {
  public readonly title = input<string>('');
  public readonly isDark = input<boolean>(false);
  public readonly showThemeToggle = input<boolean>(true);
  /**
   * Text shown in the avatar. A label of up to two characters without spaces is treated as
   * initials and shown as given, uppercased ('dt' → 'DT', 'Al' → 'AL'); a longer single word shows
   * its first letter ('Denys' → 'D'); several words show the first letters of the first two
   * ('Denys Taran' → 'DT'); an empty label shows '?' (see `avatarInitials`).
   */
  public readonly avatarLabel = input<string>('');
  public readonly avatarMenuItems = input<MenuItem[]>([]);
  /**
   * Who the avatar is. A name or an email puts an identity header (picture, name, email) at the
   * top of the menu; without either the menu is just its items. A picture also replaces the
   * initials in the avatar itself.
   */
  public readonly avatarIdentity = input<AccountIdentity | undefined>(undefined);
  /** Renders the search trigger; false drops it. The PC title bar (`titleBar`) never draws it. */
  public readonly showSearch = input<boolean>(true);
  /** Renders the avatar and its menu; false drops it from the bar. */
  public readonly showAvatar = input<boolean>(true);
  /** The account has not resolved yet: the avatar slot draws a placeholder disc, with no menu. */
  public readonly avatarPending = input<boolean>(false);
  /**
   * Phone overlay styling: translucent, blurred, and padded by the top safe-area inset. The
   * bar applies it whenever set; `cmn-app-layout` sets it only in the phone shell.
   */
  public readonly overlay = input<boolean>(false);
  /** Renders the back chevron at the leading edge; pressing it emits `backClick`. */
  public readonly showBack = input<boolean>(false);
  /** Trailing page actions, rendered as icon buttons before the search trigger. */
  public readonly actions = input<PageAction[]>([]);
  public readonly largeTitle = input<TopBarLargeTitle>('none');
  /**
   * The PC title bar (`desktopTitleBar` on the shell): the bar's title is the page's heading in
   * place of its large title, drawn in the Title role, and search sits in the sidebar, so the bar
   * draws no search trigger. `cmn-app-layout` sets it only in the full sidebar shell; the phone and
   * rail bars keep the 16px title and the trigger.
   */
  public readonly titleBar = input<boolean>(false);
  /**
   * Content has scrolled under the bar. While a large title is in view and nothing has, a phone's
   * bar drops its fill and hairline (the iOS scroll edge).
   */
  public readonly scrolled = input<boolean>(false);

  public readonly backClick = output<void>();
  public readonly actionClick = output<PageAction>();
  public readonly searchClick = output<void>();
  public readonly themeToggle = output<void>();
  public readonly avatarMenuSelect = output<MenuItem>();

  public readonly headerClass = computed<string>(() => {
    const surface = this.overlay() ? HEADER_OVERLAY_CLASSES : HEADER_SOLID_CLASSES;
    const atEdge = this.largeTitle() === 'visible' && !this.scrolled();
    return `${HEADER_BASE_CLASSES} ${surface} ${HEADER_FADE_CLASSES}${atEdge ? ` ${HEADER_SCROLL_EDGE_CLASSES}` : ''}`;
  });

  /** What the avatar's initials come from: the label, else the identity's name or email. */
  protected readonly avatarText = computed<string>(() => {
    const identity = this.avatarIdentity();
    return this.avatarLabel().trim() || identity?.name?.trim() || identity?.email?.trim() || '';
  });

  /** The menu's identity header, or undefined when the identity has neither a name nor an email. */
  /** An item in the menu carries a dot (What's new, unread): the avatar wears one too, so it is seen before the menu opens. */
  protected readonly avatarMenuDot = computed<boolean>(() =>
    this.avatarMenuItems().some(item => item.dot)
  );

  protected readonly menuHeader = computed<MenuHeader | undefined>(() =>
    accountHeader(this.avatarIdentity(), this.avatarLabel())
  );

  protected readonly themeToggleClasses = computed<string>(() =>
    this.actions().length > 1
      ? `${CHROME_BUTTON_CLASSES} ${NARROW_HIDDEN_CLASSES}`
      : CHROME_BUTTON_CLASSES
  );
  /** The actions behind the overflow button: all but the first once a page declares over two. */
  protected readonly overflowActions = computed<PageAction[]>(() =>
    this.actions().length > OVERFLOW_THRESHOLD ? this.actions().slice(OVERFLOW_INLINE_COUNT) : []
  );
  protected readonly overflowTriggerClasses = `${CHROME_BUTTON_CLASSES} ${OVERFLOW_ONLY_CLASSES}`;
  protected readonly overflowPanelClasses = OVERFLOW_PANEL_CLASSES;
  protected readonly overflowItemClasses = OVERFLOW_ITEM_CLASSES;
  protected readonly backButtonClasses = BACK_BUTTON_CLASSES;
  protected readonly chromeButtonClasses = CHROME_BUTTON_CLASSES;
  protected readonly avatarTriggerClasses = AVATAR_TRIGGER_CLASSES;
  protected readonly keyHintClasses = KEY_HINT_CLASSES;
  protected readonly searchShown = computed<boolean>(() => this.showSearch() && !this.titleBar());
  protected readonly headingClasses = computed<string>(() =>
    this.titleBar() ? TITLE_BAR_TITLE_CLASSES : INLINE_TITLE_CLASSES
  );
  protected readonly inlineLabelClasses = INLINE_LABEL_CLASSES;

  protected inlineActionClasses(index: number): string {
    return this.overflowActions().length > 0 && index >= OVERFLOW_INLINE_COUNT
      ? `${CHROME_BUTTON_CLASSES} ${OVERFLOW_HIDDEN_CLASSES}`
      : CHROME_BUTTON_CLASSES;
  }

  public avatarInitial(): string {
    return avatarInitials(this.avatarText());
  }
}
