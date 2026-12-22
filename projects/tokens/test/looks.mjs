/** The custom properties each look resolves to, read from theme.css and presets/calm.css. */
import {readFileSync} from 'node:fs';

const read = path =>
  readFileSync(new URL(path, import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@import[^;]*;/g, '');

const SHEETS = {warm: read('../theme.css'), calm: read('../presets/calm.css')};

/** The bodies of the `prefers-contrast: more` blocks, and the sheet without any `@media`. */
function split(css) {
  let more = '';
  let plain = '';
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf('@media', i);
    if (at < 0) return {plain: plain + css.slice(i), more};
    plain += css.slice(i, at);
    const open = css.indexOf('{', at);
    let depth = 1;
    let end = open + 1;
    for (; depth > 0; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
    if (css.slice(at, open).includes('prefers-contrast: more')) {
      more += css.slice(open + 1, end - 1);
    }
    i = end;
  }
  return {plain, more};
}

function rules(css, vars, selectors) {
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selector.split(',').some(s => selectors.includes(s.trim()))) continue;
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
      vars.set(name, value.trim());
    }
  }
}

/** Custom properties of `look` (`warm` | `calm`) in `mode` at `contrast` (`standard` | `more`). */
export function lookTokens(look, mode, contrast = 'standard') {
  const vars = new Map();
  const dark = mode === 'dark';
  const warm = split(SHEETS.warm);
  const layers = [
    [warm.plain, [':root', "[data-theme='light']"]],
    [dark ? warm.plain : '', ["[data-theme='dark']"]],
    [contrast === 'more' ? warm.more : '', [':root', "[data-theme='light']"]],
    [contrast === 'more' && dark ? warm.more : '', ["[data-theme='dark']"]],
  ];
  if (look === 'calm') {
    const calm = split(SHEETS.calm);
    const base = ":root[data-preset='calm']";
    const darker = `${base}[data-theme='dark']`;
    layers.push(
      [calm.plain, [base]],
      [dark ? calm.plain : '', [darker]],
      [contrast === 'more' ? calm.more : '', [base]],
      [contrast === 'more' && dark ? calm.more : '', [darker]]
    );
  }
  for (const [css, selectors] of layers) rules(css, vars, selectors);
  return vars;
}
