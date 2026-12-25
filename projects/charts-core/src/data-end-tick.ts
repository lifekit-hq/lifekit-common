import {
  type CartesianScaleOptions,
  type FontSpec,
  type Plugin,
  type Scale,
  type Tick,
} from 'chart.js';
import {toFont, toRadians} from 'chart.js/helpers';

/** A label sits centred on its tick, so half its footprint reaches toward a neighbour. */
const CENTRED_SHARE = 0.5;

/** A tick label callback returns null to leave a tick unlabelled; such a tick draws no text. */
function hasText(label: Tick['label'] | null): label is string | string[] {
  return Array.isArray(label) ? label.length > 0 : typeof label === 'string' && label !== '';
}

/**
 * The length of axis a label takes up, centred on its tick: its width when level, and when Chart.js
 * has turned the labels to fit, the same footprint its autoSkip spaces turned labels by.
 */
function footprint(width: number, lineHeight: number, rotation: number): number {
  const cos = Math.abs(Math.cos(rotation));
  const sin = Math.abs(Math.sin(rotation));
  return lineHeight * cos > width * sin ? width / cos : lineHeight / sin;
}

/**
 * A linear x axis with `bounds: 'data'` steps its ticks from the data start and then pins one at the
 * data end, which can land half a step after the last round tick: Chart.js checks that gap only for
 * a set `max`, and its autoSkip assumes even spacing, so both labels stay and draw over each other.
 * Once layout has given every tick its pixel, this drops each labelled tick before the end whose
 * label would touch the end's, so the end keeps its date.
 */
export const dataEndTickPlugin: Plugin<'line'> = {
  id: 'dataEndTick',
  afterLayout(chart) {
    const scale = chart.scales['x'] as Scale<CartesianScaleOptions> | undefined;
    const end = scale?.ticks.at(-1);
    if (
      !scale?.options.display ||
      !scale.options.ticks.display ||
      end?.value !== scale.max ||
      !hasText(end.label)
    ) {
      return;
    }
    const {ctx} = chart;
    const font = toFont(scale.options.ticks.font as Partial<FontSpec>);
    const rotation = toRadians(scale.labelRotation ?? 0);
    ctx.save();
    ctx.font = font.string;
    const reach = (label: string | string[]): number => {
      const width = Math.max(...[label].flat().map(line => ctx.measureText(line).width));
      return footprint(width, font.lineHeight, rotation) * CENTRED_SHARE;
    };
    const endPixel = scale.getPixelForValue(end.value);
    const endReach = reach(end.label);
    const padding = scale.options.ticks.autoSkipPadding;
    // Ticks leave after layout and before the draw builds its label items from them. Layout sized
    // the axis from the widest, first and last labels, so a dropped label only leaves room.
    const before = scale.ticks.slice(0, -1);
    for (let i = before.length - 1; i >= 0; i--) {
      const {label, value} = before[i];
      if (hasText(label)) {
        const gap = Math.abs(endPixel - scale.getPixelForValue(value));
        if (gap >= endReach + reach(label) + padding) {
          break;
        }
        scale.ticks.splice(i, 1);
      }
    }
    ctx.restore();
  },
};
