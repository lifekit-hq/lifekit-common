import {ChangeDetectionStrategy, Component, computed, inject, input, output} from '@angular/core';
import {RouterLink} from '@angular/router';

import {AccountAvatarComponent} from '../account-avatar/account-avatar.component';
import {accountHeader} from '../account-avatar/account-header';
import {ACCOUNT_SIGN_OUT_ID} from '../app-layout/account-menu';
import {type AppLayoutAccount} from '../app-layout/app-layout.component';
import {AppLayoutContext} from '../app-layout/app-layout-context';
import {overflowNavItems} from '../app-layout/phone-tabs';
import {BadgeComponent} from '../badge/badge.component';
import {CardComponent} from '../card/card.component';
import {IconComponent} from '../icon/icon.component';
import {ListItemRowComponent} from '../list-item-row/list-item-row.component';
import {type MenuItem} from '../menu/menu.component';
import {isRouteMenuItem} from '../menu/route-menu-item';
import {PageComponent} from '../page/page.component';
import {type NavItem} from '../sidebar-nav/sidebar-nav.component';

/** A link or a button in a More-page card: an inset focus ring, so the card's clip keeps it. */
const ROW_CLASSES =
  'block w-full border-b border-border-default text-left last:border-b-0 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ' +
  'focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60';

/**
 * The phone's More tab: the nav items that did not fit the tab bar (an item's `fact` as a second
 * line under its name), then the account (identity, the account menu's items, Sign out) and the
 * app version. It is a routed page template like `cmn-page`: it roots on `<cmn-page kind="list">`,
 * so the large title (the route's `data.title`), the gutter and the section rhythm come from the
 * template, and the app puts it on the route (or roots a wrapper component on it) with no wrapper
 * of its own. The app declares it as the `moreRoute` page and binds the same `account` and
 * `navItems` it gives `cmn-app-layout`:
 *
 * ```html
 * <cmn-more-page [items]="navItems" [account]="account()" [versionLabel]="version" (itemSelect)="onAccountItem($event)" />
 * ```
 *
 * Inside a `cmn-app-layout` it needs no bindings: items, tab routes, account and version come from
 * the layout, and each input above overrides its value. It owns no sign-in: a route item (Settings)
 * is a link, Sign out reaches the layout's `signOut`, and every item is reported by `itemSelect`.
 */
@Component({
  selector: 'cmn-more-page',
  imports: [
    AccountAvatarComponent,
    BadgeComponent,
    CardComponent,
    IconComponent,
    ListItemRowComponent,
    PageComponent,
    RouterLink,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {style: 'display: block'},
  template: `
    <cmn-page kind="list">
      @if (overflow().length > 0) {
        <cmn-card class="block" padding="none" data-more-section="nav">
          @for (item of overflow(); track item.route) {
            <a [routerLink]="item.route" [class]="rowClasses">
              <cmn-list-item-row [label]="item.label" [sublabel]="item.fact?.() || null">
                <cmn-badge [count]="item.badge?.() ?? null" avatar status="error">
                  <cmn-icon [name]="item.icon" />
                </cmn-badge>
                <cmn-icon meta name="ChevronRight" size="sm" />
              </cmn-list-item-row>
            </a>
          }
        </cmn-card>
      }

      @if (effectiveAccount(); as signedIn) {
        @for (group of groups(); track $index; let first = $first) {
          <cmn-card class="block" padding="none" data-more-section="account">
            @if (first && identity(); as who) {
              <div
                class="flex items-center gap-cmn-3 border-b border-border-default px-cmn-4 py-cmn-3"
                data-more-identity
              >
                <cmn-account-avatar
                  [label]="who.avatarLabel ?? who.title"
                  [pictureUrl]="who.pictureUrl"
                />
                <div class="min-w-0">
                  <p class="truncate text-cmn-sm font-medium text-text-primary">
                    {{ who.title }}
                  </p>
                  @if (who.subtitle) {
                    <p class="truncate text-cmn-xs text-text-secondary">{{ who.subtitle }}</p>
                  }
                </div>
              </div>
            }
            @for (item of group; track item.id) {
              @if (isRoute(item) && !item.disabled) {
                <a [routerLink]="item.id" [class]="rowClasses" (click)="select(item)">
                  <cmn-list-item-row [label]="item.label">
                    @if (item.icon) {
                      <cmn-icon [name]="item.icon" avatar />
                    }
                    @if (item.dot) {
                      <span class="inline-flex items-center" meta>
                        <cmn-badge [dot]="true" [standalone]="true" status="error" />
                        <span class="sr-only">New</span>
                      </span>
                    }
                    <cmn-icon meta name="ChevronRight" size="sm" />
                  </cmn-list-item-row>
                </a>
              } @else {
                <button
                  [class]="rowClasses"
                  [disabled]="item.disabled"
                  (click)="select(item)"
                  type="button"
                >
                  <cmn-list-item-row [label]="item.label">
                    @if (item.icon) {
                      <cmn-icon
                        [name]="item.icon"
                        [class.text-status-error]="item.destructive"
                        avatar
                      />
                    }
                    @if (item.dot) {
                      <span class="inline-flex items-center" meta>
                        <cmn-badge [dot]="true" [standalone]="true" status="error" />
                        <span class="sr-only">New</span>
                      </span>
                    }
                  </cmn-list-item-row>
                </button>
              }
            }
          </cmn-card>
        }
      }

      @if (effectiveVersion()) {
        <p class="text-center text-cmn-xs text-text-secondary" data-more-version>
          {{ effectiveVersion() }}
        </p>
      }
    </cmn-page>
  `,
})
export class MorePageComponent {
  private readonly layout = inject(AppLayoutContext, {optional: true});

  /** The app's nav items; the ones `tabRoutes` leaves out of the tab bar are listed. */
  public readonly items = input<NavItem[] | undefined>(undefined);
  /** The routes shown as phone tabs, as given to `cmn-app-layout`; those are not repeated here. */
  public readonly tabRoutes = input<string[] | undefined>(undefined);
  /** The signed-in account; without it only the nav items and the version show. */
  public readonly account = input<AppLayoutAccount | undefined>(undefined);
  /** Shown as a caption at the end of the page, e.g. `v3.2.0`. */
  public readonly versionLabel = input<string | undefined>(undefined);
  /**
   * An account item was selected: a route item (Settings) as it navigates, any other as the app
   * is to handle it (Sign out is `ACCOUNT_SIGN_OUT_ID`).
   */
  public readonly itemSelect = output<MenuItem>();

  protected readonly rowClasses = ROW_CLASSES;

  /** Each input overrides the enclosing `cmn-app-layout`'s value; left unset, the layout's is used. */
  protected readonly effectiveAccount = computed<AppLayoutAccount | undefined>(
    () => this.account() ?? this.layout?.account()
  );
  protected readonly effectiveVersion = computed<string>(
    () => this.versionLabel() ?? this.layout?.versionLabel() ?? ''
  );

  protected readonly overflow = computed<NavItem[]>(() =>
    overflowNavItems(
      this.items() ?? this.layout?.navItems() ?? [],
      this.tabRoutes() ?? this.layout?.tabRoutes() ?? []
    )
  );

  /** The account's items in cards: a new card starts at each item that sets `separatorBefore`. */
  protected readonly groups = computed<MenuItem[][]>(() => {
    const groups: MenuItem[][] = [];
    for (const item of this.effectiveAccount()?.menuItems ?? []) {
      const current = groups.at(-1);
      if (current && !item.separatorBefore) {
        current.push(item);
      } else {
        groups.push([item]);
      }
    }
    return groups.length > 0 || !this.identity() ? groups : [[]];
  });

  protected readonly identity = computed(() =>
    accountHeader(this.effectiveAccount(), this.effectiveAccount()?.label)
  );

  /** Reports the item; Sign out also reaches the layout's `signOut`. */
  protected select(item: MenuItem): void {
    this.itemSelect.emit(item);
    if (item.id === ACCOUNT_SIGN_OUT_ID) {
      this.layout?.signOut();
    }
  }

  protected isRoute(item: MenuItem): boolean {
    return isRouteMenuItem(item);
  }
}
