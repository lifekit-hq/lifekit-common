/** Intent: every look holds the project's WCAG floors (PRODUCT.md), in light, dark and more contrast. */
import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {lookTokens} from './looks.mjs';

const BODY_MIN = 4.5;
const PRIMARY_MIN = 7;
const MARK_MIN = 3;
const CHART_SERIES = 9;
const STATUS_TINT_MIN = 4.68;
const TINT_ALPHA = 0.15;
const STATUS = ['info', 'success', 'warning', 'error'];

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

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

const tint = (fg, bg) => fg.map((c, i) => c * TINT_ALPHA + bg[i] * (1 - TINT_ALPHA));

const themes = ['warm', 'calm'].flatMap(look => ['light', 'dark'].map(mode => [look, mode]));

/** `prefers-contrast: more` floors: Apple's 7:1 for small text, 10:1 for body, 4.5:1 for outlines. */
const MORE = {'text-primary': 10, 'text-secondary': 7, 'text-disabled': 7, 'text-placeholder': 7};
const MORE_OUTLINE_MIN = 4.5;
const MORE_STATUS_MIN = 7;
const SURFACES = ['surface-card', 'surface-bg', 'surface-raised'];
/** Primary and secondary text also sit on a hovered row. */
const HOVERED = [...SURFACES, 'surface-hover'];

const hexOf = (vars, name, theme) => {
  const hex = vars.get(`--color-${name}`);
  assert.ok(hex, `--color-${name} is not declared in the ${theme} theme`);
  return rgb(hex);
};

for (const [look, mode] of themes) {
  const theme = `${look} ${mode}`;
  const color = name => hexOf(lookTokens(look, mode), name, theme);

  describe(`${theme} increased contrast`, () => {
    const more = name => hexOf(lookTokens(look, mode, 'more'), name, theme);

    it('raises body and secondary text on every surface, a hovered row included', () => {
      for (const name of ['text-primary', 'text-secondary']) {
        for (const surface of HOVERED) {
          const ratio = contrast(more(name), more(surface));
          assert.ok(ratio >= MORE[name], `${name} on ${surface} is ${ratio.toFixed(2)}`);
        }
      }
    });

    it('raises tertiary text, outlines and status text on card, ground and raised surfaces', () => {
      const floors = {
        'text-disabled': MORE['text-disabled'],
        'text-placeholder': MORE['text-placeholder'],
        'border-strong': MORE_OUTLINE_MIN,
        ...Object.fromEntries(STATUS.map(status => [`status-${status}`, MORE_STATUS_MIN])),
      };
      for (const [name, floor] of Object.entries(floors)) {
        for (const surface of SURFACES) {
          const ratio = contrast(more(name), more(surface));
          assert.ok(ratio >= floor, `${name} on ${surface} is ${ratio.toFixed(2)}`);
        }
      }
    });

    it('keeps status text at 7:1 on its own 15% tint', () => {
      for (const status of STATUS) {
        const fg = more(`status-${status}`);
        const ratio = contrast(fg, tint(fg, more('surface-card')));
        assert.ok(ratio >= MORE_STATUS_MIN, `${status} on tint is ${ratio.toFixed(2)}`);
      }
    });
  });

  describe(`${theme} theme contrast`, () => {
    it('keeps body text at 7:1 and secondary at 4.5:1, a hovered row included', () => {
      for (const [text, floor] of [
        ['text-primary', PRIMARY_MIN],
        ['text-secondary', BODY_MIN],
      ]) {
        for (const surface of HOVERED) {
          const ratio = contrast(color(text), color(surface));
          assert.ok(ratio >= floor, `${text} on ${surface} is ${ratio.toFixed(2)}`);
        }
      }
    });

    it('keeps tertiary and placeholder text at 4.5:1 on card, ground and raised surfaces', () => {
      for (const text of ['text-disabled', 'text-placeholder']) {
        for (const surface of SURFACES) {
          const ratio = contrast(color(text), color(surface));
          assert.ok(ratio >= BODY_MIN, `${text} on ${surface} is ${ratio.toFixed(2)}`);
        }
      }
    });

    it('draws the field and segmented outline at 3:1 on every surface (WCAG 1.4.11)', () => {
      for (const surface of SURFACES) {
        const ratio = contrast(color('border-strong'), color(surface));
        assert.ok(ratio >= MARK_MIN, `border-strong on ${surface} is ${ratio.toFixed(2)}`);
      }
    });

    it('keeps accent text and the inverse label on an accent fill at 4.5:1', () => {
      assert.ok(contrast(color('accent-default'), color('surface-card')) >= BODY_MIN);
      assert.ok(contrast(color('text-inverse'), color('accent-default')) >= BODY_MIN);
    });

    it('draws every chart series at 3:1 on a card and the ground (WCAG 1.4.11)', () => {
      for (let i = 1; i <= CHART_SERIES; i++) {
        for (const surface of ['surface-card', 'surface-bg']) {
          const ratio = contrast(color(`chart-series-${i}`), color(surface));
          assert.ok(ratio >= MARK_MIN, `chart-series-${i} on ${surface} is ${ratio.toFixed(2)}`);
        }
      }
    });

    for (const status of STATUS) {
      it(`reads ${status} as text on a card and on its own 15% tint`, () => {
        const fg = color(`status-${status}`);
        const card = color('surface-card');
        for (const surface of SURFACES) {
          assert.ok(contrast(fg, color(surface)) >= BODY_MIN, `${status} on ${surface}`);
        }
        const onTint = contrast(fg, tint(fg, card));
        assert.ok(onTint >= STATUS_TINT_MIN, `${status} on tint is ${onTint.toFixed(2)}`);
      });
    }
  });
}
