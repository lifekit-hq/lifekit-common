/**
 * Tabular figures in the base (theme.css): every amount is drawn with equal-width digits, so a column
 * of amounts lines up even where a component or an app leaves out `tabular-nums` (DESIGN.md,
 * "Tabular figures everywhere"; guardrails T1). Instrument Sans (Warm) and Inter (Calm) draw
 * proportional digits unless asked, so without the base rule ₴11,111.11 is narrower than ₴18,981.48.
 *
 * The page is an app's global stylesheet as the tokens README wires it, in a real Chromium with the
 * self-hosted fonts, behind Tailwind 3's preflight, the reset every lifekit app's pipeline puts first:
 * it is what hands a form field the page's face at all. Each case first waits for its face to load,
 * because a system fallback may draw tabular digits of its own and pass by accident.
 */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {after, before, describe, it} from 'node:test';

import {openTokenPage, tokenPage} from './token-page.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('@playwright/test');

/** Two amounts of one length from a ledger: the widest and the narrowest digits apart. */
const WIDE = '₴18,981.48';
const NARROW = '₴11,111.11';

const LOOKS = [
  {name: 'Warm', preset: null, face: 'Instrument Sans Variable'},
  {name: 'Calm', preset: 'calm', face: 'Inter Variable'},
];

function page(preset) {
  return tokenPage({
    preset,
    body: `<p><span id="wide">${WIDE}</span><br /><span id="narrow">${NARROW}</span></p>
    <input id="wide-field" value="${WIDE}" />
    <input id="narrow-field" value="${NARROW}" />`,
  });
}

let browser;

before(async () => {
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
});

/** The look's page once its face has loaded, with each amount's drawn width in CSS px. */
async function measure(look) {
  const {context, tab} = await openTokenPage(browser, page(look.preset));
  try {
    return await tab.evaluate(
      async ({face, text}) => {
        const faces = await document.fonts.load(`16px "${face}"`, text);
        const byId = id => document.getElementById(id);
        // A field's text is drawn inside its own box; a 1px field overflows, so its scroll width
        // is the width of the text itself.
        for (const id of ['wide-field', 'narrow-field']) byId(id).style.width = '1px';
        return {
          loaded: faces.some(fontFace => fontFace.family === face && fontFace.status === 'loaded'),
          text: [
            byId('wide').getBoundingClientRect().width,
            byId('narrow').getBoundingClientRect().width,
          ],
          field: [byId('wide-field').scrollWidth, byId('narrow-field').scrollWidth],
        };
      },
      {face: look.face, text: WIDE + NARROW}
    );
  } finally {
    await context.close();
  }
}

describe('tabular figures in the base', () => {
  for (const look of LOOKS) {
    it(`${look.name}: two amounts of one length are one width in text with no class`, async () => {
      const {loaded, text} = await measure(look);
      assert.ok(loaded, `${look.face} did not load`);
      const [wide, narrow] = text;
      assert.equal(narrow, wide, `${NARROW} is ${narrow}px and ${WIDE} is ${wide}px`);
    });

    it(`${look.name}: two amounts of one length are one width in a form field`, async () => {
      const {loaded, field} = await measure(look);
      assert.ok(loaded, `${look.face} did not load`);
      const [wide, narrow] = field;
      // scrollWidth is a rounded integer: on Windows the same fractional width can round to 91 and
      // 92. Proportional digits differ by several px, so a 1px allowance still fails them.
      assert.ok(
        Math.abs(narrow - wide) <= 1,
        `${NARROW} is ${narrow}px and ${WIDE} is ${wide}px in a field`
      );
    });
  }
});
