/**
 * Intent: a seed is solved against the surfaces the looks really draw (SCR-135: the look owns the
 * neutrals, the seed the accent), so the engine's copy of them may not drift from the stylesheets.
 */
import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {LOOK_SURFACES} from '../engine/looks.mjs';
import {lookTokens} from './looks.mjs';

/** Calm's light card is white, Warm's own light card, so the engine lists it once. */
const SURFACES = ['surface-bg', 'surface-card', 'surface-raised'];

describe('LOOK_SURFACES', () => {
  for (const mode of ['light', 'dark']) {
    it(`holds the ${mode} ground, card and raised surface of Warm and Calm`, () => {
      const drawn = ['warm', 'calm'].flatMap(look =>
        SURFACES.map(name => lookTokens(look, mode).get(`--color-${name}`))
      );
      assert.deepEqual([...LOOK_SURFACES[mode]].sort(), [...new Set(drawn)].sort());
    });
  }
});
