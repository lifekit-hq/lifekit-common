/**
 * Test helper: a page holding an app's global stylesheet as the tokens README wires it, in a real
 * Chromium with the self-hosted fonts, behind Tailwind 3's preflight, the reset every lifekit app's
 * pipeline puts first.
 */
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const require = createRequire(import.meta.url);

const TOKENS_DIR = fileURLToPath(new URL('..', import.meta.url));
const PREFLIGHT = readFileSync(require.resolve('tailwindcss/src/css/preflight.css'));
const ORIGIN = 'http://app.test';
const CONTENT_TYPES = {'.css': 'text/css', '.woff2': 'font/woff2'};

/** The document: the stylesheets, then `body`, under a look's `data-preset` when it has one. */
export function tokenPage({preset, lang = 'en', body}) {
  const attribute = preset ? ` data-preset="${preset}"` : '';
  return `<!doctype html>
<html lang="${lang}"${attribute}>
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="/preflight.css" />
    <link rel="stylesheet" href="/tokens/fonts.css" />
    <link rel="stylesheet" href="/tokens/theme.css" />
  </head>
  <body>
    ${body}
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

/** A tab in a context of its own showing `html`; the caller closes the context. */
export async function openTokenPage(browser, html) {
  const context = await browser.newContext();
  const tab = await context.newPage();
  await tab.route(`${ORIGIN}/**`, route => {
    const {pathname} = new URL(route.request().url());
    if (pathname === '/') return route.fulfill({contentType: 'text/html', body: html});
    if (pathname === '/preflight.css')
      return route.fulfill({contentType: 'text/css', body: PREFLIGHT});
    const file = fileFor(pathname);
    if (!file) return route.abort();
    return route.fulfill({contentType: CONTENT_TYPES[extname(file)], body: readFileSync(file)});
  });
  await tab.goto(`${ORIGIN}/`);
  return {context, tab};
}
