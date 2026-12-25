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
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {after, before, describe, it} from 'node:test';

const require = createRequire(import.meta.url);
const {chromium} = require('@playwright/test');

const TOKENS_DIR = fileURLToPath(new URL('..', import.meta.url));
const PREFLIGHT = readFileSync(require.resolve('tailwindcss/src/css/preflight.css'));
const ORIGIN = 'http://app.test';
const CONTENT_TYPES = {'.css': 'text/css', '.woff2': 'font/woff2'};

/** Two amounts of one length from a ledger: the widest and the narrowest digits apart. */
const WIDE = '₴18,981.48';
const NARROW = '₴11,111.11';

const LOOKS = [
  {name: 'Warm', preset: null, face: 'Instrument Sans Variable'},
  {name: 'Calm', preset: 'calm', face: 'Inter Variable'},
];

function page(preset) {
  const attribute = preset ? ` data-preset="${preset}"` : '';
  return `<!doctype html>
<html lang="en"${attribute}>
  <head>
    <link rel="stylesheet" href="/preflight.css" />
    <link rel="stylesheet" href="/tokens/fonts.css" />
    <link rel="stylesheet" href="/tokens/theme.css" />
  </head>
  <body>
    <p><span id="wide">${WIDE}</span><br /><span id="narrow">${NARROW}</span></p>
    <input id="wide-field" value="${WIDE}" />
    <input id="narrow-field" value="${NARROW}" />
  </body>
</html>`;
}

/** A file under `@fontsource…/` from node_modules, found the way Node resolves the package. */
function fontsourceFile(path) {
  const name = path.split('/').slice(0, 2).join('/');
  const dir = require.resolve.paths(name).find(candidate => existsSync(join(candidate, name)));
  assert.ok(dir, `${name} is not installed`);
  return join(dir, path);
}

/**
 * The stylesheets' bare `@fontsource…` imports resolve against the stylesheet's URL, so any path
 * holding `/@fontsource` is served from the package from that segment on.
 */
function fileFor(pathname) {
  const at = pathname.indexOf('/@fontsource');
  if (at >= 0) return fontsourceFile(decodeURIComponent(pathname.slice(at + 1)));
  if (pathname.startsWith('/tokens/')) return join(TOKENS_DIR, pathname.slice('/tokens/'.length));
  return null;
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
  const context = await browser.newContext();
  const tab = await context.newPage();
  await tab.route(`${ORIGIN}/**`, route => {
    const {pathname} = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({contentType: 'text/html', body: page(look.preset)});
    if (pathname === '/preflight.css')
      return route.fulfill({contentType: 'text/css', body: PREFLIGHT});
    const file = fileFor(pathname);
    if (!file) return route.abort();
    return route.fulfill({contentType: CONTENT_TYPES[extname(file)], body: readFileSync(file)});
  });
  try {
    await tab.goto(`${ORIGIN}/`);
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
      assert.equal(narrow, wide, `${NARROW} is ${narrow}px and ${WIDE} is ${wide}px in a field`);
    });
  }
});
