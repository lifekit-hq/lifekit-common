import {ChangeDetectionStrategy, Component, computed, inject, input, output} from '@angular/core';

import {AboutSectionComponent} from '../about-section/about-section.component';
import {AccountSectionComponent} from '../account-section/account-section.component';
import {type AppLayoutAccount} from '../app-layout/app-layout.component';
import {AppLayoutContext} from '../app-layout/app-layout-context';
import {PageComponent} from '../page/page.component';
import {SessionSectionComponent} from '../session-section/session-section.component';

/** The blocks the frame draws by itself, in the order it draws them around the app's sections. */
export type SettingsPageBlock = 'account' | 'about' | 'session';

/**
 * The blocks an app has chosen not to show, each with the reason it gives. A block is hidden only
 * while its reason is not blank, so leaving one out is always a statement and never an accident.
 */
export type SettingsPageHidden = Partial<Record<SettingsPageBlock, string>>;

/**
 * The Settings page of an app: `cmn-page kind="settings"` with the three blocks every lifekit app
 * shows, in the standard order (`docs/APP-SHELL-STANDARD.md`, section 4). Account comes first, the
 * app's own sections follow, then About, then anything the app puts in the `cmnSettingsFooter` slot
 * (its danger zone), and Session closes the page.
 *
 * ```html
 * <cmn-settings-page appName="Lifekit">
 *   <cmn-settings-section heading="Appearance">...</cmn-settings-section>
 *   <cmn-settings-section heading="Dispatch">...</cmn-settings-section>
 *   <cmn-danger-zone cmnSettingsFooter ... />
 * </cmn-settings-page>
 * ```
 *
 * Inside a `cmn-app-layout` it needs no bindings: the account comes from the layout, the version
 * from `provideWhatsNew` (or `provideLifekitApp`), and Sign out reaches the layout's `(signOut)`,
 * so the app binds Sign out once, on the layout. Outside a layout, bind `account` and `(signOut)`
 * here. An app that must leave a block out names it in `hide` with the reason, for example
 * `{account: 'Identity is managed by the school SSO.'}`; a blank reason hides nothing.
 */
@Component({
  selector: 'cmn-settings-page',
  imports: [AboutSectionComponent, AccountSectionComponent, PageComponent, SessionSectionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {style: 'display: block'},
  template: `
    <cmn-page [title]="title()" kind="settings">
      @if (shows('account')) {
        <cmn-account-section [account]="effectiveAccount()" [caption]="accountCaption()" />
      }
      <ng-content />
      @if (shows('about')) {
        <cmn-about-section [version]="version()" />
      }
      <ng-content select="[cmnSettingsFooter]" />
      @if (shows('session')) {
        <cmn-session-section [appName]="appName()" (signOut)="endSession()" />
      }
    </cmn-page>
  `,
})
export class SettingsPageComponent {
  private readonly layout = inject(AppLayoutContext, {optional: true});

  /** The large title when the route declares none in its data. */
  public readonly title = input<string>('Settings');
  /** The product name in the Session row: "Sign out of Lifekit". */
  public readonly appName = input<string>('');
  /** The signed-in account; left unset, the enclosing `cmn-app-layout`'s account is used. */
  public readonly account = input<Pick<AppLayoutAccount, 'name' | 'email'> | undefined>(undefined);
  /** Where the identity comes from, e.g. "Signed in through the Lifekit gate". */
  public readonly accountCaption = input<string>('');
  /** The version in About; left unset, the one given to `provideWhatsNew`. */
  public readonly version = input<string>('');
  /** Blocks to leave out, each with the reason (see `SettingsPageHidden`). */
  public readonly hide = input<SettingsPageHidden>({});

  /**
   * The user chose Sign out. Inside a `cmn-app-layout` the layout's `(signOut)` fires as well, so
   * bind one of the two, not both.
   */
  public readonly signOut = output<void>();

  protected readonly effectiveAccount = computed(() => this.account() ?? this.layout?.account());

  protected shows(block: SettingsPageBlock): boolean {
    return !this.hide()[block]?.trim();
  }

  protected endSession(): void {
    this.signOut.emit();
    this.layout?.signOut();
  }
}
