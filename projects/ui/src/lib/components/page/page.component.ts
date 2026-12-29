import {BreakpointObserver} from '@angular/cdk/layout';
import {NgTemplateOutlet} from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  type TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {toSignal} from '@angular/core/rxjs-interop';
import {map} from 'rxjs';

import {CmnDrawerService} from '../../services/drawer/drawer.service';
import {
  CmnPullRefreshService,
  type CmnReloadHook,
} from '../../services/pull-refresh/pull-refresh.service';
import {CMN_MEDIA_XL} from '../../tokens/breakpoints';
import {PageFrameService} from '../app-layout/page-frame';
import {ButtonComponent} from '../button/button.component';
import {CMN_DRAWER_DATA} from '../drawer/drawer-config';
import {CmnDrawerRef} from '../drawer/drawer-ref';

/**
 * The page archetype a routed screen is built on. Each kind owns the composition: its reading
 * width and the columns content may start on. Every kind has an entry in `PAGE_TEMPLATES`.
 */
export type PageKind = 'list' | 'detail' | 'form' | 'settings' | 'overview' | 'chat' | 'split';

/** What one kind of page decides: how wide its main column runs, and whether a rail sits beside it. */
interface PageTemplate {
  /** Width classes of the main column, which starts on the page's left edge. */
  readonly column: string;
  /**
   * Width classes of the rail, the second column, for a kind that has one. It holds the blocks the
   * page marks `cmnPageRail`, beside the main column from xl (1280px) up and under it below that;
   * a page that marks none has no rail, and its main column runs the frame's width.
   */
  readonly rail?: string;
  /** The kind is a full-height column whose content takes the remaining height, `fill` or not. */
  readonly fill?: true;
  /**
   * The kind keeps a list of sibling threads (a chat's sessions) in a drawer, opened from a
   * button beside the title; the blocks the page marks `cmnPageSessions` fill it.
   */
  readonly sessions?: true;
  /**
   * The kind is a list with a detail pane: the main column is the list, and the blocks the page
   * marks `cmnPageDetail` fill a pane beside it from `xl` (1280px) up and a drawer below that.
   */
  readonly split?: true;
}

/**
 * The single-column kinds are one column on the page's left edge; they differ in how wide it
 * reads. The overview (a main column and a rail) and the split page (a list and a pane) are the
 * multi-column kinds.
 *
 * - List (640px): the HIG inset-grouped list. A text field at full column width stays inside the
 *   screen check's stretched-input limit.
 * - Detail (720px): one record read top to bottom, its facts, related rows and actions. A
 *   key-value list's value column needs the extra room more than a row does.
 * - Form (640px): fields at full column width, so no field is wider than the stretched-input limit
 *   and the eye runs down one edge from label to label.
 * - Settings (720px): settings sections, whose heading column sits beside the controls from md up
 *   and still leaves a select or a text field its own width.
 * - Chat (the frame's width): one conversation filling the page, from under the title to the
 *   bottom of the screen. The list of earlier sessions is never a second column: it opens as a
 *   drawer (a bottom sheet on a phone, a side panel from md) from a button beside the title.
 * - Split (420px list from xl): the list of a list-and-pane page. Below xl it is the list kind's
 *   640px column and the detail opens in the drawer; from xl the 420px list and a pane that takes
 *   the rest of the frame's width sit side by side.
 * - Overview (1200px): a dashboard. The main column takes the frame's whole width (the shell's
 *   1200px cap less the gutter), for a card grid or a chart, and a 320px rail of secondary blocks
 *   sits beside it from xl up. Below xl the rail stacks under the main column on the same edge.
 */
export const PAGE_TEMPLATES: Readonly<Record<PageKind, PageTemplate>> = {
  list: {column: 'max-w-[640px]'},
  detail: {column: 'max-w-[720px]'},
  form: {column: 'max-w-[640px]'},
  settings: {column: 'max-w-[720px]'},
  overview: {column: 'xl:min-w-0 xl:flex-1', rail: 'xl:w-[320px] xl:shrink-0'},
  chat: {column: 'min-w-0', fill: true, sessions: true},
  split: {column: 'max-w-[640px] xl:w-[420px] xl:max-w-none xl:shrink-0', split: true},
};

const HOST_CLASSES = 'block';
// Full-height column: a phone page grows with its content unless it
// holds a `cmn-page-scroll`, which needs the host bounded at every width.
const HOST_FILL_CLASSES = 'flex min-h-full flex-col md:h-full has-[cmn-page-scroll]:h-full';
/**
 * A kind whose content is one surface that fills the screen (a chat) bounds the host on a phone
 * too: its own scroller, not the page, takes the overflow, and its input stays at the bottom.
 */
const HOST_BOUNDED_CLASSES = 'flex h-full min-h-full flex-col';
/** The frame: the shell's 1200px cap with the page gutter inside it, on every side. */
const FRAME_CLASSES = 'mx-auto w-full max-w-[1200px] p-cmn-page-gutter';
const FRAME_FILL_CLASSES = 'flex min-h-0 flex-1 flex-col';
const TITLE_TEXT_CLASSES = 'font-headline text-cmn-3xl break-words font-semibold text-text-primary';
const TITLE_CLASSES = `mb-cmn-title-gap ${TITLE_TEXT_CLASSES}`;
/** A page with a sessions drawer: the title and the button that opens it share one row. */
const TITLE_ROW_CLASSES = 'mb-cmn-title-gap flex items-start justify-between gap-cmn-4';
/** The detail drawer's width from md up; a phone gets the bottom sheet. */
const DETAIL_DRAWER_WIDTH = '480px';
/**
 * The list and its pane: stacked never (the pane is not drawn below xl), side by side from there.
 * `cmn-page-columns` names the row for the route scan, as the overview's does.
 */
const SPLIT_ROW_CLASSES = 'cmn-page-columns flex items-start gap-cmn-section-gap';
/**
 * A fill split page bounds the row to the space below the title, and the list takes the row's
 * whole height, so a `cmn-page-scroll` in the list is the scroller and `main` is not. The list
 * stretches with `self-stretch`, not the fill column's `flex-1`: in a row `flex-1` grows it
 * sideways too, past its 420px.
 */
const SPLIT_ROW_FILL_CLASSES = 'min-h-0 flex-1';
const SPLIT_LIST_FILL_CLASSES = 'min-h-0 self-stretch';
/** The pane takes the rest of the row's width and scrolls a record taller than its cap. */
const PANE_CLASSES =
  'min-w-0 flex-1 overflow-y-auto rounded-cmn-role-surface bg-surface-card p-cmn-4';
/**
 * Beside a list that `main` scrolls, the pane stays in view and is capped at what the window shows
 * below the top bar (the bar and two gutters are under 8rem), so the record's end never waits for
 * the end of the list.
 */
const PANE_STICKY_CLASSES = 'sticky top-cmn-page-gutter max-h-[calc(100dvh-8rem)]';
/** In a fill split page nothing scrolls the row, so the pane is capped at the row's height. */
const PANE_FILL_CLASSES = 'max-h-full';
/** Keys that belong to a field, not to the list: the arrows move a caret or a value there. */
const FIELD_SELECTOR = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';
/** The sessions drawer's width from md up; a phone gets the bottom sheet, which spans the screen. */
const SESSIONS_DRAWER_WIDTH = '360px';
/** Top-level blocks stack a section apart; a tighter pair (a field and its chips) is one block. */
const COLUMN_CLASSES = 'flex w-full flex-col gap-cmn-section-gap';
const COLUMN_FILL_CLASSES = 'min-h-0 flex-1';
/**
 * The main column and the rail: stacked a section apart, side by side from xl up. `cmn-page-columns`
 * names the row for the route scan (`PAGE_COLUMNS_CLASS` in `@lifekit-hq/tokens/screen`), which
 * accepts the template's own rail beside a body that runs on below the fold.
 */
const COLUMNS_CLASSES = 'cmn-page-columns flex flex-col gap-cmn-section-gap xl:flex-row';
/**
 * Beside each other, the columns align at the top and each is as tall as its content. A fill page
 * stretches them to the row instead: the row is bounded to the space below the title, and a
 * column that is only as tall as its content would let a `cmn-page-scroll` in it grow past that
 * space, so `main` would scroll rather than the list.
 */
const COLUMNS_ALIGN_START = 'xl:items-start';
const COLUMNS_ALIGN_STRETCH = 'xl:items-stretch';
/** A rail the page puts nothing in takes no room, so the main column runs the frame's width. */
const RAIL_CLASSES = 'empty:hidden';

/**
 * A drawer's body: the template it is given, projected into the overlay. The sessions drawer of a
 * chat page and the detail drawer of a split page both use it.
 */
@Component({
  selector: 'cmn-page-sessions',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-container [ngTemplateOutlet]="sessions" />',
})
export class PageSessionsComponent {
  protected readonly sessions = inject<TemplateRef<unknown>>(CMN_DRAWER_DATA);
}

/**
 * The page template: the root of every routed page. It owns what no part can: the gutter (16px on a
 * phone, 32px from md), the reading width, the large title on the page's one left edge with the
 * title gap under it (none while the shell's `desktopTitleBar` option carries the title in the top
 * bar), and the section rhythm between top-level blocks (`--cmn-*` page rhythm
 * tokens). The page sets no padding, margin or width of its own; it projects its blocks.
 *
 * Inside `cmn-app-layout` the title is the one the route declares (`data.title`): the page draws it
 * and the shell, which would otherwise draw it above the page, steps aside but still collapses it
 * into the top bar on scroll. `title` names a page whose route declares none.
 *
 * `kind` picks the template (`PAGE_TEMPLATES`), `list` by default:
 *
 * - `list`: rows grouped in `cmn-list-section`s under an add field or a filter (640px). Body copy
 *   in any kind (an intro, a disclaimer) goes in `cmn-prose`, which caps its line length.
 * - `detail`: one record: its status, its facts in a `cmn-description-list`, related rows, then its
 *   own actions; Edit and the back chevron (the route's `parent`) live in the top bar (720px).
 * - `form`: a new or edited record. Make the `<form>` `display: contents` (`class="contents"`) so
 *   each field is a top-level block and the template sets the rhythm between them; fields run the
 *   full width, one under another, and the actions close the column (640px).
 * - `settings`: `cmn-settings-section`s in the standard order, then the danger zone and Sign out;
 *   each section draws its divider a section gap below its content (720px).
 * - `overview`: a dashboard: a card grid or a chart in the main column, which runs the frame's width
 *   (1200px less the gutter), and secondary blocks marked `cmnPageRail` (a plain attribute on each
 *   top-level block) in a 320px rail beside it from xl up, under it below xl. Only a kind with a
 *   rail draws `cmnPageRail` blocks.
 * - `chat`: one conversation (`cmn-chat`, `class="min-h-0 flex-1"`) filling the page under the
 *   title; the page is a fill page. The sessions list is the blocks marked `cmnPageSessions`: they
 *   are not drawn in the page but in a drawer, which a "Sessions" button beside the title opens
 *   (`sessionsLabel` names it), so no second panel ever sits on the left. A block that picks a
 *   session calls `closeSessions()` (`<cmn-page #page>`, `exportAs: 'cmnPage'`).
 *
 * - `split`: a list with a detail pane. The list is the page's blocks, 420px wide from xl (1280px)
 *   with the pane beside it; the pane holds the blocks marked `cmnPageDetail` once a record is open
 *   (`[(detailOpen)]`), under a close button, and scrolls on its own when the record is taller than
 *   the window. While none is open it holds the blocks marked `cmnPageDetailEmpty` (a summary, a
 *   hint); those are drawn nowhere else.
 *   Below xl there is no pane: the same blocks open in the drawer (a bottom sheet on a phone, a
 *   side panel from md), and closing the drawer clears `detailOpen`. With focus in the list,
 *   ArrowDown and ArrowUp emit `selectStep` (not while typing in a field), and Esc closes the
 *   record from the list or the pane and puts focus back on the list row that had it. The app owns the selection; the page owns where the detail is drawn.
 *
 * `reload` makes a tab root pull to refresh (Apple HIG, Refreshing content): hand it the function
 * that fetches the page's data again, usually a store method (`[reload]="store.load"`), and the
 * shell's pull gesture calls it and keeps its indicator up while it runs. `reloading` is the
 * store's busy flag (`store.isLoading()`): the indicator then stays until it clears, which a
 * method that returns nothing cannot say itself. Only a tab root pulls; the page on a pushed
 * screen has no gesture to wire.
 *
 * Each kind has golden screens in Storybook (Templates/List, Detail, Form, Settings, Overview, Chat
 * and Split).
 *
 * `fill` makes it a full-height column whose content can take the remaining height (a
 * `cmn-page-scroll` list), as a fill page does. On an overview that holds from xl up
 * too, where the main column and the rail stretch to the row's height. On a split page the list
 * takes the row's height at every width and the pane is capped at it, so the list's
 * `cmn-page-scroll` and the pane each scroll on their own and what sits above the list stays put.
 *
 * The host carries `data-cmn-page="<kind>"`, the main column `data-cmn-page-column`, the rail
 * `data-cmn-page-column="rail"` and a split page's pane `data-cmn-page-column="pane"`, which the screen check (`@lifekit-hq/tokens/screen`) reads to know
 * the columns content may start on.
 */
@Component({
  selector: 'cmn-page',
  exportAs: 'cmnPage',
  imports: [ButtonComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
    '[attr.data-cmn-page]': 'kind()',
    // The shell bounds its page frame to the space below the title when a fill page is showing
    '[attr.data-cmn-fill]': 'filled() ? "" : null',
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin($event)',
  },
  template: `
    <div [class]="frameClasses()">
      @if (hasSessions()) {
        <div [class]="titleRowClasses" data-cmn-page-title-row>
          @if (titleText(); as text) {
            <h1 #title [class]="titleTextClasses" data-cmn-page-title>{{ text }}</h1>
          }
          <cmn-button
            (clicked)="openSessions()"
            class="ml-auto shrink-0"
            icon="History"
            size="sm"
            variant="secondary"
            >{{ sessionsLabel() }}</cmn-button
          >
        </div>
      } @else if (titleText(); as text) {
        <h1 #title [class]="titleClasses" data-cmn-page-title>{{ text }}</h1>
      }
      @if (isSplit()) {
        <div [class]="splitRowClasses()">
          <div #list [class]="columnClasses()" data-cmn-page-column data-cmn-page-list>
            <ng-container [ngTemplateOutlet]="main" />
          </div>
          @if (wide()) {
            <section [attr.aria-label]="detailLabel()" [class]="paneClasses()" data-cmn-page-pane>
              <!-- The column is inside the padding, so its blocks start on the column's own edge -->
              <div class="flex flex-col gap-cmn-group-gap" data-cmn-page-column="pane">
                @if (detailOpen()) {
                  <!-- A full-width row, so the button sits inside the column's edges -->
                  <div class="flex justify-end">
                    <cmn-button
                      (clicked)="closeDetail()"
                      aria-label="Close details"
                      icon="X"
                      size="sm"
                      variant="ghost"
                    />
                  </div>
                  <ng-container [ngTemplateOutlet]="detail" />
                } @else {
                  <ng-container [ngTemplateOutlet]="detailEmpty" />
                }
              </div>
            </section>
          }
        </div>
      } @else if (hasRail()) {
        <div [class]="columnsClasses()">
          <div [class]="columnClasses()" data-cmn-page-column>
            <ng-container [ngTemplateOutlet]="main" />
          </div>
          <div [class]="railClasses()" data-cmn-page-column="rail">
            <ng-content select="[cmnPageRail]" />
          </div>
        </div>
      } @else {
        <div [class]="columnClasses()" data-cmn-page-column>
          <ng-container [ngTemplateOutlet]="main" />
        </div>
      }
    </div>
    <ng-template #main><ng-content /></ng-template>
    <ng-template #sessions><ng-content select="[cmnPageSessions]" /></ng-template>
    <ng-template #detail><ng-content select="[cmnPageDetail]" /></ng-template>
    <!-- The drawer draws no padding of its own around its body, so the record gets the title's inset -->
    <ng-template #detailDrawer>
      <div class="px-cmn-6 pt-cmn-4 pb-cmn-6" data-cmn-page-detail-drawer>
        <ng-container [ngTemplateOutlet]="detail" />
      </div>
    </ng-template>
    <ng-template #detailEmpty><ng-content select="[cmnPageDetailEmpty]" /></ng-template>
  `,
})
export class PageComponent {
  private readonly frame = inject(PageFrameService, {optional: true});
  private readonly drawer = inject(CmnDrawerService);
  private readonly injector = inject(Injector);
  private sessionsRef: CmnDrawerRef | null = null;
  private readonly sessionsTemplate = viewChild<TemplateRef<unknown>>('sessions');
  private readonly listColumn = viewChild<ElementRef<HTMLElement>>('list');
  private lastListFocus: HTMLElement | null = null;
  private readonly detailTemplate = viewChild<TemplateRef<unknown>>('detailDrawer');
  private readonly breakpoints = inject(BreakpointObserver);
  private detailRef: CmnDrawerRef | null = null;
  /**
   * Drawers the page closed itself (the window grew to a pane). A drawer reports its close after
   * its exit animation, so the reader's close is told apart by the ref, not by when it happens.
   */
  private readonly closedByPage = new WeakSet<CmnDrawerRef>();
  private readonly titleRef = viewChild<ElementRef<HTMLElement>>('title');
  private readonly template = computed(() => PAGE_TEMPLATES[this.kind()]);

  public readonly kind = input<PageKind>('list');
  /** The large title when the route declares none in its data (or outside `cmn-app-layout`). */
  public readonly title = input<string>('');
  public readonly fill = input(false, {transform: booleanAttribute});
  /** Names the button that opens the sessions drawer, and the drawer, on a kind that has one. */
  public readonly sessionsLabel = input<string>('Sessions');
  /**
   * On a `split` page: a record is open. `[(detailOpen)]` is two-way: the app sets it when a row
   * is chosen, and the page clears it when the reader closes the drawer or presses Esc.
   */
  public readonly detailOpen = model(false);
  /** Names the pane and the drawer on a `split` page. */
  public readonly detailLabel = input<string>('Details');
  /**
   * On a `split` page: ArrowDown (`1`) or ArrowUp (`-1`) was pressed with focus in the list, outside
   * any field. The app moves its selection one row and sets `detailOpen`; the page never knows the rows.
   */
  public readonly selectStep = output<1 | -1>();
  /** Reloads the page's data when a tab root is pulled down (see above). */
  public readonly reload = input<CmnReloadHook | undefined>(undefined);
  /** The reload is still running; the pull's indicator stays up while it is. */
  public readonly reloading = input(false, {transform: booleanAttribute});

  protected readonly titleClasses = TITLE_CLASSES;
  protected readonly titleTextClasses = TITLE_TEXT_CLASSES;
  protected readonly titleRowClasses = TITLE_ROW_CLASSES;

  /** The route's title wins, so the top bar and the page always show the same one. */
  protected readonly titleText = computed(() =>
    this.frame?.titleInBar() ? '' : this.frame?.routeTitle() || this.title()
  );

  protected readonly filled = computed(() => this.fill() || !!this.template().fill);

  protected readonly hasSessions = computed(() => !!this.template().sessions);

  protected readonly hostClasses = computed(() => {
    if (this.template().fill) {
      return HOST_BOUNDED_CLASSES;
    }
    return this.fill() ? HOST_FILL_CLASSES : HOST_CLASSES;
  });

  protected readonly frameClasses = computed(() =>
    this.filled() ? `${FRAME_CLASSES} ${FRAME_FILL_CLASSES}` : FRAME_CLASSES
  );

  protected readonly isSplit = computed(() => !!this.template().split);

  /** The window is at least `xl` wide: the pane is beside the list, not in a drawer. */
  protected readonly wide = toSignal(
    this.breakpoints.observe(CMN_MEDIA_XL).pipe(map(state => state.matches)),
    {initialValue: this.breakpoints.isMatched(CMN_MEDIA_XL)}
  );

  protected readonly hasRail = computed(() => !!this.template().rail);

  protected readonly columnClasses = computed(() => {
    const fill = this.isSplit() ? SPLIT_LIST_FILL_CLASSES : COLUMN_FILL_CLASSES;
    return [COLUMN_CLASSES, this.template().column, this.filled() ? fill : '']
      .filter(Boolean)
      .join(' ');
  });

  protected readonly splitRowClasses = computed(() =>
    this.filled() ? `${SPLIT_ROW_CLASSES} ${SPLIT_ROW_FILL_CLASSES}` : SPLIT_ROW_CLASSES
  );

  protected readonly paneClasses = computed(
    () => `${this.filled() ? PANE_FILL_CLASSES : PANE_STICKY_CLASSES} ${PANE_CLASSES}`
  );

  protected readonly columnsClasses = computed(() =>
    this.filled()
      ? `${COLUMNS_CLASSES} ${COLUMNS_ALIGN_STRETCH} ${COLUMN_FILL_CLASSES}`
      : `${COLUMNS_CLASSES} ${COLUMNS_ALIGN_START}`
  );

  protected readonly railClasses = computed(
    () => `${COLUMN_CLASSES} ${RAIL_CLASSES} ${this.template().rail}`
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.closeSessions();
      this.closeDetailDrawer();
    });
    effect(() => {
      const inDrawer = this.isSplit() && !this.wide() && this.detailOpen();
      untracked(() => (inDrawer ? this.openDetailDrawer() : this.closeDetailDrawer()));
    });
    const pullRefresh = inject(CmnPullRefreshService);
    effect(onCleanup => {
      const reload = this.reload();
      if (reload) {
        onCleanup(pullRefresh.register(reload, {busy: this.reloading}));
      }
    });
    const frame = this.frame;
    if (!frame) {
      return;
    }
    // Claimed at creation, before the shell renders the route, so its own title never flashes.
    frame.claim();
    effect(onCleanup => {
      const element = this.titleRef()?.nativeElement ?? null;
      if (!element) {
        if (frame.titleInBar() && this.title()) {
          frame.declare(this.title());
          onCleanup(() => frame.declare(''));
        }
        return;
      }
      frame.setTitle(element, this.title());
      onCleanup(() => frame.clearTitle(element));
    });
    inject(DestroyRef).onDestroy(() => frame.release());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.isSplit() || event.defaultPrevented) {
      return;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (event.key === 'Escape') {
      const inPage = target?.closest('[data-cmn-page-pane], [data-cmn-page-list]');
      if (this.wide() && this.detailOpen() && inPage && !target?.closest(FIELD_SELECTOR)) {
        event.preventDefault();
        this.closeDetail();
      }
      return;
    }
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
    const plain = !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
    if (
      step &&
      plain &&
      this.wide() &&
      target?.closest('[data-cmn-page-list]') &&
      !target.closest(FIELD_SELECTOR)
    ) {
      event.preventDefault();
      this.selectStep.emit(step);
      // The parent moves the selection; focus follows it so the next arrow key steps again
      afterNextRender(() => this.currentRow()?.focus(), {injector: this.injector});
    }
  }

  /**
   * Closes the pane's record and puts focus back in the list, on the row that last had it: the
   * pane's content is removed, and focus left there would fall to the document and end the
   * arrow keys until the reader clicked a row.
   */
  public closeDetail(): void {
    const list = this.listColumn()?.nativeElement;
    const back =
      this.currentRow() ??
      (this.lastListFocus?.isConnected && list?.contains(this.lastListFocus)
        ? this.lastListFocus
        : list?.querySelector<HTMLElement>('button, a[href], [tabindex]'));
    this.detailOpen.set(false);
    back?.focus();
  }

  private currentRow(): HTMLElement | null {
    return (
      this.listColumn()?.nativeElement.querySelector<HTMLElement>('[aria-current="true"]') ?? null
    );
  }

  protected onFocusin(event: FocusEvent): void {
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('[data-cmn-page-list]')) {
      this.lastListFocus = target;
    }
  }

  private openDetailDrawer(): void {
    const template = this.detailTemplate();
    if (!template || this.detailRef) {
      return;
    }
    const ref = this.drawer.open(PageSessionsComponent, {
      title: this.detailLabel(),
      data: template,
      width: DETAIL_DRAWER_WIDTH,
    });
    this.detailRef = ref;
    ref.afterClosed().subscribe(() => {
      if (this.detailRef === ref) {
        this.detailRef = null;
      }
      if (!this.closedByPage.has(ref)) {
        this.detailOpen.set(false);
      }
    });
  }

  private closeDetailDrawer(): void {
    const ref = this.detailRef;
    if (ref) {
      this.closedByPage.add(ref);
      this.detailRef = null;
      ref.close();
    }
  }

  /** Opens the sessions list in a drawer: a bottom sheet on a phone, a side panel from md. */
  public openSessions(): void {
    const template = this.sessionsTemplate();
    if (!template || this.sessionsRef) {
      return;
    }
    const ref = this.drawer.open(PageSessionsComponent, {
      title: this.sessionsLabel(),
      data: template,
      width: SESSIONS_DRAWER_WIDTH,
    });
    this.sessionsRef = ref;
    ref.afterClosed().subscribe(() => {
      this.sessionsRef = null;
    });
  }

  /** Closes the sessions drawer, as a block does once it has switched to the session picked. */
  public closeSessions(): void {
    this.sessionsRef?.close();
  }
}
