import {ChangeDetectionStrategy, Component} from '@angular/core';
import {type ComponentFixture, TestBed} from '@angular/core/testing';

import {PageComponent} from '../page/page.component';
import {ProseComponent} from './prose.component';

/** The route scan's `line-length` rule aims for fewer characters than this per rendered line. */
const LINE_LENGTH_AIM = 80;
/** The list template's main column on a desktop screen, where the cap has to hold. */
const LIST_COLUMN_PX = 640;

const DISCLAIMER =
  'Ledger proposes, you decide. Finance Sentry never trades: confirming records your decision ' +
  'and shows the order for you to place at your broker yourself. Nothing here is financial ' +
  'advice, and every proposal is a reading of your own data.';

const ASSUMPTIONS =
  'Assumes a 4% real return, your last twelve months of spending carried forward, and no change ' +
  'in income. Each figure is a reading of your own data, not a forecast, and it moves whenever a ' +
  'new transaction syncs from your bank. Nothing here is financial advice.';
/** An overview page's main column on a desktop screen: the frame's width less the gutter. */
const OVERVIEW_COLUMN_PX = 1136;

/**
 * Root-relative, because the test server serves the workspace root at `/`. A path relative to this
 * module breaks under coverage, where the spec runs from its bundle at the root of the build output:
 * the climb out of `prose/` then leaves the workspace, and the font is not found.
 */
const INSTRUMENT_SANS =
  '/node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2';
const SANS_FAMILY = 'Instrument Sans (prose spec)';

/**
 * The unit run loads no stylesheet, so the Tailwind utilities on the host resolve to nothing.
 * Each rule here is what the generated utility of the same name resolves to, so the width a class
 * gives is what the lines below are measured against, and a class that resolves to no rule here
 * (a different cap, a utility that is not generated) leaves the copy unbounded.
 */
const UTILITY_RULES = `
  cmn-prose { font-family: '${SANS_FAMILY}'; }
  .block { display: block; }
  .text-cmn-sm { font-size: 0.875rem; line-height: 1.5; }
  .text-cmn-xs { font-size: 0.75rem; line-height: 1.5; }
  .leading-relaxed { line-height: 1.625; }
  .break-words { overflow-wrap: break-word; }
  .max-w-\\[54ch\\] { max-width: 54ch; }
  .max-w-prose { max-width: 65ch; }
`;

/**
 * Characters on each rendered line of the element's text, spaces included, found by where each
 * one is painted: from the first to the last visible character of the line.
 */
const charactersPerLine = (element: HTMLElement): number[] => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const lines = new Map<number, {first: number; last: number}>();
  let offset = 0;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    for (let index = 0; index < text.length; index++, offset++) {
      if (!text.data[index].trim()) {
        continue;
      }
      const range = document.createRange();
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      const top = Math.round(range.getBoundingClientRect().top);
      const line = lines.get(top);
      if (line) {
        line.last = offset;
      } else {
        lines.set(top, {first: offset, last: offset});
      }
    }
  }
  return [...lines.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, {first, last}]) => last - first + 1);
};

describe('ProseComponent', () => {
  @Component({
    imports: [ProseComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<cmn-prose>{{ disclaimer }}</cmn-prose>',
  })
  class DisclaimerHostComponent {
    protected readonly disclaimer = DISCLAIMER;
  }

  @Component({
    imports: [PageComponent, ProseComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
      <cmn-page kind="list" title="Decisions">
        <cmn-prose>
          <p class="first">Ledger proposes, you decide.</p>
          <p class="second">Finance Sentry never trades.</p>
        </cmn-prose>
        <section class="after">After</section>
      </cmn-page>
    `,
  })
  class PageHostComponent {}

  @Component({
    imports: [ProseComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<cmn-prose size="xs">{{ assumptions }}</cmn-prose>',
  })
  class SmallPrintHostComponent {
    protected readonly assumptions = ASSUMPTIONS;
  }

  const style = document.createElement('style');
  let sans: FontFace;
  let fixture: ComponentFixture<unknown>;

  const prose = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector('cmn-prose') as HTMLElement;

  beforeAll(async () => {
    sans = new FontFace(SANS_FAMILY, `url(${INSTRUMENT_SANS})`, {weight: '400 700'});
    document.fonts.add(await sans.load());
    style.textContent = UTILITY_RULES;
    document.head.append(style);
  });

  afterAll(() => {
    document.fonts.delete(sans);
    style.remove();
  });

  describe('a long disclaimer in the list page column', () => {
    beforeEach(() => {
      fixture = TestBed.createComponent(DisclaimerHostComponent);
      (fixture.nativeElement as HTMLElement).style.width = `${LIST_COLUMN_PX}px`;
      document.body.append(fixture.nativeElement);
      fixture.detectChanges();
    });

    afterEach(() => {
      (fixture.nativeElement as HTMLElement).remove();
    });

    it('wraps onto several lines, none of them 80 characters or longer', () => {
      const lines = charactersPerLine(prose());

      expect(lines.length).toBeGreaterThan(2);
      for (const characters of lines) {
        expect(characters).toBeLessThan(LINE_LENGTH_AIM);
      }
    });

    it('is the cap that narrows it: the same column without the measure runs past the aim', () => {
      prose().className = '';
      prose().style.display = 'block';
      prose().style.fontSize = '0.875rem';

      expect(Math.max(...charactersPerLine(prose()))).toBeGreaterThanOrEqual(LINE_LENGTH_AIM);
    });

    it('lets a long unbroken word wrap inside the measure instead of overflowing it', () => {
      prose().textContent = 'x'.repeat(DISCLAIMER.length);

      expect(prose().scrollWidth).toBeLessThanOrEqual(prose().clientWidth);
    });
  });

  describe('small print in the overview page column', () => {
    beforeEach(() => {
      fixture = TestBed.createComponent(SmallPrintHostComponent);
      (fixture.nativeElement as HTMLElement).style.width = `${OVERVIEW_COLUMN_PX}px`;
      document.body.append(fixture.nativeElement);
      fixture.detectChanges();
    });

    afterEach(() => {
      (fixture.nativeElement as HTMLElement).remove();
    });

    it('sets the copy at the xs size, with no width class from the app', () => {
      expect(prose().className).toContain('text-cmn-xs');
      expect(prose().className).not.toContain('text-cmn-sm');
    });

    it('wraps onto several lines, none of them 80 characters or longer', () => {
      const lines = charactersPerLine(prose());

      expect(lines.length).toBeGreaterThan(2);
      for (const characters of lines) {
        expect(characters).toBeLessThan(LINE_LENGTH_AIM);
      }
    });
  });

  describe('as a block of a page', () => {
    beforeEach(() => {
      fixture = TestBed.createComponent(PageHostComponent);
      fixture.detectChanges();
    });

    it('projects its paragraphs, one above the other', () => {
      const [first, second] = Array.from(prose().querySelectorAll('p'));

      expect(prose().querySelectorAll('p')).toHaveLength(2);
      expect(second.getBoundingClientRect().top).toBeGreaterThanOrEqual(
        first.getBoundingClientRect().bottom
      );
    });

    it('is a top-level block of the page column, so the page sets the gap around it', () => {
      const column = (fixture.nativeElement as HTMLElement).querySelector(
        '[data-cmn-page-column]'
      ) as HTMLElement;

      expect(prose().parentElement).toBe(column);
    });
  });
});
