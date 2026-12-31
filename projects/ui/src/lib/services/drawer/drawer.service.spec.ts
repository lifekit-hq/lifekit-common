import {Dialog} from '@angular/cdk/dialog';
import {BreakpointObserver, type BreakpointState} from '@angular/cdk/layout';
import {provideHttpClient, withXhr} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {BehaviorSubject} from 'rxjs';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {userEvent} from 'vitest/browser';

import {CMN_DRAWER_DATA} from '../../components/drawer/drawer-config';
import {CmnDrawerRef} from '../../components/drawer/drawer-ref';
import {CmnDialogService} from '../dialog/dialog.service';
import {CmnDrawerService} from './drawer.service';

@Component({
  selector: 'cmn-test-drawer-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<p class="content">drawer body</p>',
})
class ContentComponent {}

interface Transaction {
  description: string;
}

@Component({
  selector: 'cmn-test-drawer-data-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="description">{{ data.description }}</p>
    <button (click)="ref.close('saved')" class="save" type="button">Save</button>
  `,
})
class DataContentComponent {
  protected readonly data = inject<Transaction>(CMN_DRAWER_DATA);
  protected readonly ref = inject<CmnDrawerRef<string>>(CmnDrawerRef);
}

/** Stands in for the viewport: `wide` is true from `md` up. */
class FakeBreakpointObserver {
  public readonly state$ = new BehaviorSubject<BreakpointState>({matches: true, breakpoints: {}});

  public setWide(matches: boolean): void {
    this.state$.next({matches, breakpoints: {}});
  }

  public isMatched(): boolean {
    return this.state$.value.matches;
  }

  public observe(): BehaviorSubject<BreakpointState> {
    return this.state$;
  }
}

function setUp(): {service: CmnDrawerService; viewport: FakeBreakpointObserver} {
  const viewport = new FakeBreakpointObserver();
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      {provide: BreakpointObserver, useValue: viewport},
    ],
  });
  return {service: TestBed.inject(CmnDrawerService), viewport};
}

function panels(): NodeListOf<Element> {
  return document.querySelectorAll('cmn-drawer-container');
}

describe('CmnDrawerService', () => {
  let service: CmnDrawerService;
  let viewport: FakeBreakpointObserver;

  beforeEach(() => {
    vi.useFakeTimers();
    ({service, viewport} = setUp());
  });

  afterEach(() => {
    vi.runAllTimers();
    vi.useRealTimers();
  });

  it('attaches a container and the caller content into the overlay', () => {
    service.open(ContentComponent);
    expect(panels()).toHaveLength(1);
    expect(document.querySelector('.content')).not.toBeNull();
  });

  it('renders the configured title', () => {
    service.open(ContentComponent, {title: 'Transaction detail'});
    TestBed.tick();
    expect(document.querySelector('cmn-drawer-container h2')?.textContent?.trim()).toBe(
      'Transaction detail'
    );
  });

  it('gives the content the drawer data and the ref the caller holds', () => {
    const ref = service.open<string, Transaction>(DataContentComponent, {
      data: {description: 'Whole Foods'},
    });
    const results: (string | undefined)[] = [];
    ref.afterClosed().subscribe(result => results.push(result));
    TestBed.tick();

    expect(document.querySelector('.description')?.textContent).toBe('Whole Foods');
    document.querySelector<HTMLButtonElement>('.save')?.click();
    vi.runAllTimers();
    expect(results).toEqual(['saved']);
  });

  it('disposes the overlay after the close animation', () => {
    const ref = service.open(ContentComponent);
    ref.close();
    expect(panels()).toHaveLength(1);

    vi.runAllTimers();
    expect(panels()).toHaveLength(0);
  });

  it('closes on backdrop click by default', () => {
    service.open(ContentComponent);
    document.querySelector<HTMLElement>('.cmn-drawer-backdrop')?.click();
    vi.runAllTimers();
    expect(panels()).toHaveLength(0);
  });

  it('keeps the drawer open on backdrop click when closing is disabled', () => {
    service.open(ContentComponent, {disableClose: true});
    document.querySelector<HTMLElement>('.cmn-drawer-backdrop')?.click();
    vi.runAllTimers();
    expect(panels()).toHaveLength(1);
  });

  it('closes on Escape by default', () => {
    service.open(ContentComponent);
    document
      .querySelector('.cdk-overlay-container')
      ?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    vi.runAllTimers();
    expect(panels()).toHaveLength(0);
  });

  it('ignores Escape when closing is disabled', () => {
    service.open(ContentComponent, {disableClose: true});
    document
      .querySelector('.cdk-overlay-container')
      ?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    vi.runAllTimers();
    expect(panels()).toHaveLength(1);
  });

  it('ignores keys other than Escape', () => {
    service.open(ContentComponent);
    document
      .querySelector('.cdk-overlay-container')
      ?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
    vi.advanceTimersByTime(1000);
    expect(panels()).toHaveLength(1);
  });

  function pane(): HTMLElement | null {
    return document.querySelector<HTMLElement>('.cdk-overlay-pane.cmn-drawer-panel');
  }

  function isSheet(): boolean {
    return (
      pane()?.classList.contains('cmn-drawer-panel--sheet') === true &&
      panels()[0]?.classList.contains('cmn-drawer--sheet') === true
    );
  }

  it('slides in from the side at the configured width from md up', () => {
    service.open(ContentComponent, {width: '720px'});
    expect(isSheet()).toBe(false);
    expect(pane()?.style.width).toBe('720px');
    expect(pane()?.style.height).toBe('100%');
  });

  it('opens as a full-width bottom sheet below md', () => {
    viewport.setWide(false);
    service.open(ContentComponent, {width: '720px'});
    TestBed.tick();
    expect(isSheet()).toBe(true);
    expect(pane()?.style.width).toBe('100%');
    expect(pane()?.style.height).toBe('');
  });

  it('honours an explicit side mode below md', () => {
    viewport.setWide(false);
    service.open(ContentComponent, {mode: 'side'});
    expect(isSheet()).toBe(false);
  });

  it('honours an explicit sheet mode from md up', () => {
    service.open(ContentComponent, {mode: 'sheet'});
    TestBed.tick();
    expect(isSheet()).toBe(true);
  });

  it('re-lays out an open responsive drawer when the viewport crosses md', () => {
    service.open(ContentComponent);
    TestBed.tick();
    expect(isSheet()).toBe(false);

    viewport.setWide(false);
    TestBed.tick();
    expect(isSheet()).toBe(true);
    expect(pane()?.style.width).toBe('100%');

    viewport.setWide(true);
    TestBed.tick();
    expect(isSheet()).toBe(false);
    expect(pane()?.style.width).toBe('480px');
  });

  it('keeps a pinned mode when the viewport crosses md', () => {
    service.open(ContentComponent, {mode: 'side'});
    viewport.setWide(false);
    expect(isSheet()).toBe(false);
  });

  describe('sheetOpen', () => {
    it('is false with no drawer and true only while a bottom sheet is open', () => {
      expect(service.sheetOpen()).toBe(false);
      viewport.setWide(false);
      const ref = service.open(ContentComponent);
      expect(service.sheetOpen()).toBe(true);
      ref.close();
      expect(service.sheetOpen()).toBe(false);
    });

    it('stays false for a side drawer', () => {
      service.open(ContentComponent, {mode: 'side'});
      expect(service.sheetOpen()).toBe(false);
    });

    it('follows an open drawer across the md breakpoint', () => {
      service.open(ContentComponent);
      expect(service.sheetOpen()).toBe(false);
      viewport.setWide(false);
      expect(service.sheetOpen()).toBe(true);
      viewport.setWide(true);
      expect(service.sheetOpen()).toBe(false);
    });
  });

  // Drawers join CDK's list of open dialogs, so `Dialog.closeAll()` now closes them too; the ref
  // must still report that close or the shell's floating action stays hidden for good.
  it('reports a close that CDK makes by itself through the ref', () => {
    viewport.setWide(false);
    const ref = service.open(ContentComponent);
    const results: unknown[] = [];
    ref.afterClosed().subscribe(result => results.push(result));

    TestBed.inject(Dialog).closeAll();
    vi.runAllTimers();

    expect(panels()).toHaveLength(0);
    expect(results).toEqual([undefined]);
    expect(service.sheetOpen()).toBe(false);
  });
});

/**
 * An open drawer is a modal dialog, as the WAI-ARIA Authoring Practices' modal dialog pattern
 * describes (https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/): it is announced as a dialog
 * named by its title, focus moves into it and stays there until it closes, then returns to the
 * element that opened it, and the page behind it is out of reach of the keyboard and of assistive
 * technology.
 */
describe('CmnDrawerService as a modal dialog', () => {
  let service: CmnDrawerService;
  let page: HTMLElement;
  let opener: HTMLButtonElement;

  beforeEach(() => {
    ({service} = setUp());
    page = document.createElement('main');
    opener = document.createElement('button');
    opener.textContent = 'Filters';
    page.append(opener);
    document.body.append(page);
    opener.focus();
  });

  afterEach(() => {
    page.remove();
  });

  function host(): HTMLElement {
    return document.querySelector('cmn-drawer-container') as HTMLElement;
  }

  function focusIsInDrawer(): boolean {
    return host().contains(document.activeElement);
  }

  /** Closes through the ref, as the close button, Escape, the scrim and a swipe all do. */
  function close(ref: CmnDrawerRef): void {
    vi.useFakeTimers();
    ref.close();
    vi.runAllTimers();
    vi.useRealTimers();
  }

  it('is announced as a modal dialog named by its title', () => {
    service.open(ContentComponent, {title: 'Transaction detail'});
    TestBed.tick();

    expect(host().getAttribute('role')).toBe('dialog');
    expect(host().getAttribute('aria-modal')).toBe('true');
    const label = document.getElementById(host().getAttribute('aria-labelledby') ?? '');
    expect(label?.textContent?.trim()).toBe('Transaction detail');
  });

  it('moves focus into the drawer when it opens', () => {
    service.open(ContentComponent, {title: 'Transaction detail'});
    TestBed.tick();

    expect(focusIsInDrawer()).toBe(true);
  });

  it('keeps Tab and Shift+Tab inside the drawer, never reaching the page behind', async () => {
    const steps = 4;
    service.open(ContentComponent, {title: 'Transaction detail', mode: 'sheet'});
    TestBed.tick();

    for (let step = 0; step < steps; step++) {
      await userEvent.tab();
      expect(focusIsInDrawer()).toBe(true);
    }
    for (let step = 0; step < steps; step++) {
      await userEvent.tab({shift: true});
      expect(focusIsInDrawer()).toBe(true);
    }
  });

  it('returns focus to the element that opened it once it closes', () => {
    const ref = service.open(ContentComponent, {title: 'Transaction detail'});
    TestBed.tick();

    close(ref);

    expect(document.activeElement).toBe(opener);
  });

  it('hides the page behind it from assistive technology until it closes', () => {
    const ref = service.open(ContentComponent, {title: 'Transaction detail'});
    TestBed.tick();
    expect(page.getAttribute('aria-hidden')).toBe('true');

    close(ref);

    expect(page.hasAttribute('aria-hidden')).toBe(false);
  });

  it('keeps the page hidden when a dialog opened over the drawer closes first', () => {
    const ref = service.open(ContentComponent, {title: 'Transaction detail'});
    TestBed.tick();
    const confirm = TestBed.inject(CmnDialogService).open(ContentComponent, {title: 'Remove?'});
    TestBed.tick();

    vi.useFakeTimers();
    confirm.close();
    vi.runAllTimers();
    vi.useRealTimers();
    expect(page.getAttribute('aria-hidden')).toBe('true');

    close(ref);
    expect(page.hasAttribute('aria-hidden')).toBe(false);
  });
});
