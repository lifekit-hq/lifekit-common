import {componentWrapperDecorator, type Meta, type StoryObj} from '@storybook/angular';

import type {ChartPoint} from './line-chart.component';
import {LineChartComponent} from './line-chart.component';

const SAMPLE_DATA: ChartPoint[] = [
  {label: 'May', value: 1280000},
  {label: 'Jun', value: 1310000},
  {label: 'Jul', value: 1295000},
  {label: 'Aug', value: 1340000},
  {label: 'Sep', value: 1360000},
  {label: 'Oct', value: 1380000},
  {label: 'Nov', value: 1355000},
  {label: 'Dec', value: 1390000},
  {label: 'Jan', value: 1400000},
  {label: 'Feb', value: 1395000},
  {label: 'Mar', value: 1410000},
  {label: 'Apr', value: 1420892},
];

const SCORE_DATA: ChartPoint[] = [
  {label: 'May', value: 12},
  {label: 'Jun', value: 18},
  {label: 'Jul', value: 15},
  {label: 'Aug', value: 22},
  {label: 'Sep', value: 25},
];

const LONG_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const LONG_YEARS = 4;
const LONG_RANGE_DATA: ChartPoint[] = Array.from(
  {length: LONG_MONTHS.length * LONG_YEARS},
  (_, i) => ({
    label: `${LONG_MONTHS[i % LONG_MONTHS.length]} '${22 + Math.floor(i / LONG_MONTHS.length)}`,
    value: 980000 + i * 9500 + (i % 5) * 14000,
  })
);

const meta: Meta<LineChartComponent> = {
  title: 'Components/LineChart',
  component: LineChartComponent,
  tags: ['autodocs'],
  argTypes: {
    xSpacing: {
      control: 'inline-radio',
      options: ['even', 'time'],
      description:
        "`'even'` (default) gives each point an equal slot; `'time'` places each by the epoch-ms `time` on it.",
    },
    valueFormat: {
      control: 'inline-radio',
      options: ['currency', 'number', 'percent'],
      description:
        "How ticks and tooltips render values: a kind (`'currency'` default, `'number'`, `'percent'`) or a `(value, compact) => string` function.",
    },
  },
};

export default meta;
type Story = StoryObj<LineChartComponent>;

export const Default: Story = {
  args: {data: SAMPLE_DATA, label: 'Net Worth Performance', currency: 'USD'},
};

/** Unit-less series (a score): ticks and tooltip carry no currency symbol. */
export const NumberFormat: Story = {
  args: {data: SCORE_DATA, label: 'Health score', valueFormat: 'number'},
};

export const PercentFormat: Story = {
  args: {
    data: [
      {label: 'May', value: 41.5},
      {label: 'Jun', value: 44},
      {label: 'Jul', value: 43.2},
      {label: 'Aug', value: 47.8},
    ],
    label: 'Savings rate',
    valueFormat: 'percent',
  },
};

export const CustomFormatter: Story = {
  args: {
    data: SCORE_DATA,
    label: 'Health score',
    valueFormat: (value: number) => `${value} pts`,
  },
};

/** A sparkline: only the line, filling the host (here 12rem x 2.5rem) - no title, frame, axes or animation. Size it with a `height` on the element. */
export const Compact: Story = {
  args: {data: SAMPLE_DATA, compact: true},
  render: args => ({
    props: args,
    template:
      '<div style="display:flex;align-items:center;gap:1rem"><span>Trend</span><cmn-line-chart [data]="data" [compact]="compact" style="width:12rem;height:2.5rem"></cmn-line-chart></div>',
  }),
};

const DAY_MS = 86_400_000;
const FIRST_SIGNAL = Date.UTC(2026, 5, 1);
const SIGNAL_LEVELS = [1, 2, 2, 3, 1, 2];
// A burst of signals on the first days, then a long quiet gap, then a late pair.
const SIGNAL_DAYS = [0, 1, 2, 3, 70, 71];

const SIGNAL_TREND: ChartPoint[] = SIGNAL_LEVELS.map((value, i) => ({
  label: `Signal ${i + 1}`,
  value,
  time: FIRST_SIGNAL + SIGNAL_DAYS[i] * DAY_MS,
}));

/**
 * A sparkline that keeps what the trend means: `yDomain` pins low/medium/high (1-3) to fixed
 * heights, so a low-to-medium series does not draw like a medium-to-high one, and
 * `xSpacing="time"` places each point by its timestamp, so the burst stays a burst.
 */
export const CompactFixedDomainTimeSpaced: Story = {
  args: {data: SIGNAL_TREND, compact: true, yDomain: {min: 1, max: 3}, xSpacing: 'time'},
  render: args => ({
    props: args,
    template:
      '<div style="display:flex;align-items:center;gap:1rem"><span>Signals</span><cmn-line-chart [data]="data" [compact]="compact" [yDomain]="yDomain" [xSpacing]="xSpacing" style="width:12rem;height:2.5rem"></cmn-line-chart></div>',
  }),
};

/** The same options on the full chart: the y axis spans the fixed domain and x ticks read as dates. */
export const FixedDomainTimeSpaced: Story = {
  args: {
    data: SIGNAL_TREND,
    label: 'Radar signals',
    valueFormat: 'number',
    yDomain: {min: 0, max: 4},
    xSpacing: 'time',
  },
};

const WEEK_MS = 7 * DAY_MS;
const LAST_READING = Date.UTC(2026, 7, 24);
const READING_WEEKS = 38;
const READING_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const WEEKLY_READINGS: ChartPoint[] = Array.from({length: READING_WEEKS + 1}, (_, i) => {
  const time = LAST_READING - (READING_WEEKS - i) * WEEK_MS;
  return {label: READING_DATE.format(time), value: 61 + Math.round(2 * Math.sin(i / 3)), time};
});

/**
 * Nine months of weekly readings placed by date, in a phone-width card. The last date lands a few
 * weeks after a round tick; the chart drops that tick rather than draw the two dates over each other.
 */
export const TimeSpacedNarrow: Story = {
  args: {
    data: WEEKLY_READINGS,
    label: 'Resting heart rate',
    valueFormat: 'number',
    xSpacing: 'time',
  },
  decorators: [componentWrapperDecorator(story => `<div style="max-width:20rem">${story}</div>`)],
};

export const Empty: Story = {
  args: {data: [], label: 'Net Worth Performance', currency: 'USD'},
};

export const EmptyCustomMessage: Story = {
  args: {data: [], label: 'Exchange rate', emptyMessage: 'No rates recorded yet'},
};

export const DefaultDark: Story = {
  args: Default.args,
  globals: {theme: 'dark'},
};

export const EmptyDark: Story = {
  args: Empty.args,
  globals: {theme: 'dark'},
};

/**
 * Opt into scrub-to-read with `scrubbable`: a hovering mouse or a pressed finger gets a crosshair
 * and `(scrub)` reports the point under it; `(scrubEnd)` fires on release. The chart's own tooltip
 * steps aside. A focused chart scrubs by key too: Tab to it, then ArrowLeft/ArrowRight, Home and
 * End; Escape or Tab away releases. See "Patterns/Period hero" for the headline wired to it.
 */
export const Scrubbable: Story = {
  args: {data: SAMPLE_DATA, label: 'Net Worth Performance', scrubbable: true},
};

/**
 * Four years of months: x labels thin out so neighbours never touch, while the accessible name
 * still summarises the whole span and the hidden table carries every point.
 */
export const LongRange: Story = {
  args: {data: LONG_RANGE_DATA, label: 'Net Worth Performance', currency: 'USD'},
};

/**
 * The canvas is an image named by `label` and a derived summary (span, ends, trend; replace it
 * with `summary`), and a screen reader reaches every point in a data table. `showDataTable` opens the chart on
 * that table; the Table chip swaps back. Tab to the chart and ArrowLeft/ArrowRight, Home and End read a
 * point, announced politely.
 */
export const DataTable: Story = {
  args: {data: SCORE_DATA, label: 'Health score', valueFormat: 'number', showDataTable: true},
};
