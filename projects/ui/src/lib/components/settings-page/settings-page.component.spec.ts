import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import {AppLayoutContext} from '../app-layout/app-layout-context';
import {DangerZoneComponent} from '../danger-zone/danger-zone.component';
import {SettingsSectionComponent} from '../settings-section/settings-section.component';
import {provideWhatsNew} from '../whats-new/whats-new.config';
import {SettingsPageComponent} from './settings-page.component';

const VERSION = '4.4.0';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DangerZoneComponent, SettingsPageComponent, SettingsSectionComponent],
  template: `
    <cmn-settings-page [appName]="'Lifekit'" [hide]="hide()" (signOut)="signedOut = signedOut + 1">
      <cmn-settings-section heading="Appearance" />
      <cmn-settings-section heading="Dispatch" />
      <cmn-danger-zone
        cmnSettingsFooter
        actionLabel="Delete account"
        description="Gone for good."
      />
    </cmn-settings-page>
  `,
})
class HostComponent {
  public signedOut = 0;
  protected readonly hide = signal<Record<string, string>>({});

  public setHide(value: Record<string, string>): void {
    this.hide.set(value);
  }
}

describe('SettingsPageComponent', () => {
  const headings = (root: HTMLElement): string[] =>
    Array.from(root.querySelectorAll('h2')).map(el => el.textContent?.trim() ?? '');

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideWhatsNew({
          version: VERSION,
          storage: {getItem: () => VERSION, setItem: () => undefined},
        }),
      ],
    });
  });

  describe('on its own', () => {
    let fixture: ComponentFixture<SettingsPageComponent>;

    beforeEach(() => {
      fixture = TestBed.createComponent(SettingsPageComponent);
    });

    const root = (): HTMLElement => {
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('draws Account, About and Session on a settings page, in that order', () => {
      expect(headings(root())).toEqual(['Account', 'About', 'Session']);
      expect(root().querySelector('[data-cmn-page="settings"]')).not.toBeNull();
    });

    it('shows the account it is given and the version from provideWhatsNew', () => {
      fixture.componentRef.setInput('account', {name: 'Ada Lovelace', email: 'ada@example.com'});
      expect(root().querySelector('[data-account-name]')?.textContent).toContain('Ada Lovelace');
      expect(root().querySelector('[data-account-email]')?.textContent).toContain(
        'ada@example.com'
      );
      expect(root().textContent).toContain(VERSION);
    });

    it('lets `version` and `accountCaption` override what the blocks would show', () => {
      fixture.componentRef.setInput('version', '9.9.9');
      fixture.componentRef.setInput('accountCaption', 'Signed in through the Lifekit gate');
      expect(root().textContent).toContain('9.9.9');
      expect(root().textContent).toContain('Signed in through the Lifekit gate');
    });

    it('names the app in the Session row and emits signOut', () => {
      const signedOut = vi.fn();
      fixture.componentInstance.signOut.subscribe(signedOut);
      fixture.componentRef.setInput('appName', 'Lifekit');
      expect(root().textContent).toContain('Sign out of Lifekit');
      root().querySelector<HTMLButtonElement>('cmn-session-section button')?.click();
      expect(signedOut).toHaveBeenCalledTimes(1);
    });
  });

  describe('with sections of the app', () => {
    let fixture: ComponentFixture<HostComponent>;

    const root = (): HTMLElement => {
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    beforeEach(() => {
      fixture = TestBed.createComponent(HostComponent);
    });

    it('puts the app sections after Account and before About, the footer before Session', () => {
      expect(headings(root())).toEqual([
        'Account',
        'Appearance',
        'Dispatch',
        'About',
        'Danger zone',
        'Session',
      ]);
    });

    it('hides a block only when its reason is stated', () => {
      fixture.componentInstance.setHide({account: 'Identity is managed by the school SSO.'});
      expect(headings(root())).toEqual([
        'Appearance',
        'Dispatch',
        'About',
        'Danger zone',
        'Session',
      ]);

      fixture.componentInstance.setHide({about: '   ', session: ''});
      expect(headings(root())).toEqual([
        'Account',
        'Appearance',
        'Dispatch',
        'About',
        'Danger zone',
        'Session',
      ]);
    });

    it('hides several blocks at once', () => {
      fixture.componentInstance.setHide({
        about: 'The shell shows the version.',
        session: 'The gate ends the session.',
      });
      expect(headings(root())).toEqual(['Account', 'Appearance', 'Dispatch', 'Danger zone']);
    });
  });

  describe('inside a cmn-app-layout', () => {
    it('reads the account from the layout and ends the layout session on Sign out', () => {
      const layoutSignOut = vi.fn();
      const context = new AppLayoutContext();
      context.connect({
        navItems: signal([]),
        tabRoutes: signal([]),
        account: signal({
          label: 'AL',
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          menuItems: [],
        }),
        versionLabel: signal(''),
        signOut: layoutSignOut,
      });
      TestBed.configureTestingModule({providers: [{provide: AppLayoutContext, useValue: context}]});
      const fixture = TestBed.createComponent(SettingsPageComponent);
      const signedOut = vi.fn();
      fixture.componentInstance.signOut.subscribe(signedOut);
      fixture.detectChanges();
      const root = fixture.nativeElement as HTMLElement;

      expect(root.querySelector('[data-account-name]')?.textContent).toContain('Ada Lovelace');
      root.querySelector<HTMLButtonElement>('cmn-session-section button')?.click();
      expect(layoutSignOut).toHaveBeenCalledTimes(1);
      expect(signedOut).toHaveBeenCalledTimes(1);
    });
  });
});
