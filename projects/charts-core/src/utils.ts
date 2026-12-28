import {type Plugin} from 'chart.js';

import {type ChartDelta, type ChartValueFormat, type ChartValueFormatter} from './types';

export function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/** Canvas text size (px): the 12px floor, the smallest step of the type ramp. */
export const CHART_FONT_SIZE = 12;

/** `--color-chart-series-N` with its light-theme value as the fallback, read when the token is unavailable. */
const SERIES_COLORS: readonly (() => string)[] = [
  () => cssVar('--color-chart-series-1', '#a64c2b'),
  () => cssVar('--color-chart-series-2', '#0095bb'),
  () => cssVar('--color-chart-series-3', '#717900'),
  () => cssVar('--color-chart-series-4', '#8f76d5'),
  () => cssVar('--color-chart-series-5', '#956800'),
  () => cssVar('--color-chart-series-6', '#5388dd'),
  () => cssVar('--color-chart-series-7', '#00837d'),
  () => cssVar('--color-chart-series-8', '#b767b2'),
  () => cssVar('--color-chart-series-9', '#6b6a63'),
];

/**
 * Named steps of the series palette as it shipped before the seed engine.
 *
 * @deprecated The series now come from the seed's categorical ramp, so a step's colour follows the
 * seed and no longer matches its name. Use the step number (1 is the accent, 9 the neutral), or
 * `CATEGORICAL_STEPS` for the default order.
 */
export const SERIES = {
  accent: 1,
  amber: 2,
  violet: 3,
  lime: 4,
  pink: 5,
  blue: 6,
  green: 7,
  red: 8,
  slate: 9,
} as const;

/** The neutral step, for "other" or a muted comparison series. */
export const NEUTRAL_STEP = SERIES_COLORS.length;

const ACCENT_STEP = 1;
/** The ramp step the engine walks to last, which lands just short of the accent on the wheel. */
const NEAR_ACCENT_STEP = NEUTRAL_STEP - 1;
const STEPS_BEFORE_NEAR_ACCENT = Array.from(
  {length: NEAR_ACCENT_STEP - ACCENT_STEP},
  (_, i) => i + ACCENT_STEP
);

/**
 * The categorical steps in drawing order: the accent, then the engine's ramp, whose neighbours it
 * already keeps apart on the wheel. The step that lands beside the accent is swapped with the one
 * before it, so a ring's wrap-around (its last slice next to its first) stays apart too.
 */
export const CATEGORICAL_STEPS: readonly number[] = [
  ...STEPS_BEFORE_NEAR_ACCENT.slice(0, -1),
  NEAR_ACCENT_STEP,
  ...STEPS_BEFORE_NEAR_ACCENT.slice(-1),
];

/** Default colour of series step `step` (1-based): its `--color-chart-series-N` token. */
export function seriesColor(step: number): string {
  return SERIES_COLORS[step - 1]();
}

const FALLBACK_FONT_FAMILY =
  "'Instrument Sans Variable', 'Commissioner Variable', 'Instrument Sans', system-ui, sans-serif";

/** Canvas text cannot inherit CSS, so charts read the token font stack explicitly. */
export function chartFontFamily(): string {
  return cssVar('--font-sans', FALLBACK_FONT_FAMILY);
}

/** The font stack a chart should draw with: its resolved token, else the token default. */
export function fontFamily(tokens: {fontFamily?: string}): string {
  return tokens.fontFamily ?? FALLBACK_FONT_FAMILY;
}

/** True when the series holds nothing to draw (no points at all). */
export function isSeriesEmpty(series: readonly {points: readonly unknown[]}[]): boolean {
  return series.every(s => s.points.length === 0);
}

/** Below this chart width (px) x labels are thinned so neighbours cannot touch. */
export const NARROW_CHART_WIDTH = 480;
const NARROW_TICK_LIMIT = 4;

/** Max x ticks for a chart of `width` px: the configured desktop limit, thinned when narrow. */
export function xTickLimit(width: number, wideLimit: number): number {
  return width < NARROW_CHART_WIDTH ? Math.min(NARROW_TICK_LIMIT, wideLimit) : wideLimit;
}

/**
 * Chart.js plugin that re-resolves the x `maxTicksLimit` from the live chart width before
 * every layout pass. `maxTicksLimit` is not typed as scriptable, so a plugin is the safe way
 * to make tick density follow the chart's size (initial render, resize, and data updates).
 */
export function xTickLimitPlugin(wideLimit: number): Plugin {
  return {
    id: 'xTickLimit',
    beforeLayout(chart) {
      const x = chart.options.scales?.['x'] as {ticks?: {maxTicksLimit?: number}} | undefined;
      if (x?.ticks) {
        x.ticks.maxTicksLimit = xTickLimit(chart.width, wideLimit);
      }
    },
  };
}

export function money(value: number, currency: string, compact = false): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: compact ? 'compact' : 'standard',
    minimumFractionDigits: 0,
    maximumFractionDigits: compact ? 1 : 0,
  }).format(value);
}

const NUMBER_DIGITS = 2;
const NUMBER_COMPACT_DIGITS = 1;
const COMPACT_THRESHOLD = 1000;

/** A plain unit-less number: no currency symbol, up to two decimals (one when compact and 1000 or above). */
export function plainNumber(value: number, compact = false): string {
  const abbreviate = compact && Math.abs(value) >= COMPACT_THRESHOLD;
  return new Intl.NumberFormat('en-US', {
    notation: abbreviate ? 'compact' : 'standard',
    maximumFractionDigits: abbreviate ? NUMBER_COMPACT_DIGITS : NUMBER_DIGITS,
  }).format(value);
}

/** A percentage, where `value` is already in percent units (62.5 renders as `62.5%`); compact axis ticks keep at most one decimal, dropping a trailing `.0`. */
export function percent(value: number, compact = false): string {
  if (compact) {
    return `${new Intl.NumberFormat('en-US', {maximumFractionDigits: NUMBER_COMPACT_DIGITS}).format(value)}%`;
  }
  return `${value.toFixed(1)}%`;
}

/** Resolves a `ChartValueFormat` to the formatter every tick and tooltip of a chart shares. */
export function valueFormatter(format: ChartValueFormat, currency: string): ChartValueFormatter {
  if (typeof format === 'function') {
    return format;
  }
  switch (format) {
    case 'number':
      return plainNumber;
    case 'percent':
      return percent;
    default:
      return (value, compact) => money(value, currency, compact);
  }
}

const PERCENT_SCALE = 100;

/** How far `to` moved from `from`: the absolute change and the change as a percent of `|from|`. */
export function chartDelta(from: number, to: number): ChartDelta {
  const change = to - from;
  return {change, percent: from === 0 ? null : (change / Math.abs(from)) * PERCENT_SCALE};
}
