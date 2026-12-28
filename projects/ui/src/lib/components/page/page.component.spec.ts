import {BreakpointObserver, type BreakpointState} from '@angular/cdk/layout';
import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {provideRouter, Router, RouterOutlet, type Routes} from '@angular/router';
import {BehaviorSubject, map} from 'rxjs';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {CmnPullRefreshService} from '../../services/pull-refresh/pull-refresh.service';
import {motionDurationMs} from '../../tokens/motion';
import {AppLayoutComponent} from '../app-layout/app-layout.component';
import {PageFrameService} from '../app-layout/page-frame';
import {PAGE_TEMPLATES, PageComponent, type PageKind} from './page.component';

@Component({
  imports: [PageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-page [kind]="kind()" [title]="title()" [fill]="fill()">
      <p class="first">First block</p>
      <p class="second">Second block</p>
    </cmn-page>
  `,
})
class PageHostComponent {
  public readonly kind = signal<PageKind>('list');
  public readonly title = signal('Tasks');
  public readonly fill = signal(false);
}

describe('PageComponent', () => {
  let fixture: ComponentFixture<PageHostComponent>;
  const page = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector('cmn-page') as HTMLElement;
  const frame = (): HTMLElement => page().firstElementChild as HTMLElement;
  const column = (): HTMLElement => page().querySelector('[data-cmn-page-column]') as HTMLElement;
  const title = (): HTMLElement | null => page().querySelector('h1');

  beforeEach(() => {
    fixture = TestBed.createComponent(PageHostComponent);
    fixture.detectChanges();
  });

  it('marks its kind, list by default, for the screen check', () => {
    expect(page().getAttribute('data-cmn-page')).toBe('list');
    expect(page().classList).toContain('block');
  });

  it('owns the frame: the 1200px cap, centred, with the page gutter on every side', () => {
    for (const cls of ['mx-auto', 'w-full', 'max-w-[1200px]', 'p-cmn-page-gutter']) {
      expect(frame().classList).toContain(cls);
    }
  });

  it('draws the large title on the left edge with the title gap under it', () => {
    expect(title()?.textContent?.trim()).toBe('Tasks');
    expect(title()?.hasAttribute('data-cmn-page-title')).toBe(true);
    expect(title()?.classList).toContain('mb-cmn-title-gap');
    expect(title()?.parentElement).toBe(frame());
    expect(title()?.nextElementSibling).toBe(column());
  });

  it('draws no title when there is none to show', () => {
    fixture.componentInstance.title.set('');
    fixture.detectChanges();
    expect(title()).toBeNull();
    expect(frame().firstElementChild).toBe(column());
  });

  it('stacks the projected blocks a section apart in the list reading width', () => {
    expect(column().classList).toContain('max-w-[640px]');
    expect(column().classList).toContain('gap-cmn-section-gap');
    expect(column().classList).toContain('flex-col');
    expect(column().querySelector('.first')).not.toBeNull();
    expect(column().querySelector('.second')).not.toBeNull();
  });

  it.each([
    ['detail', 'max-w-[720px]'],
    ['form', 'max-w-[640px]'],
    ['settings', 'max-w-[720px]'],
  ] as const)('marks a %s page and gives its one column the %s reading width', (kind, width) => {
    fixture.componentInstance.kind.set(kind);
    fixture.detectChanges();
    expect(page().getAttribute('data-cmn-page')).toBe(kind);
    expect(page().querySelectorAll('[data-cmn-page-column]')).toHaveLength(1);
    expect(column().classList).toContain(width);
    expect(column().classList).toContain('gap-cmn-section-gap');
    for (const other of Object.values(PAGE_TEMPLATES)) {
      if (other.column !== width) {
        expect(column().classList).not.toContain(other.column);
      }
    }
  });

  it('keeps every single-column kind inside the 640 to 720px reading band, bar the chat', () => {
    for (const template of Object.values(PAGE_TEMPLATES).filter(each => !each.rail && !each.fill)) {
      const width = Number(/max-w-\[(\d+)px\]/.exec(template.column)?.[1]);
      expect(width).toBeGreaterThanOrEqual(640);
      expect(width).toBeLessThanOrEqual(720);
    }
  });

  it('draws no rail and leaves rail blocks out on a single-column kind', () => {
    expect(page().querySelector('[data-cmn-page-column="rail"]')).toBeNull();
  });

  it('becomes a full-height column that the shell bounds when it fills', () => {
    expect(page().hasAttribute('data-cmn-fill')).toBe(false);
    fixture.componentInstance.fill.set(true);
    fixture.detectChanges();
    expect(page().hasAttribute('data-cmn-fill')).toBe(true);
    expect(page().classList).toContain('min-h-full');
    expect(frame().classList).toContain('flex-1');
    expect(column().classList).toContain('flex-1');
    expect(column().classList).toContain('min-h-0');
  });
});

describe('PageComponent overview', () => {
  @Component({
    imports: [PageComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-page [kind]="kind()" [fill]="fill()" title="This week">
        <div class="stats">Stats</div>
        @if (rail()) {
          <section cmnPageRail class="coming-up">Coming up</section>
        }
        <section class="due">Due today</section>
        @if (rail()) {
          <section cmnPageRail class="people">People</section>
        }
      </cmn-page>
    `,
  })
  class OverviewHostComponent {
    public readonly kind = signal<PageKind>('overview');
    public readonly rail = signal(true);
    public readonly fill = signal(false);
  }

  let fixture: ComponentFixture<OverviewHostComponent>;
  const page = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector('cmn-page') as HTMLElement;
  const columns = (): HTMLElement[] =>
    Array.from(page().querySelectorAll('[data-cmn-page-column]'));
  const main = (): HTMLElement => columns()[0];
  const rail = (): HTMLElement =>
    page().querySelector('[data-cmn-page-column="rail"]') as HTMLElement;
  const classesOf = (el: Element): string[] =>
    Array.from(el.children).map(child => child.className);

  beforeEach(() => {
    fixture = TestBed.createComponent(OverviewHostComponent);
    fixture.detectChanges();
  });

  it('marks an overview page with a main column and a rail, in that order', () => {
    expect(page().getAttribute('data-cmn-page')).toBe('overview');
    expect(columns().map(column => column.getAttribute('data-cmn-page-column'))).toEqual([
      '',
      'rail',
    ]);
    expect(main().parentElement).toBe(rail().parentElement);
    expect(page().querySelector('h1')?.nextElementSibling).toBe(main().parentElement);
  });

  it('projects the blocks marked cmnPageRail into the rail and the rest into the main column', () => {
    expect(classesOf(main())).toEqual(['stats', 'due']);
    expect(classesOf(rail())).toEqual(['coming-up', 'people']);
  });

  it('runs the main column the frame wide, with no reading width, and the rail 320px from xl', () => {
    for (const cls of ['flex-col', 'gap-cmn-section-gap', 'xl:flex-1', 'xl:min-w-0']) {
      expect(main().classList).toContain(cls);
    }
    expect(Array.from(main().classList).some(cls => cls.startsWith('max-w-'))).toBe(false);
    for (const cls of ['flex-col', 'gap-cmn-section-gap', 'xl:w-[320px]', 'xl:shrink-0']) {
      expect(rail().classList).toContain(cls);
    }
  });

  it('stacks the rail under the main column, a section apart, and puts it beside from xl', () => {
    const row = main().parentElement as HTMLElement;
    for (const cls of [
      'cmn-page-columns',
      'flex',
      'flex-col',
      'gap-cmn-section-gap',
      'xl:flex-row',
      'xl:items-start',
    ]) {
      expect(row.classList).toContain(cls);
    }
    expect(row.classList).not.toContain('xl:items-stretch');
  });

  it('leaves the rail empty, so it takes no room, when the page marks no block for it', () => {
    fixture.componentInstance.rail.set(false);
    fixture.detectChanges();
    expect(rail().classList).toContain('empty:hidden');
    expect(rail().matches(':empty')).toBe(true);
    expect(classesOf(main())).toEqual(['stats', 'due']);
  });

  it('keeps the main blocks when the kind changes to one without a rail', () => {
    fixture.componentInstance.kind.set('list');
    fixture.detectChanges();
    expect(columns()).toHaveLength(1);
    expect(classesOf(main())).toEqual(['stats', 'due']);
    expect(main().classList).toContain(PAGE_TEMPLATES.list.column);
  });

  it('lets the main column and the rail take the remaining height when it fills', () => {
    fixture.componentInstance.fill.set(true);
    fixture.detectChanges();
    const row = main().parentElement as HTMLElement;
    expect(row.classList).toContain('flex-1');
    expect(row.classList).toContain('min-h-0');
    expect(main().classList).toContain('flex-1');
  });

  it('stretches the columns to the row from xl when it fills, so a scroller in the main column is bounded', () => {
    fixture.componentInstance.fill.set(true);
    fixture.detectChanges();
    const row = main().parentElement as HTMLElement;
    expect(row.classList).toContain('xl:flex-row');
    expect(row.classList).toContain('xl:items-stretch');
    expect(row.classList).not.toContain('xl:items-start');
    fixture.componentInstance.fill.set(false);
    fixture.detectChanges();
    expect(row.classList).toContain('xl:items-start');
    expect(row.classList).not.toContain('xl:items-stretch');
  });
});

describe('PageComponent in the app shell', () => {
  /** What the list page declares as its own title. */
  const declared = signal('');

  @Component({
    selector: 'cmn-test-list-page',
    imports: [PageComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-page [title]="title()">
        <div class="tall" style="height: 3000px">Rows</div>
      </cmn-page>
    `,
  })
  class ListPageComponent {
    protected readonly title = declared;
  }

  @Component({
    selector: 'cmn-test-plain-page',
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<p>Plain</p>',
  })
  class PlainPageComponent {}

  const ROUTES: Routes = [
    {path: 'tasks', component: ListPageComponent, data: {title: 'Tasks'}},
    {path: 'declared', component: ListPageComponent},
    {path: 'plain', component: PlainPageComponent, data: {title: 'Plain'}},
  ];

  @Component({
    imports: [AppLayoutComponent, RouterOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-app-layout>
        <div cmnAppLayoutNotice class="notice">Offline</div>
        <router-outlet />
      </cmn-app-layout>
    `,
  })
  class ShellComponent {}

  let fixture: ComponentFixture<ShellComponent>;
  let router: Router;

  const host = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const titles = (): HTMLElement[] => Array.from(host().querySelectorAll('main h1'));
  const inlineTitle = (): HTMLElement | null =>
    host().querySelector('cmn-top-bar [data-inline-title]');

  async function go(url: string): Promise<void> {
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [provideRouter(ROUTES)],
    }).compileComponents();
    router = TestBed.inject(Router);
    declared.set('');
    fixture = TestBed.createComponent(ShellComponent);
    fixture.detectChanges();
  });

  it('draws the route title once, inside the page, and the shell steps aside', async () => {
    await go('/tasks');
    expect(titles().length).toBe(1);
    expect(titles()[0].closest('cmn-page')).not.toBeNull();
    expect(titles()[0].textContent?.trim()).toBe('Tasks');
    expect(inlineTitle()?.textContent?.trim()).toBe('Tasks');
  });

  it('hands the title back to the shell on a page without a template', async () => {
    await go('/tasks');
    await go('/plain');
    expect(titles().length).toBe(1);
    expect(titles()[0].closest('cmn-page')).toBeNull();
    expect(titles()[0].textContent?.trim()).toBe('Plain');
  });

  it('shows the title a page declares when its route declares none, in the bar too', async () => {
    await go('/declared');
    declared.set('Inbox');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(titles().map(title => title.textContent?.trim())).toEqual(['Inbox']);
    expect(inlineTitle()?.textContent?.trim()).toBe('Inbox');
  });

  it('puts the notices above the page title, inset by the page gutter', async () => {
    await go('/tasks');
    const notices = host().querySelector('[data-cmn-notices]') as HTMLElement;
    for (const cls of ['px-cmn-page-gutter', 'max-w-[1200px]', 'mx-auto']) {
      expect(notices.classList).toContain(cls);
    }
    // They scroll with the content: nothing pins them over the page.
    expect(notices.classList).not.toContain('sticky');
    const order = notices.compareDocumentPosition(titles()[0]);
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('collapses the page’s own title into the bar once it scrolls away', async () => {
    await go('/tasks');
    const main = host().querySelector('main') as HTMLElement;
    main.style.display = 'block';
    main.style.height = '400px';
    main.style.overflowY = 'auto';
    const settle = async (): Promise<void> => {
      await new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve)))
      );
      fixture.detectChanges();
    };
    await settle();
    expect(inlineTitle()?.classList).toContain('opacity-0');
    main.scrollTop = 600;
    await settle();
    expect(inlineTitle()?.classList).not.toContain('opacity-0');
  });

  it('releases the title when the page goes', async () => {
    const frame = fixture.debugElement
      .query(debug => debug.componentInstance instanceof AppLayoutComponent)
      .injector.get(PageFrameService);
    await go('/tasks');
    expect(frame.pageOwnsTitle()).toBe(true);
    expect(frame.titleElement()).toBe(titles()[0]);
    await go('/plain');
    expect(frame.pageOwnsTitle()).toBe(false);
    expect(frame.titleElement()).toBeNull();
  });
});

describe('PageFrameService', () => {
  it('keeps a newer page’s title when an older page clears its own', () => {
    const frame = new PageFrameService();
    const older = document.createElement('h1');
    const newer = document.createElement('h1');
    frame.setTitle(older, 'Old');
    frame.setTitle(newer, 'New');
    frame.clearTitle(older);
    expect(frame.titleElement()).toBe(newer);
    expect(frame.declaredTitle()).toBe('New');
    frame.clearTitle(newer);
    expect(frame.titleElement()).toBeNull();
    expect(frame.declaredTitle()).toBe('');
  });

  it('never counts below zero owners', () => {
    const frame = new PageFrameService();
    frame.release();
    expect(frame.pageOwnsTitle()).toBe(false);
    frame.claim();
    frame.claim();
    frame.release();
    expect(frame.pageOwnsTitle()).toBe(true);
  });

  it('reads the route title from the shell it is connected to', () => {
    const frame = new PageFrameService();
    expect(frame.routeTitle()).toBe('');
    const route = signal('Tasks');
    frame.connect(() => route());
    expect(frame.routeTitle()).toBe('Tasks');
    route.set('People');
    expect(frame.routeTitle()).toBe('People');
  });
});

describe('PageComponent reload (pull to refresh)', () => {
  @Component({
    imports: [PageComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-page [reload]="reload()" [reloading]="reloading()" title="Tasks">
        <p>Block</p>
      </cmn-page>
    `,
  })
  class ReloadHostComponent {
    public readonly reload = signal<(() => void) | undefined>(undefined);
    public readonly reloading = signal(false);
  }

  let fixture: ComponentFixture<ReloadHostComponent>;
  let service: CmnPullRefreshService;

  beforeEach(() => {
    service = TestBed.inject(CmnPullRefreshService);
    fixture = TestBed.createComponent(ReloadHostComponent);
    fixture.detectChanges();
  });

  it('registers no reload when the page gives none', () => {
    expect(service.available()).toBe(false);
  });

  it('registers its reload with the shell while the page is on screen', async () => {
    const reload = vi.fn<() => void>();
    fixture.componentInstance.reload.set(reload);
    fixture.detectChanges();
    expect(service.available()).toBe(true);

    await service.refresh();
    expect(reload).toHaveBeenCalledOnce();

    fixture.destroy();
    expect(service.available()).toBe(false);
  });

  it('follows a reload that changes, and withdraws it when it goes', async () => {
    const first = vi.fn<() => void>();
    const second = vi.fn<() => void>();
    fixture.componentInstance.reload.set(first);
    fixture.detectChanges();
    fixture.componentInstance.reload.set(second);
    fixture.detectChanges();
    await service.refresh();
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();

    fixture.componentInstance.reload.set(undefined);
    fixture.detectChanges();
    expect(service.available()).toBe(false);
  });

  it('holds the refresh while the page says it is reloading', async () => {
    fixture.componentInstance.reload.set(() => undefined);
    fixture.componentInstance.reloading.set(true);
    fixture.detectChanges();

    let settled = false;
    const done = service.refresh().then(() => (settled = true));
    await new Promise(resolve => setTimeout(resolve, motionDurationMs('long') + 20));
    expect(settled).toBe(false);

    fixture.componentInstance.reloading.set(false);
    fixture.detectChanges();
    await done;
    expect(settled).toBe(true);
  });

  it('ends the refresh when the page is destroyed while still reloading', async () => {
    fixture.componentInstance.reload.set(() => undefined);
    fixture.componentInstance.reloading.set(true);
    fixture.detectChanges();

    const done = service.refresh();
    fixture.destroy();
    await done;
    expect(service.refreshing()).toBe(false);
  });

  it('keeps holding when the reload starts loading after the page last rendered', async () => {
    fixture.componentInstance.reload.set(() => fixture.componentInstance.reloading.set(true));
    fixture.autoDetectChanges();

    let settled = false;
    const done = service.refresh().then(() => (settled = true));
    await new Promise(resolve => setTimeout(resolve, motionDurationMs('long') + 20));
    expect(settled).toBe(false);

    fixture.componentInstance.reloading.set(false);
    fixture.detectChanges();
    await done;
    expect(settled).toBe(true);
  });
});

describe('PageComponent chat', () => {
  @Component({
    imports: [PageComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-page #page [sessionsLabel]="label()" kind="chat" title="Ask Tasks">
        <div class="conversation">Conversation</div>
        <ul cmnPageSessions class="sessions">
          <li><button (click)="page.closeSessions()" class="pick" type="button">Pick</button></li>
        </ul>
      </cmn-page>
    `,
  })
  class ChatHostComponent {
    public readonly label = signal('Sessions');
  }

  let fixture: ComponentFixture<ChatHostComponent>;
  const page = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector('cmn-page') as HTMLElement;
  const column = (): HTMLElement => page().querySelector('[data-cmn-page-column]') as HTMLElement;
  const trigger = (): HTMLButtonElement =>
    page().querySelector('[data-cmn-page-title-row] button') as HTMLButtonElement;
  const panel = (): HTMLElement | null => document.querySelector('.cmn-drawer-panel');

  beforeEach(() => {
    fixture = TestBed.createComponent(ChatHostComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    document.querySelectorAll('.cdk-overlay-container').forEach(el => (el.innerHTML = ''));
  });

  it('marks a chat page with one column, the conversation, and no rail', () => {
    expect(page().getAttribute('data-cmn-page')).toBe('chat');
    expect(page().querySelectorAll('[data-cmn-page-column]')).toHaveLength(1);
    expect(column().querySelector('.conversation')).not.toBeNull();
  });

  it('is a fill page without being asked, its column filling the frame', () => {
    expect(page().hasAttribute('data-cmn-fill')).toBe(true);
    expect(page().classList).toContain('h-full');
    for (const cls of ['flex-1', 'min-h-0', 'min-w-0']) {
      expect(column().classList).toContain(cls);
    }
    expect(Array.from(column().classList).some(cls => cls.startsWith('max-w-'))).toBe(false);
  });

  it('does not draw the sessions beside the conversation', () => {
    expect(page().querySelector('.sessions')).toBeNull();
    expect(page().querySelector('[data-cmn-page-column="rail"]')).toBeNull();
  });

  it('puts the title and the button that opens the sessions in one row', () => {
    const row = page().querySelector('[data-cmn-page-title-row]') as HTMLElement;
    expect(row.querySelector('h1')?.textContent?.trim()).toBe('Ask Tasks');
    expect(trigger().textContent?.trim()).toBe('Sessions');
    expect(row.nextElementSibling).toBe(column());
  });

  it('names the button and the drawer by sessionsLabel', () => {
    fixture.componentInstance.label.set('Past chats');
    fixture.detectChanges();
    expect(trigger().textContent?.trim()).toBe('Past chats');

    trigger().click();
    fixture.detectChanges();
    expect(panel()?.querySelector('h2')?.textContent?.trim()).toBe('Past chats');
  });

  it('opens the sessions in a drawer, once however often the button is pressed', () => {
    trigger().click();
    trigger().click();
    fixture.detectChanges();
    expect(document.querySelectorAll('.cmn-drawer-panel')).toHaveLength(1);
    expect(panel()?.querySelector('.sessions')).not.toBeNull();
    expect(page().querySelector('.sessions')).toBeNull();
  });

  it('closes the drawer when a block calls closeSessions, and opens it again after', async () => {
    trigger().click();
    fixture.detectChanges();
    (panel()?.querySelector('.pick') as HTMLButtonElement).click();
    await new Promise(resolve => setTimeout(resolve, motionDurationMs('short') + 20));
    expect(panel()).toBeNull();

    trigger().click();
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
  });

  it('closes the drawer with the page', async () => {
    trigger().click();
    fixture.detectChanges();
    fixture.destroy();
    await new Promise(resolve => setTimeout(resolve, motionDurationMs('short') + 20));
    expect(panel()).toBeNull();
  });

  it('draws no sessions button on a kind without sessions', () => {
    const other = TestBed.createComponent(PageHostComponent);
    other.detectChanges();
    expect(
      (other.nativeElement as HTMLElement).querySelector('[data-cmn-page-title-row]')
    ).toBeNull();
    expect(PAGE_TEMPLATES.list.sessions).toBeUndefined();
    expect(PAGE_TEMPLATES.chat.sessions).toBe(true);
  });
});

describe('PageComponent split', () => {
  const PHONE = 390;
  const TABLET = 800;
  const SMALL_LAPTOP = 1100;
  const LAPTOP = 1280;

  /** The window's width as the page reads it: min-width queries answered against one number. */
  class WindowWidth {
    public readonly width = new BehaviorSubject(LAPTOP);
    public isMatched(query: string | string[]): boolean {
      return [query]
        .flat()
        .every(q => this.width.value >= Number(/min-width: (\d+)px/.exec(q)?.[1]));
    }
    public observe(query: string | string[]) {
      return this.width.pipe(
        map((): BreakpointState => ({matches: this.isMatched(query), breakpoints: {}}))
      );
    }
  }

  @Component({
    imports: [PageComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-page
        [(detailOpen)]="open"
        (selectStep)="move($event)"
        detailLabel="Transaction"
        kind="split"
        title="Transactions"
      >
        <ul class="rows">
          @for (name of names; track name; let i = $index) {
            <li>
              <button
                [attr.aria-current]="i === current() ? 'true' : null"
                class="row"
                type="button"
              >
                {{ name }}
              </button>
            </li>
          }
          <li><input class="search" type="text" /></li>
        </ul>
        <div cmnPageDetailEmpty class="summary">November by category</div>
        <div cmnPageDetail class="record">
          Coffee, €3.20 <button class="in-pane" type="button">Edit</button>
        </div>
      </cmn-page>
    `,
  })
  class SplitHostComponent {
    public readonly open = signal(false);
    public readonly steps: number[] = [];
    public readonly names = ['Coffee', 'Rent', 'Train'];
    public readonly current = signal(1);

    public move(by: 1 | -1): void {
      this.steps.push(by);
      this.current.update(i => Math.min(this.names.length - 1, Math.max(0, i + by)));
    }
  }

  let fixture: ComponentFixture<SplitHostComponent>;
  let size: WindowWidth;
  const root = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const pane = (): HTMLElement | null => root().querySelector('[data-cmn-page-pane]');
  const list = (): HTMLElement => root().querySelector('[data-cmn-page-list]') as HTMLElement;
  const drawer = (): HTMLElement | null => document.querySelector('.cmn-drawer-panel');
  const settle = (): Promise<unknown> =>
    new Promise(resolve => setTimeout(resolve, motionDurationMs('short') + 20));

  function press(target: Element, name: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {
      key: name,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function mount(width: number): void {
    size = new WindowWidth();
    size.width.next(width);
    TestBed.configureTestingModule({providers: [{provide: BreakpointObserver, useValue: size}]});
    fixture = TestBed.createComponent(SplitHostComponent);
    fixture.detectChanges();
  }

  afterEach(() => {
    fixture.destroy();
    document.querySelectorAll('.cdk-overlay-container').forEach(el => (el.innerHTML = ''));
  });

  describe('from 1280px', () => {
    beforeEach(() => mount(LAPTOP));

    it('draws a 420px list and a pane beside it, and no drawer', () => {
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      expect(list().classList).toContain('xl:w-[420px]');
      expect(pane()?.querySelector('.record')?.textContent).toContain('Coffee');
      expect(pane()?.getAttribute('aria-label')).toBe('Transaction');
      expect(list().nextElementSibling).toBe(pane());
      expect(drawer()).toBeNull();
    });

    it('shows the empty-state blocks in the pane while nothing is open, and the record once one is', () => {
      expect(pane()?.querySelector('.summary')?.textContent).toContain('November by category');
      expect(pane()?.querySelector('.record')).toBeNull();
      expect(pane()?.querySelector('[aria-label="Close details"]')).toBeNull();

      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      expect(pane()?.querySelector('.summary')).toBeNull();
      expect(pane()?.querySelector('.record')).not.toBeNull();
    });

    it('lets a tall record scroll inside the pane', () => {
      expect(pane()?.classList).toContain('overflow-y-auto');
      expect(pane()?.classList).toContain('sticky');
      expect(pane()?.classList).toContain('max-h-[calc(100dvh-8rem)]');
    });

    it('puts the close button in a full-width row, so it sits inside the pane column', () => {
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      const button = pane()?.querySelector('[aria-label="Close details"]') as HTMLElement;
      const row = button.closest('.justify-end') as HTMLElement;
      expect(row.parentElement?.getAttribute('data-cmn-page-column')).toBe('pane');
    });

    it('closes the open record with the pane close button', () => {
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      (pane()?.querySelector('[aria-label="Close details"]') as HTMLElement).click();
      fixture.detectChanges();
      expect(fixture.componentInstance.open()).toBe(false);
    });

    it('closes the open record on Esc from the pane and from the list, but not from a field', () => {
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      press(root().querySelector('.search') as Element, 'Escape');
      expect(fixture.componentInstance.open()).toBe(true);
      press(root().querySelector('.row') as Element, 'Escape');
      expect(fixture.componentInstance.open()).toBe(false);

      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      press(pane()?.querySelector('.record') as Element, 'Escape');
      expect(fixture.componentInstance.open()).toBe(false);
    });

    it('puts focus back on the chosen list row when Esc closes the record', () => {
      const row = root().querySelector('.row[aria-current="true"]') as HTMLButtonElement;
      (root().querySelector('.row') as HTMLButtonElement).focus();
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      const inPane = pane()?.querySelector('.in-pane') as HTMLButtonElement;
      inPane.focus();
      expect(document.activeElement).toBe(inPane);
      press(inPane, 'Escape');
      expect(document.activeElement).toBe(row);
    });

    it('turns ArrowDown and ArrowUp in the list into one step each, and stops the page scrolling', () => {
      const down = press(root().querySelector('.row') as Element, 'ArrowDown');
      press(root().querySelector('.row') as Element, 'ArrowUp');
      expect(fixture.componentInstance.steps).toEqual([1, -1]);
      expect(down.defaultPrevented).toBe(true);
    });

    it('moves focus to the newly chosen row after a step, so the next arrow steps again', async () => {
      const first = root().querySelector('.row') as HTMLButtonElement;
      first.focus();
      press(first, 'ArrowDown');
      fixture.detectChanges();
      await fixture.whenStable();
      const rows = root().querySelectorAll<HTMLElement>('.row');
      expect(rows[2].getAttribute('aria-current')).toBe('true');
      expect(document.activeElement).toBe(rows[2]);
    });

    it('leaves arrows alone in a field, with a modifier, and outside the list', () => {
      press(root().querySelector('.search') as Element, 'ArrowDown');
      press(root().querySelector('.row') as Element, 'ArrowDown', {shiftKey: true});
      press(root().querySelector('.row') as Element, 'ArrowDown', {metaKey: true});
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      press(pane()?.querySelector('.record') as Element, 'ArrowDown');
      expect(fixture.componentInstance.steps).toEqual([]);
    });
  });

  describe('below 1280px', () => {
    beforeEach(() => mount(TABLET));

    it('does not step the selection with the arrow keys, which the drawer has no list beside it for', () => {
      press(root().querySelector('.row') as Element, 'ArrowDown');
      expect(fixture.componentInstance.steps).toEqual([]);
    });

    it('draws no pane and opens the record in the drawer', () => {
      expect(pane()).toBeNull();
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      expect(drawer()?.querySelector('.record')).not.toBeNull();
      expect(drawer()?.querySelector('h2')?.textContent?.trim()).toBe('Transaction');
      expect(drawer()?.querySelector('[data-cmn-page-detail-drawer]')?.classList).toContain(
        'px-cmn-6'
      );
      expect(root().querySelector('.record')).toBeNull();
    });

    it('clears the open record when the reader closes the drawer', async () => {
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      document.body.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      await settle();
      expect(drawer()).toBeNull();
      expect(fixture.componentInstance.open()).toBe(false);
    });

    it('keeps the drawer on a 1100px window, where a pane beside the sidebar would be too narrow', () => {
      size.width.next(SMALL_LAPTOP);
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      expect(pane()).toBeNull();
      expect(drawer()?.querySelector('.record')).not.toBeNull();
    });

    it('moves an open record into the pane when the window grows, and back when it shrinks', async () => {
      fixture.componentInstance.open.set(true);
      fixture.detectChanges();
      expect(drawer()).not.toBeNull();

      size.width.next(LAPTOP);
      fixture.detectChanges();
      await settle();
      expect(drawer()).toBeNull();
      expect(fixture.componentInstance.open()).toBe(true);
      expect(pane()?.querySelector('.record')).not.toBeNull();

      size.width.next(PHONE);
      fixture.detectChanges();
      expect(pane()).toBeNull();
      expect(drawer()?.querySelector('.record')).not.toBeNull();
    });
  });
});
