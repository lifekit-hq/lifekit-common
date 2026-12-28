import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';
import {afterEach, beforeEach, describe, expect, it, type Mock, vi} from 'vitest';
import {userEvent} from 'vitest/browser';

import {CmnListMotionDirective} from '../../directives/list-motion/list-motion.directive';
import {type CmnRowSwipeAction, ListItemRowComponent} from './list-item-row.component';

describe('ListItemRowComponent', () => {
  let fixture: ComponentFixture<ListItemRowComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListItemRowComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ListItemRowComponent);
    fixture.componentRef.setInput('label', 'Netflix');
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should be a block host', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('block');
  });

  it('should render the label text', () => {
    const row: HTMLElement = fixture.nativeElement.querySelector('div');
    expect(row.textContent).toContain('Netflix');
  });

  it('should not render a sublabel by default', () => {
    const labelWrapper: HTMLElement = fixture.nativeElement.querySelector('.flex-1');
    const divs: NodeListOf<HTMLElement> = labelWrapper.querySelectorAll('div');
    expect(divs.length).toBe(1);
  });

  it('should render the sublabel when provided', () => {
    fixture.componentRef.setInput('sublabel', 'Video streaming');
    fixture.detectChanges();
    const labelWrapper: HTMLElement = fixture.nativeElement.querySelector('.flex-1');
    const divs: NodeListOf<HTMLElement> = labelWrapper.querySelectorAll('div');
    expect(divs.length).toBe(2);
    expect(divs[1].textContent?.trim()).toBe('Video streaming');
  });

  function rowEl(): HTMLElement {
    return fixture.nativeElement.querySelector('div');
  }

  function labelEl(): HTMLElement {
    return fixture.nativeElement.querySelector('.flex-1 > div');
  }

  it('should not fade the row or mute its avatar by default', () => {
    expect(rowEl().className).not.toContain('opacity');
    expect(rowEl().className).not.toContain('grayscale');
    expect(labelEl().classList).toContain('text-text-primary');
  });

  it('should recolour the label instead of fading the row when dimmed', () => {
    fixture.componentRef.setInput('sublabel', 'Video streaming');
    fixture.componentRef.setInput('dimmed', true);
    fixture.detectChanges();
    expect(rowEl().className).not.toContain('opacity');
    expect(labelEl().classList).toContain('text-text-secondary');
    expect(labelEl().classList).not.toContain('text-text-primary');
    const sublabel: HTMLElement = fixture.nativeElement.querySelectorAll('.flex-1 > div')[1];
    // The sublabel keeps its readable grade: a disabled-grade colour would fall under 4.5:1.
    expect(sublabel.classList).toContain('text-text-secondary');
    expect(sublabel.classList).not.toContain('text-text-disabled');
  });

  it('should desaturate the avatar slot when dimmed, never fade it under its text contrast', () => {
    fixture.componentRef.setInput('dimmed', true);
    fixture.detectChanges();
    expect(rowEl().className).toContain('[&>[avatar]]:grayscale');
    expect(rowEl().className).not.toContain('opacity');
  });

  it('should restore the full-strength colours when dimmed changes back to false', () => {
    fixture.componentRef.setInput('dimmed', true);
    fixture.detectChanges();
    fixture.componentRef.setInput('dimmed', false);
    fixture.detectChanges();
    expect(rowEl().className).not.toContain('[&>[avatar]]');
    expect(labelEl().classList).toContain('text-text-primary');
  });

  it('should have the flex layout classes on the row div', () => {
    const row: HTMLElement = fixture.nativeElement.querySelector('div');
    expect(row.classList).toContain('flex');
    expect(row.classList).toContain('items-center');
    expect(row.classList).toContain('px-cmn-4');
    expect(row.classList).toContain('py-cmn-3');
  });

  it('should draw the hairline divider on the host, where the last-row rule sees the sibling rows', () => {
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('border-b');
    expect(host.classList).toContain('border-border-default');
    expect(host.className).toContain('border-b-0');
    expect(rowEl().className).not.toContain('border-b');
  });

  it('should render no trailing action by default', () => {
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });

  it('should render a plain row, not a button, by default', () => {
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
    expect(rowEl().className).not.toContain('cursor-pointer');
    expect(rowEl().className).not.toContain('focus-visible:ring-2');
  });
});

describe('ListItemRowComponent — action mode', () => {
  let fixture: ComponentFixture<ListItemRowComponent>;
  let activated: Mock<() => void>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListItemRowComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ListItemRowComponent);
    fixture.componentRef.setInput('label', 'Manual holding');
    fixture.componentRef.setInput('sublabel', 'Opens the editor');
    fixture.componentRef.setInput('action', true);
    activated = vi.fn<() => void>();
    fixture.componentInstance.activated.subscribe(activated);
    fixture.detectChanges();
  });

  function buttonEl(): HTMLButtonElement {
    return fixture.nativeElement.querySelector('button');
  }

  it('should render the whole row as one native button', () => {
    const button = buttonEl();
    expect(button).toBeTruthy();
    expect(button.type).toBe('button');
    expect(button.hasAttribute('role')).toBe(false);
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(1);
    expect(button.textContent).toContain('Manual holding');
    expect(button.textContent).toContain('Opens the editor');
  });

  it('should keep the row layout and add the focus ring and pressed state', () => {
    const button = buttonEl();
    for (const cls of ['flex', 'items-center', 'px-cmn-4', 'py-cmn-3', 'w-full']) {
      expect(button.classList).toContain(cls);
    }
    expect(button.className).toContain('focus-visible:ring-border-focus');
    expect(button.className).toContain('active:bg-surface-raised');
    expect(button.querySelector('.flex-1 > div')?.classList).toContain('text-text-primary');
  });

  it('should emit activated on click', async () => {
    await userEvent.click(buttonEl());
    expect(activated).toHaveBeenCalledTimes(1);
  });

  it('should emit activated on Enter and on Space', async () => {
    buttonEl().focus();
    await userEvent.keyboard('{Enter}');
    expect(activated).toHaveBeenCalledTimes(1);
    await userEvent.keyboard(' ');
    expect(activated).toHaveBeenCalledTimes(2);
  });

  it('should still dim an action row', () => {
    fixture.componentRef.setInput('dimmed', true);
    fixture.detectChanges();
    expect(buttonEl().className).toContain('[&>[avatar]]:grayscale');
    expect(buttonEl().querySelector('.flex-1 > div')?.classList).toContain('text-text-secondary');
  });

  it('should fall back to a plain row when action turns off', () => {
    fixture.componentRef.setInput('action', false);
    fixture.detectChanges();
    expect(buttonEl()).toBeNull();
    expect(fixture.nativeElement.querySelector('div')?.textContent).toContain('Manual holding');
  });
});

@Component({
  imports: [ListItemRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-list-item-row label="Spotify">
      <div avatar data-testid="avatar">SP</div>
      <div meta data-testid="meta">Next: Jan 1</div>
      <div amount data-testid="amount">$9.99</div>
      <div actions data-testid="actions">
        <button>Dismiss</button>
      </div>
    </cmn-list-item-row>
  `,
})
class ListItemRowHostComponent {}

describe('ListItemRowComponent — content projection', () => {
  let fixture: ComponentFixture<ListItemRowHostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListItemRowHostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ListItemRowHostComponent);
    fixture.detectChanges();
  });

  it('should project avatar slot content', () => {
    const avatar: HTMLElement | null =
      fixture.nativeElement.querySelector('[data-testid="avatar"]');
    expect(avatar).toBeTruthy();
    expect(avatar?.textContent?.trim()).toBe('SP');
  });

  it('should project meta slot content', () => {
    const meta: HTMLElement | null = fixture.nativeElement.querySelector('[data-testid="meta"]');
    expect(meta).toBeTruthy();
    expect(meta?.textContent?.trim()).toBe('Next: Jan 1');
  });

  it('should project amount slot content', () => {
    const amount: HTMLElement | null =
      fixture.nativeElement.querySelector('[data-testid="amount"]');
    expect(amount).toBeTruthy();
    expect(amount?.textContent?.trim()).toBe('$9.99');
  });

  it('should project actions slot content', () => {
    const actions: HTMLElement | null =
      fixture.nativeElement.querySelector('[data-testid="actions"]');
    expect(actions).toBeTruthy();
    const btn: HTMLButtonElement | null = actions?.querySelector('button') ?? null;
    expect(btn?.textContent?.trim()).toBe('Dismiss');
  });
});

@Component({
  imports: [ListItemRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-list-item-row
      [action]="action"
      (activated)="activated = activated + 1"
      (trailingAction)="trailing = trailing + 1"
      label="Oat milk"
      trailingIcon="Ellipsis"
    />
    <cmn-list-item-row label="Bananas" trailingIcon="Ellipsis" trailingLabel="Item options" />
  `,
})
class TrailingHostComponent {
  public action = false;
  public activated = 0;
  public trailing = 0;
}

describe('ListItemRowComponent — trailing action', () => {
  let fixture: ComponentFixture<TrailingHostComponent>;

  function rows(): HTMLElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('cmn-list-item-row'));
  }

  function trailingOf(row: HTMLElement): HTMLButtonElement {
    return row.querySelector('button[aria-label]') as HTMLButtonElement;
  }

  function create(action: boolean): void {
    fixture = TestBed.createComponent(TrailingHostComponent);
    fixture.componentInstance.action = action;
    fixture.detectChanges();
  }

  it('draws a borderless, touch-sized icon button at the row end', () => {
    create(false);
    const button = trailingOf(rows()[0]);
    expect(button.type).toBe('button');
    expect(button.className).toContain('size-cmn-touch');
    expect(button.className).toContain('text-text-secondary');
    expect(button.className).not.toMatch(/(^|\s)border(\s|-)/);
    expect(button.textContent?.trim()).toBe('');
    expect(button.querySelector('cmn-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(rows()[0].querySelector('div')?.lastElementChild).toBe(button);
  });

  it('names the action after the row unless a label is given', () => {
    create(false);
    expect(trailingOf(rows()[0]).getAttribute('aria-label')).toBe('More for Oat milk');
    expect(trailingOf(rows()[1]).getAttribute('aria-label')).toBe('Item options');
  });

  it('emits trailingAction on press without activating a plain row', async () => {
    create(false);
    await userEvent.click(trailingOf(rows()[0]));
    expect(fixture.componentInstance.trailing).toBe(1);
    expect(fixture.componentInstance.activated).toBe(0);
  });

  it('sits beside an action row button, never inside it', async () => {
    create(true);
    const row = rows()[0];
    const buttons = Array.from(row.querySelectorAll('button'));
    expect(buttons.length).toBe(2);
    const [rowButton, trailing] = buttons;
    expect(rowButton.contains(trailing)).toBe(false);
    expect(rowButton.className).toContain('flex-1');
    await userEvent.click(trailing);
    expect(fixture.componentInstance.trailing).toBe(1);
    expect(fixture.componentInstance.activated).toBe(0);
    await userEvent.click(rowButton);
    expect(fixture.componentInstance.activated).toBe(1);
  });
});

@Component({
  imports: [ListItemRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-list-item-row
      [swipeLeading]="leading"
      [swipeTrailing]="trailing"
      [action]="true"
      (swipeLeadingAction)="log.push('leading')"
      (swipeTrailingAction)="log.push('trailing')"
      (activated)="log.push('activated')"
      label="Oat milk"
    />
    <button id="elsewhere" type="button">Elsewhere</button>
  `,
})
class SwipeHostComponent {
  public leading: CmnRowSwipeAction | null = {label: 'Done', icon: 'Check', tone: 'positive'};
  public trailing: CmnRowSwipeAction | null = {label: 'Remove', icon: 'Trash2', tone: 'danger'};
  public log: string[] = [];
}

describe('ListItemRowComponent — swipe actions', () => {
  const TRAY_PX = 80;
  let fixture: ComponentFixture<SwipeHostComponent>;

  function create(host: Partial<SwipeHostComponent> = {}): void {
    fixture = TestBed.createComponent(SwipeHostComponent);
    Object.assign(fixture.componentInstance, host);
    fixture.detectChanges();
    // The unit run loads no Tailwind: give each tray the width its classes would.
    fixture.nativeElement
      .querySelectorAll('[data-swipe-tray]')
      .forEach((tray: HTMLElement) => (tray.style.width = `${TRAY_PX}px`));
  }

  function surface(): HTMLElement {
    return fixture.nativeElement.querySelector('.touch-pan-y');
  }

  function trayButton(name: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label^="${name}"]`);
  }

  function touch(type: string, x: number, y = 0): void {
    surface().dispatchEvent(
      new PointerEvent(type, {clientX: x, clientY: y, pointerType: 'touch', bubbles: true})
    );
    fixture.detectChanges();
  }

  function swipeBy(x: number): void {
    touch('pointerdown', 0);
    touch('pointermove', x);
    touch('pointerup', x);
  }

  it('lays no absolutely positioned element in a swipeable row, whichever trays it has', () => {
    // The design judge reads an `absolute` element in a row below the fold as clipped by the app
    // shell (`clipped-overflow-container`), on the shell's wrappers rather than on the row, so a
    // tray is placed in the frame's grid cell instead. The unit run has no stylesheet, so the
    // classes are what can be checked here; the route scan over `Templates/List` (`with-swipe`)
    // judges the rendered page.
    create();
    const positioned = [...(fixture.nativeElement as HTMLElement).querySelectorAll('*')].filter(
      element => /\b(absolute|fixed|sticky)\b/.test(element.getAttribute('class') ?? '')
    );
    expect(positioned).toEqual([]);
    expect(fixture.nativeElement.querySelectorAll('[data-swipe-tray]').length).toBe(2);
  });

  it('draws a row with no swipe action exactly as before', () => {
    const plain = TestBed.createComponent(ListItemRowComponent);
    plain.componentRef.setInput('label', 'Oat milk');
    plain.detectChanges();
    expect(plain.nativeElement.querySelector('.touch-pan-y')).toBeNull();
    expect(plain.nativeElement.querySelectorAll('button').length).toBe(0);
  });

  it('keeps a tray button for each action, named by the row, with the visible word first', () => {
    create();
    expect(trayButton('Done').getAttribute('aria-label')).toBe('Done Oat milk');
    expect(trayButton('Done').textContent).toContain('Done');
    expect(trayButton('Remove').getAttribute('aria-label')).toBe('Remove Oat milk');
    expect(trayButton('Remove').className).toContain('bg-status-error');
    expect(trayButton('Done').className).toContain('bg-status-success');
  });

  it('paints a tray only on the side the surface uncovers, keeping its button in the tab order', () => {
    create();
    const tray = (name: string): HTMLElement => trayButton(name).parentElement as HTMLElement;
    const painted = (name: string): boolean => tray(name).classList.contains('opacity-100');
    expect([painted('Done'), painted('Remove')]).toEqual([false, false]);
    expect(tray('Done').classList.contains('opacity-0')).toBe(true);

    swipeBy(TRAY_PX);
    expect([painted('Done'), painted('Remove')]).toEqual([true, false]);
    expect(surface().style.transform).toBe(`translateX(${TRAY_PX}px)`);

    trayButton('Done').click();
    fixture.detectChanges();
    swipeBy(-TRAY_PX);
    expect([painted('Done'), painted('Remove')]).toEqual([false, true]);

    // Transparent, never removed from focus or the accessibility tree.
    for (const name of ['Done', 'Remove']) {
      expect(tray(name).className).not.toMatch(/\b(hidden|invisible)\b/);
      expect(tray(name).hasAttribute('inert')).toBe(false);
      expect(trayButton(name).tabIndex).toBe(0);
    }
  });

  it('keeps a tray reachable by keyboard and screen reader when the visible control does another job', () => {
    // The row button opens the detail; Remove and Done are not what it does, so neither tray is inert.
    create();
    for (const name of ['Done', 'Remove']) {
      expect((trayButton(name).parentElement as HTMLElement).hasAttribute('inert')).toBe(false);
    }
    const reachable = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')]
      .filter(button => !button.closest('[inert]'))
      .map(button => button.getAttribute('aria-label'));
    expect(reachable).toContain('Done Oat milk');
    expect(reachable).toContain('Remove Oat milk');
  });

  it('keeps only the closed tray whose action the row already shows out of the tab order', () => {
    create({trailing: {label: 'Remove', icon: 'Trash2', tone: 'danger', duplicated: true}});
    expect((trayButton('Remove').parentElement as HTMLElement).hasAttribute('inert')).toBe(true);
    expect((trayButton('Done').parentElement as HTMLElement).hasAttribute('inert')).toBe(false);
  });

  it('lets a duplicated tray take a tap once a swipe has opened it', () => {
    create({trailing: {label: 'Remove', icon: 'Trash2', tone: 'danger', duplicated: true}});
    swipeBy(-TRAY_PX);
    expect((trayButton('Remove').parentElement as HTMLElement).hasAttribute('inert')).toBe(false);
    trayButton('Remove').click();
    expect(fixture.componentInstance.log).toEqual(['trailing']);
  });

  it('fades a tray with the slide, but not while a finger drags or for reduced motion', () => {
    create();
    const tray = trayButton('Done').parentElement as HTMLElement;
    expect(tray.className).toContain('transition-opacity');
    expect(tray.className).toContain('motion-reduce:transition-none');
    touch('pointerdown', 0);
    touch('pointermove', TRAY_PX / 4);
    expect(tray.className).not.toContain('transition-opacity');
    expect(tray.className).toContain('opacity-100');
    touch('pointerup', TRAY_PX / 4);
    expect(tray.className).toContain('transition-opacity');
    expect(tray.className).toContain('opacity-0');
  });

  it('paints the tray a focused button sits in, since focus slides the row open', () => {
    create();
    trayButton('Remove').focus();
    fixture.detectChanges();
    expect((trayButton('Remove').parentElement as HTMLElement).className).toContain('opacity-100');
  });

  it('draws a neutral action in the accent when it names no tone', () => {
    create({leading: {label: 'Read', icon: 'Check'}, trailing: null});
    expect(trayButton('Read').className).toContain('bg-accent-default');
    expect(fixture.nativeElement.querySelectorAll('[data-swipe-tray]').length).toBe(1);
  });

  it('slides open on a swipe toward the end and emits the leading action from its button', () => {
    create();
    swipeBy(TRAY_PX);
    expect(surface().style.transform).toBe(`translateX(${TRAY_PX}px)`);
    trayButton('Done').click();
    fixture.detectChanges();
    expect(fixture.componentInstance.log).toEqual(['leading']);
    expect(surface().style.transform).toBe('');
  });

  it('slides open on a swipe toward the start and emits the trailing action from its button', () => {
    create();
    swipeBy(-TRAY_PX);
    expect(surface().style.transform).toBe(`translateX(-${TRAY_PX}px)`);
    trayButton('Remove').click();
    expect(fixture.componentInstance.log).toEqual(['trailing']);
  });

  it('stays shut when a swipe is short, and moves with the finger meanwhile', () => {
    create();
    touch('pointerdown', 0);
    touch('pointermove', TRAY_PX / 4);
    expect(surface().className).not.toContain('transition-transform');
    touch('pointerup', TRAY_PX / 4);
    expect(surface().style.transform).toBe('');
    expect(surface().className).toContain('transition-transform');
  });

  it('snaps instead of sliding for a reader who asked for reduced motion', () => {
    create();
    expect(surface().className).toContain('motion-reduce:transition-none');
  });

  it('does not open toward a side with no action', () => {
    create({trailing: null});
    swipeBy(-TRAY_PX);
    expect(surface().style.transform).toBe('');
  });

  it('opens when focus reaches a tray button, and shuts when focus leaves it', () => {
    create();
    trayButton('Remove').focus();
    fixture.detectChanges();
    expect(surface().style.transform).toBe(`translateX(-${TRAY_PX}px)`);
    fixture.nativeElement.querySelector('#elsewhere').focus();
    fixture.detectChanges();
    expect(surface().style.transform).toBe('');
  });

  it('shuts on Escape', () => {
    create();
    trayButton('Done').focus();
    fixture.detectChanges();
    trayButton('Done').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    fixture.detectChanges();
    expect(surface().style.transform).toBe('');
  });

  it('shuts when the reader touches anywhere else, but not on the row itself', () => {
    create();
    swipeBy(TRAY_PX);
    document.body.dispatchEvent(new PointerEvent('pointerdown', {pointerType: 'touch'}));
    fixture.detectChanges();
    expect(surface().style.transform).toBe('');
  });

  it("moves focus to the row's visible control when Escape shuts a row focus is open on", () => {
    create();
    trayButton('Done').focus();
    fixture.detectChanges();
    trayButton('Done').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    fixture.detectChanges();
    expect(document.activeElement).toBe(surface().querySelector('button'));
  });

  it('moves focus to the visible control after a tray action, so it never rests on a covered button', () => {
    create();
    trayButton('Remove').focus();
    fixture.detectChanges();
    trayButton('Remove').click();
    fixture.detectChanges();
    expect(fixture.componentInstance.log).toEqual(['trailing']);
    expect(surface().style.transform).toBe('');
    expect(document.activeElement).toBe(surface().querySelector('button'));
  });

  it('shuts an open row on a tap without activating it, and activates once it is shut', () => {
    create();
    swipeBy(-TRAY_PX);
    const rowButton = surface().querySelector('button') as HTMLButtonElement;
    const tap = (): void => {
      touch('pointerdown', 0);
      touch('pointerup', 0);
      rowButton.dispatchEvent(new MouseEvent('click', {detail: 1, bubbles: true}));
    };
    tap();
    fixture.detectChanges();
    expect(surface().style.transform).toBe('');
    expect(fixture.componentInstance.log).toEqual([]);

    tap();
    expect(fixture.componentInstance.log).toEqual(['activated']);
  });

  it('still activates from the keyboard after a touch that was taken over closed the row', () => {
    create();
    swipeBy(-TRAY_PX);
    const rowButton = surface().querySelector('button') as HTMLButtonElement;
    touch('pointerdown', 0);
    touch('pointercancel', 0);
    rowButton.click();
    expect(fixture.componentInstance.log).toEqual(['activated']);
  });

  it('keeps the row pressable: a plain tap activates it', async () => {
    create();
    await userEvent.click(surface().querySelector('button') as HTMLButtonElement);
    expect(fixture.componentInstance.log).toEqual(['activated']);
  });
});

@Component({
  imports: [ListItemRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-list-item-row
      [swipeTrailing]="trailing"
      (swipeTrailingAction)="log.push('trailing')"
      label="AAPL"
      sublabel="Never drawn: the body replaces it"
    >
      <div body>
        <a (click)="log.push('link'); $event.preventDefault()" href="#dossier">AAPL</a>
        <p>First line of the note.</p>
        <p>Second line of the note, which wraps instead of truncating.</p>
      </div>
      <span amount>$190</span>
    </cmn-list-item-row>
  `,
})
class BodyHostComponent {
  public trailing: CmnRowSwipeAction | null = null;
  public log: string[] = [];
}

describe('ListItemRowComponent — projected body', () => {
  const TRAY_PX = 80;
  let fixture: ComponentFixture<BodyHostComponent>;

  function create(trailing: CmnRowSwipeAction | null = null): void {
    fixture = TestBed.createComponent(BodyHostComponent);
    fixture.componentInstance.trailing = trailing;
    fixture.detectChanges();
    fixture.nativeElement
      .querySelectorAll('[data-swipe-tray]')
      .forEach((tray: HTMLElement) => (tray.style.width = `${TRAY_PX}px`));
  }

  const text = (): string => fixture.nativeElement.textContent;
  const link = (): HTMLAnchorElement => fixture.nativeElement.querySelector('a');
  const surface = (): HTMLElement => fixture.nativeElement.querySelector('.touch-pan-y');

  function touch(type: string, x: number): void {
    surface().dispatchEvent(
      new PointerEvent(type, {clientX: x, clientY: 0, pointerType: 'touch', bubbles: true})
    );
    fixture.detectChanges();
  }

  it('draws the body in place of the label and sublabel, keeping the other slots', () => {
    create();
    expect(text()).toContain('Second line of the note');
    expect(text()).not.toContain('Never drawn');
    expect(text()).toContain('$190');
    expect(link().closest('.flex-1')).not.toBeNull();
  });

  it('lets the body wrap: nothing in it is truncated', () => {
    create();
    expect(fixture.nativeElement.querySelector('.truncate')).toBeNull();
  });

  it('keeps a link in the body clickable in a plain row', () => {
    create();
    link().click();
    expect(fixture.componentInstance.log).toEqual(['link']);
  });

  it('swipes a row with a body, naming the action after the label', () => {
    create({label: 'Remove', icon: 'Trash2', tone: 'danger'});
    const remove = fixture.nativeElement.querySelector(
      'button[aria-label="Remove AAPL"]'
    ) as HTMLButtonElement;
    expect(remove).not.toBeNull();
    touch('pointerdown', 0);
    touch('pointermove', -TRAY_PX);
    touch('pointerup', -TRAY_PX);
    expect(surface().style.transform).toBe(`translateX(-${TRAY_PX}px)`);
    remove.click();
    expect(fixture.componentInstance.log).toEqual(['trailing']);
  });

  it('shuts an open row on a tap on its link without following the link', () => {
    create({label: 'Remove', icon: 'Trash2', tone: 'danger'});
    touch('pointerdown', 0);
    touch('pointermove', -TRAY_PX);
    touch('pointerup', -TRAY_PX);
    const tap = (): void => {
      touch('pointerdown', 0);
      touch('pointerup', 0);
      link().dispatchEvent(new MouseEvent('click', {detail: 1, bubbles: true, cancelable: true}));
    };
    tap();
    expect(surface().style.transform).toBe('');
    expect(fixture.componentInstance.log).toEqual([]);

    tap();
    expect(fixture.componentInstance.log).toEqual(['link']);
  });
});

@Component({
  imports: [ListItemRowComponent, CmnListMotionDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div cmnListMotion="cmn-list-item-row" style="position: relative">
      @for (id of ids(); track id) {
        <cmn-list-item-row [label]="'Row ' + id" />
      }
    </div>
  `,
})
class MotionListHostComponent {
  public readonly ids = signal<number[]>([1, 2, 3, 4, 5]);
}

describe('ListItemRowComponent — divider while a row leaves', () => {
  let fixture: ComponentFixture<MotionListHostComponent>;
  let style: HTMLStyleElement;

  /**
   * Tailwind is not compiled in the unit run, so the divider rules are rebuilt from the classes
   * the row really carries: the `border-b` hairline, and the arbitrary-variant class that clears
   * it, whose selector is read off the class and applied in the browser's own selector engine.
   */
  function dividerRules(): string {
    const probe = TestBed.createComponent(ListItemRowComponent);
    probe.componentRef.setInput('label', 'probe');
    probe.detectChanges();
    const variant = (probe.nativeElement as HTMLElement).className
      .split(' ')
      .find(cls => cls.startsWith('[&:'));
    expect(variant).toBeTruthy();
    const selector = (variant ?? '')
      .replace(/^\[/, '')
      .replace(/\]:border-b-0$/, '')
      .replaceAll('_', ' ')
      .replace('&', 'cmn-list-item-row');
    return `cmn-list-item-row { border-bottom: 1px solid red; } ${selector} { border-bottom-width: 0; }`;
  }

  const rows = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('cmn-list-item-row'));
  const live = (): HTMLElement[] => rows().filter(row => !row.hasAttribute('inert'));
  const ghosts = (): HTMLElement[] => rows().filter(row => row.hasAttribute('inert'));
  const border = (row: HTMLElement): string => getComputedStyle(row).borderBottomWidth;

  async function change(ids: number[]): Promise<void> {
    fixture.componentInstance.ids.set(ids);
    fixture.detectChanges();
    await Promise.resolve();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({imports: [MotionListHostComponent]});
    style = document.createElement('style');
    style.textContent = dividerRules();
    document.head.appendChild(style);
    fixture = TestBed.createComponent(MotionListHostComponent);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    style.remove();
    fixture.nativeElement.remove();
  });

  it('draws a hairline under every row but the last at rest', () => {
    expect(live().map(border)).toEqual(['1px', '1px', '1px', '1px', '0px']);
  });

  it('gives the last row no hairline while a middle row fades out after it', async () => {
    await change([1, 3, 4, 5]);
    expect(ghosts()).toHaveLength(1);
    expect(live().map(border)).toEqual(['1px', '1px', '1px', '0px']);
  });

  it('gives the new last row no hairline while the last row fades out', async () => {
    await change([1, 2, 3, 4]);
    expect(ghosts()).toHaveLength(1);
    expect(live().map(border)).toEqual(['1px', '1px', '1px', '0px']);
  });
});

describe('ListItemRowComponent selected', () => {
  function render(selected: boolean): HTMLButtonElement {
    const fixture = TestBed.createComponent(ListItemRowComponent);
    fixture.componentRef.setInput('label', 'Book the boiler service');
    fixture.componentRef.setInput('action', true);
    fixture.componentRef.setInput('selected', selected);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('button') as HTMLButtonElement;
  }

  beforeEach(() => TestBed.configureTestingModule({imports: [ListItemRowComponent]}));

  it('marks the chosen row current and tints it', () => {
    const row = render(true);
    expect(row.getAttribute('aria-current')).toBe('true');
    expect(row.classList).toContain('bg-cmn-nav-active');
  });

  it('leaves an unchosen row as it was', () => {
    const row = render(false);
    expect(row.hasAttribute('aria-current')).toBe(false);
    expect(row.classList).not.toContain('bg-cmn-nav-active');
  });
});
