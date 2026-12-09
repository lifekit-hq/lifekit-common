import {provideHttpClient, withXhr} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {ChangeDetectionStrategy, Component} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {ACCOUNT_PREFERENCES_ENDPOINT} from '@lifekit-hq/core/preferences';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';

import {AppLayoutComponent, type NavItem} from '../../components/app-layout/app-layout.component';
import {AppearanceSettingsComponent} from '../../components/appearance-settings/appearance-settings.component';
import {provideAccountAppearance} from '../appearance/provide-account-appearance';
import {LOCAL_STORAGE, PREFERS_DARK, PREFERS_MORE_CONTRAST} from '../theme/theme.service';
import {PresetService} from './preset.service';

/**
 * A fixture app configured the way a consuming app is after #414: the shell, the Appearance section
 * and `provideAccountAppearance()`, and nothing else. No `provideDesignPresets`, no preset
 * stylesheet import (`theme.css` carries every preset) and no `data-preset` on `<html>`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AppLayoutComponent, AppearanceSettingsComponent],
  template: `
    <cmn-app-layout [navItems]="navItems">
      <cmn-appearance-settings />
    </cmn-app-layout>
  `,
})
class FixtureAppComponent {
  public readonly navItems: NavItem[] = [{label: 'Home', icon: 'House', route: '/'}];
}

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: key => map.get(key) ?? null,
    key: index => Array.from(map.keys())[index] ?? null,
    removeItem: key => void map.delete(key),
    setItem: (key, value) => void map.set(key, value),
  };
}

function bootFixtureApp(stored: Record<string, string> = {}) {
  TestBed.configureTestingModule({
    imports: [FixtureAppComponent],
    providers: [
      {provide: LOCAL_STORAGE, useValue: memoryStorage(stored)},
      {provide: PREFERS_DARK, useValue: null},
      {provide: PREFERS_MORE_CONTRAST, useValue: null},
      provideRouter([{path: '**', children: []}]),
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      provideAccountAppearance(),
    ],
  });
  const fixture = TestBed.createComponent(FixtureAppComponent);
  TestBed.inject(HttpTestingController)
    .expectOne(ACCOUNT_PREFERENCES_ENDPOINT)
    .flush({appearance: null});
  fixture.detectChanges();
  const designRadios = Array.from(
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      '[aria-label="Design"] [role="radio"]'
    )
  );
  return {fixture, designRadios};
}

describe('a fixture app with no preset configuration', () => {
  beforeEach(() => document.documentElement.removeAttribute('data-preset'));
  afterEach(() => document.documentElement.removeAttribute('data-preset'));

  it('shows the Lifekit look: Lifekit in effect, no data-preset, and the Design control lists every shipped preset', () => {
    const {designRadios} = bootFixtureApp();

    expect(document.documentElement.hasAttribute('data-preset')).toBe(false);
    expect(TestBed.inject(PresetService).preset()).toBe('lifekit');
    expect(designRadios.map(radio => radio.textContent?.trim())).toEqual([
      'Lifekit',
      'Carbon',
      'Linear',
    ]);
    expect(designRadios[0].getAttribute('aria-checked')).toBe('true');
  });

  it('lets the user pick another shipped preset, which is applied and kept on the device', () => {
    const {fixture, designRadios} = bootFixtureApp();

    designRadios[2].click();
    fixture.detectChanges();

    expect(document.documentElement.getAttribute('data-preset')).toBe('linear');
    expect(TestBed.inject(LOCAL_STORAGE).getItem('cmn-preset')).toBe('linear');
  });

  it('puts a stored choice in effect at start, before the Design control is ever drawn', () => {
    bootFixtureApp({'cmn-preset': 'carbon'});

    expect(document.documentElement.getAttribute('data-preset')).toBe('carbon');
  });
});
