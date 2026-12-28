/**
 * Ukrainian in every token font stack draws in faces this package self-hosts, never in the device's
 * own font (DESIGN.md, Typography). basket's shared list is written in Ukrainian and finance-sentry
 * shows Ukrainian text and hryvnia amounts. Instrument Sans has no Cyrillic, no hryvnia sign and no
 * Ukrainian apostrophe: with nothing after it in the Warm body stack, a line such as
 * "Light майонез" drew its Ukrainian in SF Pro or Segoe UI beside the Latin in Instrument Sans.
 *
 * Chromium names the fonts that drew a node's glyphs (DevTools' CSS.getPlatformFontsForNode) and
 * marks a web font as custom; a device font is not.
 */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {after, before, describe, it} from 'node:test';

import {openTokenPage, tokenPage} from './token-page.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('@playwright/test');

/** A shopping-list line as a household writes it, then a ledger line in hryvnia. */
const LINE = 'Light майонез, Мʼясо для супу, Київський торт Roshen: −₴1 284,50, № 4417';
/** The Ukrainian alphabet, the apostrophe that is part of its spelling, the hryvnia sign. */
const ALPHABET = 'АаБбВвГгҐґДдЕеЄєЖжЗзИиІіЇїЙйКкЛлМмНнОоПпРрСсТтУуФфХхЦцЧчШшЩщЬьЮюЯя ʼ ₴';

const STACKS = ['--font-sans', '--font-display', '--font-mono'];
const WEIGHTS = [400, 600];

/**
 * The families each look's stacks draw the line with, by the names in the font files. Commissioner's
 * variable file names itself after its default instance, Thin, whatever weight it is drawn at.
 */
const LOOKS = [
  {
    name: 'Warm',
    preset: null,
    families: {
      '--font-sans': ['Commissioner Thin', 'Instrument Sans'],
      '--font-display': ['Source Serif 4'],
      '--font-mono': ['IBM Plex Mono'],
    },
  },
  {
    name: 'Calm',
    preset: 'calm',
    families: {
      '--font-sans': ['Inter'],
      '--font-display': ['Inter'],
      '--font-mono': ['IBM Plex Mono'],
    },
  },
];

const SAMPLES = STACKS.flatMap(stack =>
  WEIGHTS.flatMap(weight =>
    [
      ['line', LINE],
      ['alphabet', ALPHABET],
    ].map(([kind, text]) => ({id: `${stack.slice(2)}-${weight}-${kind}`, stack, weight, text}))
  )
);

function page(preset) {
  return tokenPage({
    preset,
    lang: 'uk',
    body: SAMPLES.map(
      ({id, stack, weight, text}) =>
        `<p id="${id}" style="font-family: var(${stack}); font-weight: ${weight}">${text}</p>`
    ).join('\n    '),
  });
}

let browser;

before(async () => {
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
});

/** Each sample's fonts as Chromium drew it, once every face the sample asks for has loaded. */
async function drawnFonts(look) {
  const {context, tab} = await openTokenPage(browser, page(look.preset));
  try {
    await tab.evaluate(async samples => {
      for (const {id, weight, text} of samples) {
        const {fontFamily} = getComputedStyle(document.getElementById(id));
        await document.fonts.load(`${weight} 16px ${fontFamily}`, text);
      }
    }, SAMPLES);
    const devtools = await context.newCDPSession(tab);
    await devtools.send('DOM.enable');
    await devtools.send('CSS.enable');
    const {root} = await devtools.send('DOM.getDocument');
    const drawn = {};
    for (const {id} of SAMPLES) {
      const {nodeId} = await devtools.send('DOM.querySelector', {
        nodeId: root.nodeId,
        selector: `#${id}`,
      });
      const {fonts} = await devtools.send('CSS.getPlatformFontsForNode', {nodeId});
      drawn[id] = fonts;
    }
    return drawn;
  } finally {
    await context.close();
  }
}

describe('Ukrainian in the token font stacks', () => {
  for (const look of LOOKS) {
    describe(look.name, () => {
      let drawn;

      before(async () => {
        drawn = await drawnFonts(look);
      });

      for (const sample of SAMPLES) {
        it(`${sample.id}: every glyph is drawn by a self-hosted face`, () => {
          const device = drawn[sample.id].filter(font => !font.isCustomFont);
          assert.deepEqual(
            device.map(font => `${font.familyName} (${font.glyphCount} glyphs)`),
            [],
            'drawn by a device font'
          );
        });
      }

      // At regular weight only: a static file of another weight carries its weight in its family
      // name (IBM Plex Mono Medium).
      for (const stack of STACKS) {
        it(`${stack}: the line is drawn in ${look.families[stack].join(' and ')}`, () => {
          const fonts = drawn[`${stack.slice(2)}-400-line`];
          const families = [...new Set(fonts.map(font => font.familyName))].sort();
          assert.deepEqual(families, look.families[stack]);
        });
      }
    });
  }
});
