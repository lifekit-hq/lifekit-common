import {BreakpointObserver} from '@angular/cdk/layout';
import {ChangeDetectionStrategy, Component} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter, Router, RouterOutlet} from '@angular/router';
import {describe, expect, it} from 'vitest';

import {PinnedBreakpointObserver} from '../../services/shell/pinned-breakpoints';
import {PageComponent} from '../page/page.component';
import {AppLayoutComponent, type NavItem} from './app-layout.component';

const NAV_ITEMS: NavItem[] = [
  {label: 'Dashboard', icon: 'LayoutDashboard', route: '/dashboard'},
  {label: 'Accounts', icon: 'Building2', route: '/accounts'},
];

describe('AppLayoutComponent desktop title bar', () => {
  let viewport: PinnedBreakpointObserver;
  let fixture: ComponentFixture<AppLayoutComponent>;
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const barSearch = (): Element | null =>
    root().querySelector('cmn-top-bar button[aria-label="Search"]');
  const sidebarSearch = (): Element | null =>
    root().querySelector('cmn-sidebar-nav [data-sidebar-search]');

  function render(device: 'phone' | 'rail' | 'sidebar', titleBar: boolean): void {
    viewport = new PinnedBreakpointObserver(device);
    TestBed.configureTestingModule({
      imports: [AppLayoutComponent],
      providers: [
        provideRouter([{path: '**', children: []}]),
        {provide: BreakpointObserver, useValue: viewport},
      ],
    });
    fixture = TestBed.createComponent(AppLayoutComponent);
    fixture.componentRef.setInput('navItems', NAV_ITEMS);
    fixture.componentRef.setInput('activeRoute', '/dashboard');
    fixture.componentRef.setInput('title', 'Dashboard');
    fixture.componentRef.setInput('desktopTitleBar', titleBar);
    fixture.detectChanges();
  }

  it('puts the title in the bar as its heading and search in the sidebar on a PC', () => {
    render('sidebar', true);
    expect(root().querySelector('cmn-top-bar h1')?.textContent?.trim()).toBe('Dashboard');
    expect(barSearch()).toBeNull();
    expect(sidebarSearch()).not.toBeNull();
  });

  it('presses through to searchClick from the sidebar field', () => {
    render('sidebar', true);
    let presses = 0;
    fixture.componentInstance.searchClick.subscribe(() => presses++);
    (sidebarSearch() as HTMLButtonElement).click();
    expect(presses).toBe(1);
  });

  it.each(['phone', 'rail'] as const)('leaves the %s shell as it was', device => {
    render(device, true);
    expect(barSearch()).not.toBeNull();
    expect(sidebarSearch()).toBeNull();
  });

  it('changes nothing on a PC while the option is off', () => {
    render('sidebar', false);
    expect(barSearch()).not.toBeNull();
    expect(sidebarSearch()).toBeNull();
  });
});

@Component({
  imports: [PageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<cmn-page title="Accounts"><p class="body">Body</p></cmn-page>',
})
class TitledPageComponent {}

@Component({
  imports: [AppLayoutComponent, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<cmn-app-layout [navItems]="nav" desktopTitleBar><router-outlet /></cmn-app-layout>',
})
class TitleBarHostComponent {
  public readonly nav = NAV_ITEMS;
}

describe('AppLayoutComponent desktop title bar with a page template', () => {
  it('draws the title once, in the bar, and not above the page content', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{path: '**', component: TitledPageComponent}]),
        {provide: BreakpointObserver, useValue: new PinnedBreakpointObserver('sidebar')},
      ],
    });
    const fixture = TestBed.createComponent(TitleBarHostComponent);
    fixture.detectChanges();
    await TestBed.inject(Router).navigateByUrl('/accounts');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const titles = Array.from(root.querySelectorAll('h1')).map(h => h.textContent?.trim());
    expect(titles).toEqual(['Accounts']);
    expect(root.querySelector('cmn-top-bar h1')).not.toBeNull();
    expect(root.querySelector('.body')).not.toBeNull();
  });
});
