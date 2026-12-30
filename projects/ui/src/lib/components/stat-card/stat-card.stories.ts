import type {Meta, StoryObj} from '@storybook/angular';

import {StatCardComponent} from './stat-card.component';

const meta: Meta<StatCardComponent> = {
  title: 'Components/StatCard',
  component: StatCardComponent,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<StatCardComponent>;

export const Default: Story = {
  args: {label: 'Total Wealth', value: '$1,420,892.12', delta: null},
};

/** A numeric amount plus a currency code is formatted in the app's locale by the library formatter. */
export const NumericMoney: Story = {
  args: {label: 'Total Wealth', value: 1420892.12, currency: 'EUR', delta: null},
};

/** A numeric value with no currency renders as a plain, locale-grouped number. */
export const NumericCount: Story = {
  args: {label: 'Accounts', value: 12480, delta: null},
};

export const WithPositiveDelta: Story = {
  args: {
    label: 'Banks',
    value: '$412,050.00',
    delta: 1.8,
    deltaLabel: '+1.8% this month',
  },
};

export const WithNegativeDelta: Story = {
  args: {
    label: 'Crypto',
    value: '$84,320.45',
    delta: -2.1,
    deltaLabel: '-2.1% this month',
  },
};

export const WithIcon: Story = {
  args: {
    label: 'Brokerage',
    value: '$924,521.67',
    delta: 1.8,
    deltaLabel: '+1.8%',
    icon: 'TrendingUp',
  },
};

export const Loading: Story = {
  args: {label: 'Total Wealth', value: '', loading: true},
};

export const ZeroDelta: Story = {
  args: {
    label: 'Total Wealth',
    value: '$1,420,892.12',
    delta: 0,
    deltaLabel: '0.0% this month',
  },
};

/** A value wider than the card wraps onto a second line; no digit is ever cut off. */
export const LongValue: Story = {
  args: {
    label: 'International Holdings',
    value: '$12,345,678,901.23',
    delta: 2.4,
    deltaLabel: '+2.4% this month',
  },
  render: args => ({
    props: args,
    template: `
      <div style="max-width: 160px">
        <cmn-stat-card
          [label]="label"
          [value]="value"
          [delta]="delta"
          [deltaLabel]="deltaLabel"
        />
      </div>
    `,
  }),
};

export const LoadingToLoaded: Story = {
  render: () => ({
    template: `
      <div class="grid grid-cols-2 gap-cmn-4 p-cmn-4 bg-surface-bg">
        <cmn-stat-card label="Total Wealth" value="" [loading]="true" [delta]="4.2" deltaLabel="+4.2% this month" />
        <cmn-stat-card label="Total Wealth" value="$1,420,892.12" [delta]="4.2" deltaLabel="+4.2% this month" icon="Wallet" />
      </div>
    `,
  }),
};

export const AllCards: Story = {
  render: () => ({
    template: `
      <div class="grid grid-cols-4 gap-cmn-4 p-cmn-4 bg-surface-bg">
        <cmn-stat-card label="Total Wealth" value="$1,420,892.12" [delta]="4.2" deltaLabel="+4.2% this month" icon="Wallet" />
        <cmn-stat-card label="Banks" value="$412,050.00" [delta]="1.8" deltaLabel="+1.8%" icon="Building2" />
        <cmn-stat-card label="Crypto" value="$84,320.45" [delta]="-2.1" deltaLabel="-2.1%" icon="Bitcoin" />
        <cmn-stat-card label="Brokerage" value="$924,521.67" [delta]="1.8" deltaLabel="+1.8%" icon="ChartNoAxesColumn" />
      </div>
    `,
  }),
};
