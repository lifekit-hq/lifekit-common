import {BreakpointObserver} from '@angular/cdk/layout';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {PinnedBreakpointObserver} from '../../services/shell/pinned-breakpoints';
import {AppLayoutComponent} from './app-layout.component';

const STATUS_BAR = 47;

/** The frame is pinned and sized by CSS alone (#412): no script sets, measures or re-measures its height. */
describe('AppLayoutComponent frame', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should leave the frame unstyled when a text input blurs in a shorter window', async () => {
    await TestBed.configureTestingModule({
      imports: [AppLayoutComponent],
      providers: [
        provideRouter([{path: '**', children: []}]),
        {provide: BreakpointObserver, useValue: new PinnedBreakpointObserver('phone')},
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(AppLayoutComponent);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const frame = host.firstElementChild as HTMLElement;
    const input = document.createElement('input');
    host.appendChild(input);

    vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(window.innerHeight - STATUS_BAR);
    window.dispatchEvent(new Event('resize'));
    input.dispatchEvent(new FocusEvent('focusout', {bubbles: true}));

    expect(frame.getAttribute('style')).toBeNull();
    expect(frame.classList).toContain('inset-0');
  });
});
