import {Dialog} from '@angular/cdk/dialog';
import {BreakpointObserver} from '@angular/cdk/layout';
import {Overlay, type OverlayRef, type PositionStrategy} from '@angular/cdk/overlay';
import {type ComponentType} from '@angular/cdk/portal';
import {computed, inject, Injectable, signal} from '@angular/core';
import {distinctUntilChanged, map, skip, startWith, takeUntil} from 'rxjs';

import {CMN_DRAWER_DATA, type CmnDrawerOpenConfig} from '../../components/drawer/drawer-config';
import {CmnDrawerContainerComponent} from '../../components/drawer/drawer-container.component';
import {CmnDrawerRef} from '../../components/drawer/drawer-ref';
import {CMN_MEDIA_MD} from '../../tokens/breakpoints';

const DEFAULT_WIDTH = '480px';
const SHEET_PANEL_CLASS = 'cmn-drawer-panel--sheet';

interface DrawerLayout {
  width: string;
  height: string;
  positionStrategy: PositionStrategy;
}

@Injectable({providedIn: 'root'})
export class CmnDrawerService {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly breakpoints = inject(BreakpointObserver);
  private readonly openSheets = signal(0);

  /**
   * True while a drawer is open in its bottom-sheet layout. Floating chrome (the shell's FAB
   * slot) hides on it, so nothing sits over a sheet's rows.
   */
  public readonly sheetOpen = computed<boolean>(() => this.openSheets() > 0);

  public open<R = unknown, D = unknown, C = unknown>(
    component: ComponentType<C>,
    config: CmnDrawerOpenConfig<D> = {}
  ): CmnDrawerRef<R> {
    const drawerRef = new CmnDrawerRef<R>();
    const mode = config.mode ?? 'responsive';
    const sheet =
      mode === 'sheet' || (mode === 'responsive' && !this.breakpoints.isMatched(CMN_MEDIA_MD));

    const refProvider = {provide: CmnDrawerRef, useValue: drawerRef};

    // A drawer is a modal dialog. CDK's dialog traps focus in it, moves focus in when it opens and
    // back to the opener when it closes, and hides the page behind it from assistive technology,
    // keeping that one record across every open drawer and cmn-dialog.
    const dialogRef = this.dialog.open<R, D, C>(component, {
      ...this.layout(config, sheet),
      hasBackdrop: true,
      backdropClass: 'cmn-drawer-backdrop',
      panelClass: sheet ? ['cmn-drawer-panel', SHEET_PANEL_CLASS] : 'cmn-drawer-panel',
      scrollStrategy: this.overlay.scrollStrategies.block(),
      ariaModal: true,
      // The drawer itself takes focus, as a bottom sheet does: its title is read first, and content
      // that focuses one of its own fields keeps that focus.
      autoFocus: 'dialog',
      // CDK would remove the drawer at once on Escape or a scrim click; the ref closes it after its
      // exit animation instead (below).
      disableClose: true,
      // CDK would remove the drawer on a history change, skipping its exit animation; the code that
      // opened it decides when it closes.
      closeOnNavigation: false,
      container: {type: CmnDrawerContainerComponent, providers: () => [refProvider]},
      providers: [refProvider, {provide: CMN_DRAWER_DATA, useValue: config.data ?? null}],
    });

    // The ref disposes the overlay, which closes the CDK dialog with it.
    drawerRef.overlayRef = dialogRef.overlayRef;
    // CDK closes a drawer by itself only when told to, as by `Dialog.closeAll()`. The ref still
    // reports that close, so `afterClosed` fires and `sheetOpen` stops counting it.
    dialogRef.closed.subscribe(() => drawerRef.close());

    let counted = sheet;
    if (counted) {
      this.openSheets.update(n => n + 1);
    }
    const setCounted = (next: boolean): void => {
      if (next !== counted) {
        counted = next;
        this.openSheets.update(n => n + (next ? 1 : -1));
      }
    };
    drawerRef.beforeClose$.subscribe({complete: () => setCounted(false)});

    dialogRef.backdropClick.subscribe(() => {
      if (!config.disableClose) {
        drawerRef.close();
      }
    });

    dialogRef.keydownEvents.subscribe(e => {
      if (e.key === 'Escape' && !config.disableClose) {
        drawerRef.close();
      }
    });

    const container = dialogRef.containerInstance as CmnDrawerContainerComponent;
    container.title.set(config.title ?? '');
    container.sheet.set(sheet);
    container.disableClose.set(config.disableClose ?? false);

    if (mode === 'responsive') {
      // Re-lay out an open drawer when the viewport crosses `md` (rotation, resize).
      this.breakpoints
        .observe(CMN_MEDIA_MD)
        .pipe(
          map(state => !state.matches),
          startWith(sheet),
          distinctUntilChanged(),
          skip(1),
          takeUntil(drawerRef.beforeClose$)
        )
        .subscribe(isSheet => {
          this.applyLayout(dialogRef.overlayRef, config, isSheet);
          setCounted(isSheet);
          container.sheet.set(isSheet);
        });
    }

    return drawerRef;
  }

  private layout(config: CmnDrawerOpenConfig, sheet: boolean): DrawerLayout {
    const position = this.overlay.position().global();
    return sheet
      ? {width: '100%', height: '', positionStrategy: position.bottom().left()}
      : {
          width: config.width ?? DEFAULT_WIDTH,
          height: '100%',
          positionStrategy: position.right().top(),
        };
  }

  private applyLayout(overlayRef: OverlayRef, config: CmnDrawerOpenConfig, sheet: boolean): void {
    const {width, height, positionStrategy} = this.layout(config, sheet);
    overlayRef.updateSize({width, height});
    overlayRef.updatePositionStrategy(positionStrategy);
    if (sheet) {
      overlayRef.addPanelClass(SHEET_PANEL_CLASS);
    } else {
      overlayRef.removePanelClass(SHEET_PANEL_CLASS);
    }
  }
}
