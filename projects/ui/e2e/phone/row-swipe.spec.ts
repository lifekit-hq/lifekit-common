import {expect, type Page, test} from '@playwright/test';

import {openStory} from './phone-helpers';

// cmn-list-item-row and cmn-alert-item swipe actions on a real touch: the leading action under a swipe toward the end,
// the trailing under a swipe toward the start, the visible control kept, and a vertical pan left to
// the page. The unit spec drives the same gesture with synthetic pointer events; this one goes
// through the browser's own touch pipeline.
const STORY = 'components-listitemrow--swipe-actions';
const READY = 'cmn-list-item-row';
const PHONE = {width: 390, height: 844};
const SWIPE_PX = 120;
const STEPS = 6;

interface Point {
  x: number;
  y: number;
}

async function touchDrag(page: Page, from: Point, dx: number, dy = 0): Promise<void> {
  const session = await page.context().newCDPSession(page);
  const at = (i: number): Point[] => [{x: from.x + (dx * i) / STEPS, y: from.y + (dy * i) / STEPS}];
  await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: at(0)});
  for (let i = 1; i <= STEPS; i++) {
    await session.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: at(i)});
  }
  await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
}

async function centreOf(page: Page, row: number, ready = READY): Promise<Point> {
  const box = await page.locator(`${ready} .touch-pan-y`).nth(row).boundingBox();
  if (!box) {
    throw new Error('the row surface is not on screen');
  }
  return {x: box.x + box.width / 2, y: box.y + box.height / 2};
}

/** How far the row surface is moved from the frame that clips it (the story pads the page). */
const surfaceX = (page: Page, row: number, ready = READY): Promise<number> =>
  page
    .locator(`${ready} .touch-pan-y`)
    .nth(row)
    .evaluate(
      el => el.getBoundingClientRect().x - (el.parentElement?.getBoundingClientRect().x ?? 0)
    );

test.describe(`row swipe ${PHONE.width}x${PHONE.height}`, () => {
  test.use({viewport: PHONE, hasTouch: true, isMobile: true});

  test.beforeEach(async ({page}) => {
    await openStory(page, STORY, 'light', READY);
  });

  test('a swipe toward the end uncovers the leading action', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0), SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0)).toBeGreaterThan(0);
    const tray = await page.getByRole('button', {name: 'Done Oat milk'}).boundingBox();
    // Settled open: the surface has moved by exactly the width of the tray it uncovered.
    await expect.poll(() => surfaceX(page, 0)).toBeCloseTo(tray?.width ?? 0, 0);
  });

  test('a swipe toward the start uncovers the trailing action', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0), -SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0)).toBeLessThan(0);
    const remove = await page.getByRole('button', {name: 'Remove Oat milk'}).boundingBox();
    expect((remove?.x ?? 0) + (remove?.width ?? 0)).toBeLessThanOrEqual(PHONE.width + 1);
  });

  test('a vertical pan does not open the row', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0), 4, 60);
    expect(await surfaceX(page, 0)).toBe(0);
  });

  test('the visible control stays, and the actions are buttons a keyboard reaches', async ({
    page,
  }) => {
    await expect(page.getByRole('button', {name: 'More for Oat milk'})).toBeVisible();
    await page.getByRole('button', {name: 'Remove Oat milk'}).focus();
    await expect.poll(() => surfaceX(page, 0)).toBeLessThan(0);
    await page.keyboard.press('Escape');
    await expect.poll(() => surfaceX(page, 0)).toBe(0);
  });

  test('a revealed tray is at least a touch target', async ({page}) => {
    await page.getByRole('button', {name: 'Done Oat milk'}).focus();
    for (const name of ['Done Oat milk']) {
      const box = await page.getByRole('button', {name}).boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});

const TOUCH_PX = 44;

async function expectTouchSized(page: Page, name: string): Promise<void> {
  const box = await page.getByRole('button', {name}).boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(TOUCH_PX);
  expect(box?.height).toBeGreaterThanOrEqual(TOUCH_PX);
}

// A row with a free body: the alert item's own layout, and a list row that projects a `[body]`
// (a watchlist row: a link and a wrapped note). Same gesture, same contract, nothing lost.
test.describe(`alert item swipe ${PHONE.width}x${PHONE.height}`, () => {
  const ALERT = 'cmn-alert-item';
  test.use({viewport: PHONE, hasTouch: true, isMobile: true});

  test.beforeEach(async ({page}) => {
    await openStory(page, 'components-alert-item--swipe-actions', 'light', ALERT);
  });

  test('a swipe toward the start uncovers Dismiss and the visible X stays', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0, ALERT), -SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0, ALERT)).toBeLessThan(0);
    await expect(page.getByRole('button', {name: 'Dismiss Sync failed'})).toBeVisible();
    await expect(page.getByRole('button', {name: 'Dismiss', exact: true}).first()).toBeVisible();
  });

  test('a swipe toward the end uncovers Mark read', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0, ALERT), SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0, ALERT)).toBeGreaterThan(0);
    await expectTouchSized(page, 'Mark read Sync failed');
  });

  test('a closed tray the visible X duplicates is out of the tree, and a swipe makes it a touch target', async ({
    page,
  }) => {
    // The visible X does this job, so the closed tray is inert: one Dismiss for a screen reader.
    const tray = page.getByRole('button', {name: 'Dismiss Sync failed'});
    expect(await tray.evaluate(el => (el.closest('[data-swipe-tray]') as HTMLElement).inert)).toBe(
      true
    );
    await touchDrag(page, await centreOf(page, 0, ALERT), -SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0, ALERT)).toBeLessThan(0);
    expect(await tray.evaluate(el => (el.closest('[data-swipe-tray]') as HTMLElement).inert)).toBe(
      false
    );
    await expectTouchSized(page, 'Dismiss Sync failed');
  });

  test('a vertical pan does not open the item', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0, ALERT), 4, 60);
    expect(await surfaceX(page, 0, ALERT)).toBe(0);
  });
});

test.describe(`rich list row swipe ${PHONE.width}x${PHONE.height}`, () => {
  test.use({viewport: PHONE, hasTouch: true, isMobile: true});

  test.beforeEach(async ({page}) => {
    await openStory(page, 'components-listitemrow--rich-body-swipe', 'light', READY);
  });

  test('the whole note is drawn, never truncated', async ({page}) => {
    const note = page.locator(`${READY} p`).first();
    await expect(note).toBeVisible();
    expect(await note.evaluate(el => getComputedStyle(el).textOverflow)).not.toBe('ellipsis');
    expect(await note.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect(await note.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThan(
      await page
        .locator(`${READY} a`)
        .first()
        .evaluate(el => el.getBoundingClientRect().height)
    );
  });

  test('the link has a touch-sized hit area, and a swipe uncovers a touch-sized Remove', async ({
    page,
  }) => {
    // The drawn link is text height; `cmn-hit-slop` grows what a finger can press around it.
    const slop = await page
      .getByRole('link', {name: 'AAPL'})
      .evaluate(el => parseFloat(getComputedStyle(el, '::after').height));
    expect(slop).toBeGreaterThanOrEqual(TOUCH_PX);
    await touchDrag(page, await centreOf(page, 0), -SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0)).toBeLessThan(0);
    await expectTouchSized(page, 'Remove AAPL');
  });

  test('a tap on the body of an open row shuts it', async ({page}) => {
    await touchDrag(page, await centreOf(page, 0), -SWIPE_PX);
    await expect.poll(() => surfaceX(page, 0)).toBeLessThan(0);
    await page.locator(`${READY} p`).first().tap();
    await expect.poll(() => surfaceX(page, 0)).toBe(0);
  });
});

/**
 * A point just inside each corner of the card's border: on a row with square corners, and outside
 * a row clipped to the card's rounded corners (the card's radius is far larger than this).
 */
const CORNER_INSET_PX = 1.5;

// A list card's swipe rows stay inside its rounded corners. A swipe row's surface is opaque, and its
// square corners were drawn over the card's rounded border at all four corners. Hit testing follows
// the same clip as painting, so a row found at a corner point is a row drawn there.
test.describe(`swipe rows in a list card ${PHONE.width}x${PHONE.height}`, () => {
  test.use({viewport: PHONE, hasTouch: true, isMobile: true});

  test.beforeEach(async ({page}) => {
    await openStory(page, 'lists-golden--matrix', 'light', '[data-lists-golden]');
  });

  test('no row reaches past the rounded corners of its card', async ({page}) => {
    const card = page.locator('section[aria-labelledby="g-swipe"] cmn-card > div');
    await card.scrollIntoViewIfNeeded();
    const rowAtCorners = await card.evaluate((el, inset) => {
      const box = el.getBoundingClientRect();
      const corners: [number, number][] = [
        [box.left + inset, box.top + inset],
        [box.right - inset, box.top + inset],
        [box.left + inset, box.bottom - inset],
        [box.right - inset, box.bottom - inset],
      ];
      return corners.map(
        ([x, y]) => !!document.elementFromPoint(x, y)?.closest('cmn-list-item-row')
      );
    }, CORNER_INSET_PX);
    expect(rowAtCorners).toEqual([false, false, false, false]);
  });
});
