import {SCREEN_VIEWPORTS} from '@lifekit-hq/tokens/screen';
import {expect, type Page, test} from '@playwright/test';

// Row height parity (DESIGN.md Layout, the screen check's C4): controls side by side share one
// height, `--cmn-control-h`. `Components/Select/Beside Input` puts an md `cmn-input` beside each md
// select field (native, search, multiple) in one form row; each field here must be exactly as tall
// as the input under every preset, at the phone and the desktop size. No baseline image: the
// heights are the assertion.

const STORY = '/iframe.html?id=components-select--beside-input&viewMode=story';

// No preset global is Lifekit, the default an app gets with no `data-preset`. Linear is left out: its
// 32px desktop control height is shorter than a row of 29px chips, so its multiple field grows.
const PRESETS = [
  {name: 'lifekit', globals: 'theme:light'},
  {name: 'carbon', globals: 'theme:light;preset:carbon'},
] as const;

// An app's own padding and type on the native select (backstage styled `.cmn-select > select` so):
// the md select is fixed at the control height, as `cmn-input` is, so its content cannot grow it.
const APP_SELECT_STYLE =
  '.cmn-select > select { padding-top: 8px; padding-bottom: 8px; font-size: 16px; line-height: 24px; }';

/** The label of each field in the row and the height of its control box (the bordered field). */
async function fieldHeights(page: Page): Promise<Record<string, number>> {
  return page.locator('[data-control-row] cmn-form-field').evaluateAll(fields =>
    Object.fromEntries(
      fields.map(field => {
        const label = field.querySelector('label')?.textContent?.trim() ?? '';
        const control =
          field.querySelector('cmn-input > input') ?? field.querySelector('cmn-select > *');
        return [label, control ? control.getBoundingClientRect().height : 0];
      })
    )
  );
}

for (const [size, viewport] of Object.entries(SCREEN_VIEWPORTS)) {
  test.describe(`control row height | ${size}`, () => {
    test.use(viewport);

    for (const preset of PRESETS) {
      for (const appStyled of [false, true]) {
        const variant = appStyled ? ' with app select styling' : '';
        test(`${preset.name}${variant}: every select is as tall as the input beside it`, async ({
          page,
        }) => {
          await page.goto(`${STORY}&globals=${preset.globals}`);
          await page.locator('[data-control-row] cmn-select').first().waitFor();
          if (appStyled) {
            await page.addStyleTag({content: APP_SELECT_STYLE});
          }

          const heights = await fieldHeights(page);
          const input = heights['Amount'];
          expect(input, 'the row has drawn its input').toBeGreaterThan(0);
          expect(heights).toEqual({Amount: input, Account: input, Category: input, Labels: input});
        });
      }
    }
  });
}
