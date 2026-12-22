/**
 * Intent: Angular Material controls take Warm, Calm and each app's accent through a generated
 * bridge, and hold the project's WCAG floors (PRODUCT.md) there.
 */
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {describe, it} from 'node:test';

import {APP_SEEDS, derive, toDeclarations} from '../engine/index.mjs';
import {BRIDGE_FILE, bridgeCss, bridgeDeclarations} from '../scripts/build-material-bridge.mjs';
import {lookTokens} from './looks.mjs';

const TEXT_MIN = 4.5;
const OUTLINE_MIN = 3;

const BRIDGE = new Map(bridgeDeclarations());
const MATERIAL = dirname(createRequire(import.meta.url).resolve('@angular/material/package.json'));
const filesIn = (dir, extension) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter(name => name.endsWith(extension))
        .map(name => readFileSync(join(dir, name), 'utf8'))
        .join('\n')
    : '';

const rgb = hex => {
  const digits = hex.length === 4 ? [...hex.slice(1)].map(c => c + c).join('') : hex.slice(1);
  return [0, 2, 4].map(i => parseInt(digits.slice(i, i + 2), 16));
};
const mix = (a, b, share) => a.map((c, i) => c * share + b[i] * (1 - share));

/** A colour value as rgb; `transparent` shows what is `under` it. */
function colour(value, tokens, under) {
  const reference = value.match(/^var\((--[\w-]+)\)$/);
  if (reference) return colour(tokens.get(reference[1]), tokens, under);
  if (value === 'transparent') return under;
  if (value.startsWith('#')) return rgb(value);
  const [, first, percent, second] =
    value.replace(/\s+/g, ' ').match(/^color-mix\( ?in srgb, (.+?) (\d+)%, (.+?) ?\)$/) ?? [];
  assert.ok(first, `cannot read the colour ${value}`);
  return mix(colour(first, tokens, under), colour(second, tokens, under), Number(percent) / 100);
}

function luminance(channels) {
  const [r, g, b] = channels.map(c => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ['surface', 'background', 'surface-container-highest'];
const PAIRS = [
  ...SURFACES.flatMap(surface => [
    ['on-surface', surface, TEXT_MIN],
    ['on-surface-variant', surface, TEXT_MIN],
    ['primary', surface, TEXT_MIN],
    ['error', surface, TEXT_MIN],
  ]),
  ['on-primary', 'primary', TEXT_MIN],
  ['on-error', 'error', TEXT_MIN],
  ['on-primary-container', 'primary-container', TEXT_MIN],
  ['on-secondary-container', 'secondary-container', TEXT_MIN],
  ['on-error-container', 'error-container', TEXT_MIN],
  ['inverse-on-surface', 'inverse-surface', TEXT_MIN],
  ['inverse-primary', 'inverse-surface', TEXT_MIN],
  ['outline', 'surface', OUTLINE_MIN],
];

describe('material bridge', () => {
  it('is what the generator writes', () => {
    assert.equal(readFileSync(BRIDGE_FILE, 'utf8'), bridgeCss());
  });

  it('maps every system token Angular Material declares, and no other', () => {
    const themes = filesIn(join(MATERIAL, 'prebuilt-themes'), '.css');
    const declared = [...themes.matchAll(/(--mat-sys-[a-z0-9-]+):/g)].map(match => match[1]);
    const ours = [...BRIDGE.keys()].filter(name => name.startsWith('--mat-sys-'));
    assert.deepEqual(ours.sort(), [...new Set(declared)].sort());
  });

  it('overrides only component tokens an Angular Material component reads', () => {
    const components = filesIn(join(MATERIAL, 'fesm2022'), '.mjs');
    for (const name of BRIDGE.keys()) {
      if (name.startsWith('--mat-sys-')) continue;
      assert.ok(components.includes(`var(${name},`), `no component reads ${name}`);
    }
  });

  for (const look of ['warm', 'calm']) {
    for (const mode of ['light', 'dark']) {
      for (const level of ['standard', 'more']) {
        it(`holds contrast under every app accent in ${look} ${mode}, ${level} contrast`, () => {
          for (const [app, {seed}] of Object.entries(APP_SEEDS)) {
            const seeded = toDeclarations(derive({seed, mode, contrast: level}).tokens);
            const tokens = new Map([
              ...lookTokens(look, mode, level),
              ...Object.entries(seeded),
            ]);
            const card = colour('var(--color-surface-card)', tokens);
            const role = name => colour(BRIDGE.get(`--mat-sys-${name}`), tokens, card);
            for (const [fg, bg, min] of PAIRS) {
              const ratio = contrast(role(fg), role(bg));
              assert.ok(ratio >= min, `${app}: ${fg} on ${bg} is ${ratio.toFixed(2)}`);
            }
          }
        });
      }
    }
  }
});
