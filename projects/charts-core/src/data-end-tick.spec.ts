import {Chart, type ChartConfiguration} from 'chart.js';
import {afterEach, beforeAll, describe, expect, it, vi} from 'vitest';

import {buildLineChartConfig} from './line';
import {buildPriceChartConfig, buildPriceView, priceChartModel, type PricePoint} from './price';

/*
 * Defect: a time-spaced chart's x axis drew the round tick before the pinned data end on top of the
 * end's date ('Aug 26' over 'Sep 26' in a price block on the Warm base), because Instrument Sans is
 * narrow enough for Chart.js to keep both. The charts here draw in that face, loaded from the tokens'
 * own font package, so the widths match what apps draw.
 */

const DAY_MS = 86_400_000;
/** A Friday: the histories end on a trading day. */
const HISTORY_END = Date.UTC(2026, 8, 25);
const WEEKEND = new Set([0, 6]);
const WAVE_DAYS = 20;
const WARM_FACE =
  'url(/node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2)';

/** One close per weekday over the `days` before the history end, drifting around 100. */
function weekdayCloses(days: number): PricePoint[] {
  const closes: PricePoint[] = [];
  for (let time = HISTORY_END - days * DAY_MS; time <= HISTORY_END; time += DAY_MS) {
    if (!WEEKEND.has(new Date(time).getUTCDay())) {
      closes.push({time, value: 100 + 10 * Math.sin(closes.length / WAVE_DAYS)});
    }
  }
  return closes;
}

const mounted: Chart<'line'>[] = [];

function mount(width: number, height: number, config: ChartConfiguration<'line'>): Chart<'line'> {
  const host = document.createElement('div');
  host.style.cssText = `position:absolute;left:0;top:0;width:${width}px;height:${height}px`;
  const canvas = document.createElement('canvas');
  host.appendChild(canvas);
  document.body.appendChild(host);
  const chart = new Chart(canvas, config);
  mounted.push(chart);
  return chart;
}

const PRICE_TOKENS = {
  textSecondary: '#5e5d59',
  borderDefault: '#e8e6dc',
  surface: '#ffffff',
  success: '#0e7446',
  error: '#bb2530',
};

function priceChart(days: number, width: number): Chart<'line'> {
  const view = buildPriceView({
    series: [{label: 'ACME', points: weekdayCloses(days)}],
    period: 'MAX',
    mode: 'auto',
    valueFormat: 'price',
    currency: 'USD',
  });
  if (!view) {
    throw new Error('no price view');
  }
  const model = priceChartModel(view, 0);
  const handlers = {onScrub: vi.fn(), onRelease: vi.fn()};
  return mount(width, 256, buildPriceChartConfig(model, PRICE_TOKENS, handlers));
}

interface DrawnLabel {
  text: string;
  left: number;
  right: number;
}

/** The x labels as drawn: each one's text and the span of canvas its level text covers. */
function drawnLabels(chart: Chart<'line'>): DrawnLabel[] {
  const scale = chart.scales['x'];
  expect(scale.labelRotation).toBe(0);
  return scale.getLabelItems().map(item => {
    chart.ctx.font = item.font.string;
    const text = String(item.label);
    const width = chart.ctx.measureText(text).width;
    const centre = item.options.translation?.[0] ?? 0;
    return {text, left: centre - width / 2, right: centre + width / 2};
  });
}

/** Each pair of neighbouring labels whose drawn text overlaps. */
function overlaps(labels: DrawnLabel[]): string[] {
  return labels.flatMap((label, i) => {
    const next = labels.at(i + 1);
    return next && next.left < label.right ? [`${label.text} / ${next.text}`] : [];
  });
}

beforeAll(async () => {
  const face = new FontFace('Instrument Sans Variable', WARM_FACE, {weight: '400 700'});
  document.fonts.add(await face.load());
});

afterEach(() => {
  mounted.splice(0).forEach(c => c.destroy());
  document.body.replaceChildren();
});

describe('dataEndTickPlugin', () => {
  // 150 days from Tue 28 Apr: Chart.js steps 5e9 ms (about 58 days), so its ticks fall on 28 Apr,
  // 24 Jun and 21 Aug, and the data end on 25 Sep sits about 34 days after the last of them.
  it('drops the round tick whose date would cover the end date on a narrow price chart', () => {
    const labels = drawnLabels(priceChart(150, 210));
    expect(overlaps(labels)).toEqual([]);
    expect(labels.map(l => l.text)).toEqual(['Apr 26', 'Jun 26', 'Sep 26']);
  });

  it('keeps that round tick where the chart is wide enough for both dates', () => {
    const labels = drawnLabels(priceChart(150, 640));
    expect(overlaps(labels)).toEqual([]);
    expect(labels.map(l => l.text)).toEqual(['Apr 26', 'Jun 26', 'Aug 26', 'Sep 26']);
  });

  // 209 days back is a Saturday, so the line starts Mon 2 Mar: ticks every 5e9 ms on 2 Mar, 28 Apr,
  // 25 Jun and 22 Aug, and the end on 25 Sep. The line chart dates its ticks in the local zone.
  it('drops it on a time-spaced line chart too, keeping the end date', () => {
    const points = weekdayCloses(209).map(p => ({label: '', value: p.value, time: p.time}));
    const tokens = {accent: '#a64c2b', textSecondary: '#5e5d59', borderDefault: '#e8e6dc'};
    const config = buildLineChartConfig(points, tokens, 'USD', 'number', false, {xSpacing: 'time'});
    const labels = drawnLabels(mount(260, 192, config));
    const endDate = new Intl.DateTimeFormat('en-US', {month: 'short', day: 'numeric'}).format(
      HISTORY_END
    );
    expect(overlaps(labels)).toEqual([]);
    expect(labels).toHaveLength(4);
    expect(labels.at(-1)?.text).toBe(endDate);
  });
});
