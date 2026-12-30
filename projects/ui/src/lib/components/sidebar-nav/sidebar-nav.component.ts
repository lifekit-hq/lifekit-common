import {NgClass} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input, output, signal} from '@angular/core';

import {isOutputObserved} from '../../chart-click/output-observed';
import {BadgeComponent} from '../badge/badge.component';
import {IconComponent, LucideIconName} from '../icon/icon.component';

export interface NavItem {
  label: string;
  icon: LucideIconName;
  route: string;
  badge?: () => number;
  /**
   * The route redirects or lands on child routes (`/months` to `/months/2026-11`), and those
   * children are the tab's own screens, so the shell treats them as tab roots too: pull to refresh
   * engages and there is no back chevron. Left off, a child is a pushed screen, as a detail page is.
   */
  childrenAreRoot?: boolean;
  /**
   * The heading this item sits under in the sidebar ("More"). A heading is drawn before the first
   * item of each run of items that share one; items with no group sit as they always did, and the
   * phone tab bar ignores it. The rail has no room for words, so it draws a divider in its place.
   */
  group?: string;
  /**
   * One short fact about the page ("12 names", "1 to review"), drawn on the phone's More page as a
   * second line under its name. A function, as `badge` is, so a signal keeps it current; null or
   * an empty string draws no line. The sidebar and the tab bar have no room for it and ignore it.
   */
  fact?: () => string | null;
}

/** One line of the sidebar's nav: an item, and the group heading that starts a new run before it. */
interface NavRow {
  item: NavItem;
  heading: string;
  /** A run of grouped items follows items of another group (or none): there is a break to draw. */
  breaksBefore: boolean;
}

const HEADER_BASE_CLASSES = 'flex h-cmn-size-lg shrink-0 items-center border-b border-cmn-shell';
const NAV_LINK_CLASSES =
  'flex min-h-cmn-touch w-full items-center gap-cmn-4 rounded-cmn-nav px-cmn-4 text-left transition-colors md:min-h-cmn-nav-item ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus';

@Component({
  selector: 'cmn-sidebar-nav',
  imports: [NgClass, IconComponent, BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Chrome is for pressing: a long press on a label selects nothing
  host: {class: 'select-none'},
  template: `
    <aside
      [ngClass]="[
        'flex flex-col h-full border-r border-cmn-shell bg-surface-side',
        isCollapsed() ? 'w-cmn-nav-rail' : 'w-cmn-nav',
      ]"
    >
      <!-- Logo / toggle: the header's height, so the two read as one band -->
      <div [ngClass]="headerClass()">
        @if (!isCollapsed()) {
          <span class="font-sans text-cmn-sm font-semibold text-text-primary tracking-tight">
            {{ brand() }}
          </span>
        }
        @if (!rail()) {
          <button
            [title]="collapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
            [attr.aria-label]="collapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
            [attr.aria-expanded]="!collapsed()"
            (click)="toggleCollapsed()"
            type="button"
            class="ml-auto flex h-cmn-size-lg w-cmn-size-lg shrink-0 items-center justify-center text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
          >
            <cmn-icon [name]="collapsed() ? 'PanelLeftOpen' : 'PanelLeftClose'" size="sm" />
          </button>
        }
      </div>

      <!-- Nav items -->
      <nav class="flex flex-1 flex-col gap-cmn-nav-gap p-cmn-nav-inset" aria-label="Main">
        @if (search()) {
          <button
            [title]="isCollapsed() ? 'Search' : ''"
            [attr.aria-label]="isCollapsed() ? 'Search' : null"
            (click)="searchClick.emit()"
            type="button"
            class="mb-cmn-2 flex min-h-cmn-touch w-full md:min-h-cmn-nav-item items-center gap-cmn-4 rounded-cmn-role-field border border-cmn-field-border bg-surface-bg px-cmn-4 text-left text-cmn-sm text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
            data-sidebar-search
          >
            <cmn-icon name="Search" size="sm" />
            @if (!isCollapsed()) {
              <span class="flex-1 truncate">Search…</span>
              <kbd
                class="rounded-cmn-role-inset border border-border-default px-cmn-1 font-mono text-cmn-xs [@media(hover:none)]:hidden"
                >⌘K</kbd
              >
            }
          </button>
        }
        @for (row of rows(); track row.item.route) {
          @if (row.breaksBefore) {
            @if (isCollapsed()) {
              <div class="my-cmn-2 border-t border-cmn-shell" role="separator"></div>
            } @else if (row.heading) {
              <p
                class="mt-cmn-4 px-cmn-4 text-cmn-xs font-semibold text-text-secondary"
                data-sidebar-heading
              >
                {{ row.heading }}
              </p>
            }
          }
          @let item = row.item;
          <button
            [ngClass]="navItemClass(item)"
            [title]="isCollapsed() ? item.label : ''"
            [attr.aria-current]="activeRoute() === item.route ? 'page' : null"
            (click)="navClick.emit(item)"
            type="button"
          >
            <cmn-badge [count]="item.badge ? item.badge() : 0" class="flex" status="error">
              <cmn-icon [name]="item.icon" size="sm" />
            </cmn-badge>
            @if (!isCollapsed()) {
              <span class="truncate font-label text-cmn-sm">{{ item.label }}</span>
            }
          </button>
        }
      </nav>

      <!-- Version footer: a button while the app listens for versionClick, static text otherwise -->
      @if (versionLabel()) {
        @if (clickable()) {
          <button
            [title]="isCollapsed() ? versionLabel() : ''"
            [attr.aria-label]="isCollapsed() ? collapsedVersionName() : null"
            (click)="versionClick.emit()"
            type="button"
            class="flex w-full items-center gap-cmn-2 border-t border-cmn-shell px-cmn-4 py-cmn-2 text-left text-cmn-xs text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus transition-colors"
          >
            @if (!isCollapsed()) {
              <span class="truncate">{{ versionLabel() }}</span>
              @if (versionDot()) {
                <cmn-badge [dot]="true" [standalone]="true" status="error" />
                <span class="sr-only">(new)</span>
              }
            } @else {
              <cmn-badge [dot]="versionDot()" status="error">
                <cmn-icon name="Info" size="sm" />
              </cmn-badge>
            }
          </button>
        } @else {
          <div
            [title]="isCollapsed() ? versionLabel() : ''"
            class="border-t border-cmn-shell px-cmn-4 py-cmn-2 text-cmn-xs text-text-secondary"
          >
            @if (!isCollapsed()) {
              {{ versionLabel() }}
            } @else {
              <cmn-icon name="Info" size="sm" />
            }
          </div>
        }
      }
    </aside>
  `,
})
export class SidebarNavComponent {
  public readonly items = input<NavItem[]>([]);
  public readonly activeRoute = input<string>('');
  public readonly versionLabel = input<string>('');
  /** Marks the version footer with a dot, e.g. while there is something new to read. Only shown while the footer is a button. */
  public readonly versionDot = input<boolean>(false);
  /**
   * Whether the version footer is a button. Left unset, it is one exactly when the host template
   * listens to `versionClick`; a wrapper that always forwards the output passes its own answer.
   */
  public readonly versionClickable = input<boolean | undefined>(undefined);
  /** Product name shown in the sidebar header while expanded. */
  public readonly brand = input<string>('Lifekit');

  public readonly navClick = output<NavItem>();
  public readonly collapsedChange = output<boolean>();
  /** The version footer was pressed. Binding it turns the static footer into a button. */
  public readonly versionClick = output<void>();

  /**
   * Shows the sidebar as a navigation rail: collapsed to icons, with no toggle to widen it. The
   * reader's own collapsed choice is kept and applies again once the rail is off.
   */
  public readonly rail = input<boolean>(false);

  /**
   * Draws a search field at the top of the nav (an icon in the rail) that emits `searchClick`.
   * Left off, search lives in the top bar.
   */
  public readonly search = input<boolean>(false);
  public readonly searchClick = output<void>();

  public readonly collapsed = signal<boolean>(false);

  protected readonly rows = computed<NavRow[]>(() => {
    let previous = '';
    return this.items().map(item => {
      const heading = item.group ?? '';
      const row = {item, heading, breaksBefore: heading !== '' && heading !== previous};
      previous = heading;
      return row;
    });
  });

  protected readonly isCollapsed = computed<boolean>(() => this.rail() || this.collapsed());

  protected readonly collapsedVersionName = computed<string>(() =>
    this.versionDot() ? `${this.versionLabel()} (new)` : this.versionLabel()
  );

  /** The header band: the top bar's height, brand on the left and the toggle flush right. */
  protected readonly headerClass = computed<string>(() =>
    this.isCollapsed() ? `${HEADER_BASE_CLASSES} justify-center` : `${HEADER_BASE_CLASSES} pl-cmn-4`
  );

  protected clickable(): boolean {
    return this.versionClickable() ?? isOutputObserved(this.versionClick);
  }

  public toggleCollapsed(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    this.collapsedChange.emit(next);
  }

  /**
   * A side-nav link: `--cmn-nav-item-h` tall (a touch target on a coarse pointer), the icon on the
   * inset that keeps it centred in the rail, a hover fill, and a selected link that fills with
   * `--cmn-nav-active-bg` and takes the primary text colour in semibold.
   */
  public navItemClass(item: NavItem): string {
    const isActive = this.activeRoute() === item.route;
    const active = 'bg-cmn-nav-active font-semibold text-text-primary';
    const inactive = 'text-text-secondary hover:bg-surface-hover hover:text-text-primary';
    return `${NAV_LINK_CLASSES} ${isActive ? active : inactive}`;
  }
}
