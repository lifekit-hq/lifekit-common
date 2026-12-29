import {expect, type Page, test} from '@playwright/test';

import {openStory, settleFrames} from './phone-helpers';

// A fill page scrolls only its list. `cmn-page fill` holding a `cmn-page-scroll` is the
// whole contract: the shell bounds the page to what is left of `main` below the large title, so
// `main` never scrolls, at a desktop and a phone size, with a long list and with an empty one.
const READY = 'cmn-page-scroll';
const DESKTOP = {name: '1440x900', width: 1440, height: 900};
const PHONE = {name: '390x844', width: 390, height: 844};
// The day group scrolled past the list's top edge, and how far past it, so its heading is held by
// sticky on a phone (headings stick below md only).
const SPLIT_STICKY_SECTION = 2;
const SPLIT_STICKY_PROBE = 80;

const STORIES = {
  long: 'conformance-fill-app-layout--long-list',
  empty: 'conformance-fill-app-layout--empty-list',
  grouped: 'conformance-fill-app-layout--grouped-list',
  unscrolled: 'conformance-fill-app-layout--fill-without-list-scroll',
  overview: 'conformance-fill-app-layout--overview-fill',
  chrome: 'conformance-fill-app-layout--long-list-with-app-chrome',
  fixed: 'conformance-fill-app-layout--fixed-height-with-app-chrome',
  split: 'conformance-fill-app-layout--split-fill',
} as const;

interface Scroll {
  scrollHeight: number;
  clientHeight: number;
}

async function measure(page: Page, selector: string): Promise<Scroll> {
  return page.locator(selector).evaluate(el => ({
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
}

/** Every element under main that scrolls vertically, by overflow and by actual overflow. */
async function scrollers(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll('main, main *'))
      .filter(el => {
        const overflow = getComputedStyle(el).overflowY;
        return (
          (overflow === 'auto' || overflow === 'scroll') && el.scrollHeight > el.clientHeight + 1
        );
      })
      .map(el => el.tagName.toLowerCase())
  );
}

/** Where the split page's summary, list, top bar and checked day group sit, in viewport px. */
async function splitScroll(page: Page): Promise<{
  bar: number;
  above: number;
  listTop: number;
  sectionTop: number;
  heading: number;
}> {
  return page.evaluate(index => {
    const list = document.querySelector('cmn-page-scroll') as HTMLElement;
    const section = list.querySelectorAll('cmn-list-section')[index];
    return {
      bar: document.querySelector('cmn-top-bar header')?.getBoundingClientRect().bottom ?? 0,
      above: document.querySelector('[data-above-list]')?.getBoundingClientRect().top ?? -1,
      listTop: list.getBoundingClientRect().top,
      sectionTop: section.getBoundingClientRect().top,
      heading: section.querySelector('h2')?.getBoundingClientRect().top ?? -1,
    };
  }, SPLIT_STICKY_SECTION);
}

/** Scrolls the split page's list until its checked day group is past the list's top edge. */
async function scrollSplitList(page: Page): Promise<void> {
  await page.evaluate(
    ({index, probe}) => {
      const list = document.querySelector('cmn-page-scroll') as HTMLElement;
      const section = list.querySelectorAll('cmn-list-section')[index];
      const offset = section.getBoundingClientRect().top - list.getBoundingClientRect().top;
      list.scrollBy(0, offset + probe);
    },
    {index: SPLIT_STICKY_SECTION, probe: SPLIT_STICKY_PROBE}
  );
  await settleFrames(page);
}

for (const viewport of [DESKTOP, PHONE]) {
  test.describe(`fill page ${viewport.name}`, () => {
    test.use({
      viewport: {width: viewport.width, height: viewport.height},
      hasTouch: viewport === PHONE,
      isMobile: viewport === PHONE,
    });

    test('a long list scrolls inside itself and main does not scroll', async ({page}) => {
      await openStory(page, STORIES.long, 'light', READY);
      const main = await measure(page, 'main');
      expect(main.scrollHeight).toBe(main.clientHeight);
      const list = await measure(page, 'cmn-page-scroll');
      expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
      expect(await scrollers(page)).toEqual(['cmn-page-scroll']);
    });

    test('an overview page with fill scrolls only its card grid, rail beside it', async ({
      page,
    }) => {
      await openStory(page, STORIES.overview, 'light', READY);
      const main = await measure(page, 'main');
      expect(main.scrollHeight).toBe(main.clientHeight);
      const list = await measure(page, 'cmn-page-scroll');
      expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
      expect(await scrollers(page)).toEqual(['cmn-page-scroll']);
    });

    test('the list takes the free space below the content above it', async ({page}) => {
      await openStory(page, STORIES.long, 'light', READY);
      const geometry = await page.evaluate(() => {
        const main = document.querySelector('main') as HTMLElement;
        const list = document.querySelector('cmn-page-scroll') as HTMLElement;
        const above = document.querySelector('[data-above-list]') as HTMLElement;
        const style = getComputedStyle(main);
        return {
          listTop: list.getBoundingClientRect().top,
          aboveBottom: above.getBoundingClientRect().bottom,
          listBottom: list.getBoundingClientRect().bottom,
          mainBottom:
            main.getBoundingClientRect().bottom -
            parseFloat(style.paddingBottom) -
            // The page's frame holds the gutter; the list sits in a column inside it.
            parseFloat(
              getComputedStyle(list.closest('cmn-page')?.firstElementChild as HTMLElement)
                .paddingBottom
            ),
        };
      });
      expect(geometry.listTop).toBeGreaterThanOrEqual(geometry.aboveBottom);
      expect(Math.abs(geometry.listBottom - geometry.mainBottom)).toBeLessThanOrEqual(1);
    });

    for (const story of ['chrome', 'fixed'] as const) {
      test(`${story} | notices that are not showing leave main and the document nothing to scroll`, async ({
        page,
      }) => {
        await openStory(page, STORIES[story], 'light', 'main');
        await settleFrames(page);
        const scroll = await page.evaluate(() => {
          const main = document.querySelector('main') as HTMLElement;
          const root = document.documentElement;
          return {
            main: main.scrollHeight - main.clientHeight,
            document: root.scrollHeight - root.clientHeight,
          };
        });
        expect(scroll.main).toBeLessThanOrEqual(0);
        expect(scroll.document).toBeLessThanOrEqual(0);
      });
    }

    test('an empty list leaves nothing to scroll anywhere', async ({page}) => {
      await openStory(page, STORIES.empty, 'light', READY);
      const main = await measure(page, 'main');
      expect(main.scrollHeight).toBe(main.clientHeight);
      expect(await scrollers(page)).toEqual([]);
    });

    // A list-and-pane page holds to the screen like a list page: its summary stays above the list,
    // and from xl the pane beside it scrolls its own record (finance-sentry's Transactions).
    test('a split page with fill scrolls its list, and its pane on its own, and main does not scroll', async ({
      page,
    }) => {
      await openStory(page, STORIES.split, 'light', READY);
      const main = await measure(page, 'main');
      expect(main.scrollHeight).toBe(main.clientHeight);
      const list = await measure(page, 'cmn-page-scroll');
      expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
      const pane = viewport === DESKTOP ? ['section'] : [];
      expect(await scrollers(page)).toEqual(['cmn-page-scroll', ...pane]);
    });

    test('a split page with fill keeps its summary in place while the list scrolls under it', async ({
      page,
    }) => {
      await openStory(page, STORIES.split, 'light', READY);
      const before = await splitScroll(page);
      await scrollSplitList(page);
      const after = await splitScroll(page);
      expect(after.above).toBe(before.above);
      expect(after.listTop).toBe(before.listTop);
      expect(after.listTop).toBeGreaterThanOrEqual(after.bar);
      expect(after.sectionTop).toBeLessThan(after.listTop);
    });

    test('a grouped list page (transactions) scrolls only its list', async ({page}) => {
      await openStory(page, STORIES.grouped, 'light', READY);
      const main = await measure(page, 'main');
      expect(main.scrollHeight).toBe(main.clientHeight);
      expect(await scrollers(page)).toEqual(['cmn-page-scroll']);
    });
  });
}

test.describe(`fill page without a list scroller ${PHONE.name}`, () => {
  test.use({
    viewport: {width: PHONE.width, height: PHONE.height},
    hasTouch: true,
    isMobile: true,
  });

  test('main scrolls the page and keeps its bottom padding above the tab bar', async ({page}) => {
    await openStory(page, STORIES.unscrolled, 'light', '[data-row]');
    const geometry = await page.evaluate(() => {
      const main = document.querySelector('main') as HTMLElement;
      const box = document.querySelector('cmn-page > div') as HTMLElement;
      const rows = document.querySelectorAll('[data-row]');
      const last = rows[rows.length - 1] as HTMLElement;
      return {
        scrollHeight: main.scrollHeight,
        clientHeight: main.clientHeight,
        mainPaddingBottom: parseFloat(getComputedStyle(main).paddingBottom),
        boxPaddingBottom: parseFloat(getComputedStyle(box).paddingBottom),
        lastRowBottom:
          last.getBoundingClientRect().bottom - main.getBoundingClientRect().top + main.scrollTop,
      };
    });
    expect(geometry.scrollHeight).toBeGreaterThan(geometry.clientHeight);
    expect(geometry.boxPaddingBottom).toBeGreaterThan(0);
    const belowLastRow =
      geometry.scrollHeight - geometry.mainPaddingBottom - geometry.lastRowBottom;
    expect(belowLastRow).toBeGreaterThanOrEqual(geometry.boxPaddingBottom - 1);
  });
});

test.describe(`split fill page ${PHONE.name}`, () => {
  test.use({
    viewport: {width: PHONE.width, height: PHONE.height},
    hasTouch: true,
    isMobile: true,
  });

  // A day heading that stuck to main's top would sit under the floating top bar.
  test('day headings pin to the top of the list, below the top bar', async ({page}) => {
    await openStory(page, STORIES.split, 'light', READY);
    await scrollSplitList(page);
    const state = await splitScroll(page);
    expect(state.sectionTop).toBeLessThan(state.listTop);
    expect(Math.abs(state.heading - state.listTop)).toBeLessThanOrEqual(1);
    expect(state.heading).toBeGreaterThanOrEqual(state.bar);
  });
});
