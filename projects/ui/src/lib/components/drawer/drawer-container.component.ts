import {_IdGenerator} from '@angular/cdk/a11y';
import {CdkDialogContainer} from '@angular/cdk/dialog';
import {CdkPortalOutlet} from '@angular/cdk/portal';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';

import {CmnSheetDrag} from '../../sheet-drag/sheet-drag';
import {PHONE_HIT_AREA_CLASSES} from '../../tokens/hit-area';
import {IconComponent} from '../icon/icon.component';
import {CmnDrawerRef} from './drawer-ref';

// 32px drawn, at least --size-touch pressed on a phone.
const CLOSE_CLASSES =
  'flex h-8 w-8 items-center justify-center rounded-cmn-role-control text-text-secondary transition-colors ' +
  `hover:bg-surface-raised hover:text-text-primary ${PHONE_HIT_AREA_CLASSES}`;

// The grabber is 32px drawn and presses as at least --size-touch tall on a phone.
const GRABBER_CLASSES = `cmn-drawer-grabber flex h-cmn-8 w-full items-center justify-center ${PHONE_HIT_AREA_CLASSES}`;

type DrawerState = 'entering' | 'open' | 'closing';

/** The heights a bottom sheet rests at: up to half the viewport, or nearly all of it. */
export type CmnSheetStop = 'half' | 'full';

@Component({
  selector: 'cmn-drawer-container',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkPortalOutlet, IconComponent],
  host: {
    '[class.cmn-drawer--open]': 'isOpen',
    '[class.cmn-drawer--closing]': 'isClosing',
    '[class.cmn-drawer--sheet]': 'sheet()',
    '[class.cmn-drawer--full]': "sheet() && stop() === 'full'",
    '[class.cmn-drawer--dragging]': 'dragging()',
    '[style.transform]': 'dragTransform()',
  },
  template: `
    <div
      class="cmn-drawer-shell flex h-full min-h-0 flex-1 flex-col bg-surface-card"
      style="min-width: 0"
    >
      <div
        [class.touch-none]="sheet()"
        (pointercancel)="onDragCancel()"
        (pointerdown)="onDragStart($event)"
        (pointermove)="onDragMove($event)"
        (pointerup)="onDragEnd()"
        class="shrink-0"
      >
        @if (sheet()) {
          <!-- Grabber: tap it to cycle the half and full stops, pull the sheet down to dismiss it -->
          <div class="flex justify-center" data-testid="drawer-handle">
            <button
              [attr.aria-label]="stop() === 'half' ? 'Expand sheet' : 'Collapse sheet'"
              [class]="grabberClasses"
              (click)="onGrabberClick($event)"
              type="button"
            >
              <span class="h-1 w-10 rounded-full bg-border-strong" aria-hidden="true"></span>
            </button>
          </div>
        }
        <!-- Header -->
        <div
          class="flex items-center justify-between border-b border-border-default px-cmn-6 py-cmn-4"
        >
          <h2 [id]="titleId" class="text-cmn-md font-semibold text-text-primary">
            {{ title() }}
          </h2>
          <button [class]="closeClasses" (click)="drawerRef.close()" aria-label="Close drawer">
            <cmn-icon name="X" size="sm" />
          </button>
        </div>
      </div>
      <!-- Body -->
      <div
        class="min-h-0 flex-1 overflow-y-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus"
        tabindex="0"
      >
        <ng-template cdkPortalOutlet />
      </div>
    </div>
  `,
})
export class CmnDrawerContainerComponent extends CdkDialogContainer implements AfterViewInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private state: DrawerState = 'entering';
  private readonly sheetDrag = new CmnSheetDrag({
    enabled: () => this.sheet() && !this.isClosing,
    dismissible: () => !this.disableClose(),
    dismiss: () => this.drawerRef.close(),
    tap: () => this.cycleStop(),
  });

  public readonly title = signal('');
  /** Bottom-sheet presentation (phone width); set by `CmnDrawerService`. */
  public readonly sheet = signal(false);
  /** Where the sheet rests: `half` (content up to half the viewport) or `full`. */
  public readonly stop = signal<CmnSheetStop>('half');
  public readonly disableClose = signal(false);
  public readonly dragging = this.sheetDrag.dragging;
  public readonly dragOffset = this.sheetDrag.offset;
  public readonly dragTransform = this.sheetDrag.transform;
  public readonly drawerRef = inject(CmnDrawerRef);
  public readonly portalOutlet = viewChild.required(CdkPortalOutlet);

  protected readonly closeClasses = CLOSE_CLASSES;
  protected readonly grabberClasses = GRABBER_CLASSES;
  /** The title's id: the drawer, a modal dialog, takes its accessible name from its heading. */
  protected readonly titleId = inject(_IdGenerator).getId('cmn-drawer-title-');

  constructor() {
    super();
    this._addAriaLabelledBy(this.titleId);
  }

  public get isOpen(): boolean {
    return this.state === 'open';
  }

  public get isClosing(): boolean {
    return this.state === 'closing';
  }

  public onDragStart(event: PointerEvent): void {
    const target = event.target as Element | null;
    if (target?.closest('button:not(.cmn-drawer-grabber)')) {
      return;
    }
    this.sheetDrag.start(event, !!target?.closest('.cmn-drawer-grabber'));
  }

  public onDragMove(event: PointerEvent): void {
    this.sheetDrag.move(event);
  }

  public onDragEnd(): void {
    this.sheetDrag.end();
  }

  public onDragCancel(): void {
    this.sheetDrag.cancel();
  }

  /** Keyboard activation of the grabber; a pointer tap is handled in `onDragEnd`. */
  public onGrabberClick(event: MouseEvent): void {
    if (event.detail === 0) {
      this.cycleStop();
    }
  }

  public cycleStop(): void {
    this.stop.update(stop => (stop === 'half' ? 'full' : 'half'));
  }

  public ngAfterViewInit(): void {
    requestAnimationFrame(() => {
      this.state = 'open';
      this.cdr.markForCheck();
    });

    this.drawerRef.beforeClose$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      this.state = 'closing';
      this.cdr.markForCheck();
    });
  }
}
