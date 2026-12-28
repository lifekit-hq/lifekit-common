import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  signal,
} from '@angular/core';
import {provideRouter, RouterOutlet, withHashLocation} from '@angular/router';
import {applicationConfig, type Meta, type StoryObj} from '@storybook/angular';

import {AppLayoutComponent} from '../app-layout/app-layout.component';
import {
  DescriptionItemComponent,
  DescriptionListComponent,
} from '../description-list/description-list.component';
import {ListItemRowComponent} from '../list-item-row/list-item-row.component';
import {ListSectionComponent} from '../list-section/list-section.component';
import {SegmentedComponent} from '../segmented/segmented.component';
import type {NavItem} from '../sidebar-nav/sidebar-nav.component';
import {GOLDEN_DESKTOP, GOLDEN_PHONE, GOLDEN_VIEWPORTS} from './golden-screen';
import {PageComponent} from './page.component';

interface Payment {
  readonly id: string;
  readonly merchant: string;
  readonly account: string;
  readonly amount: string;
  readonly date: string;
}

const PAYMENTS: readonly Payment[] = [
  {
    id: 'p1',
    merchant: 'Northwind Market',
    account: 'Current account',
    amount: '-€42.18',
    date: '12 Nov',
  },
  {
    id: 'p2',
    merchant: 'City Transit',
    account: 'Current account',
    amount: '-€2.90',
    date: '12 Nov',
  },
  {id: 'p3', merchant: 'Salary', account: 'Current account', amount: '+€3,200.00', date: '10 Nov'},
  {id: 'p4', merchant: 'Corner Bakery', account: 'Credit card', amount: '-€6.40', date: '9 Nov'},
  {id: 'p5', merchant: 'Electric Co', account: 'Current account', amount: '-€88.00', date: '8 Nov'},
];

const NAV: NavItem[] = [
  {label: 'Home', icon: 'LayoutDashboard', route: '/home'},
  {label: 'Accounts', icon: 'Building2', route: '/accounts'},
  {label: 'Transactions', icon: 'ArrowLeftRight', route: '/transactions'},
  {label: 'Budgets', icon: 'Zap', route: '/budgets', group: 'More'},
  {label: 'Subscriptions', icon: 'Repeat', route: '/subscriptions', group: 'More'},
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'].map(label => ({
  value: label,
  label,
}));

/**
 * A list-and-pane screen as an app writes it: a transactions list that opens its record in a pane
 * beside it from 1024px and in the drawer below that. The arrow keys move the selection and Esc
 * closes the pane. The month row is a `layout="fit"` segmented control.
 */
@Component({
  selector: 'cmn-split-transactions-page',
  imports: [
    DescriptionItemComponent,
    DescriptionListComponent,
    ListItemRowComponent,
    ListSectionComponent,
    PageComponent,
    SegmentedComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-page
      [(detailOpen)]="open"
      (selectStep)="step($event)"
      detailLabel="Transaction"
      detailPlaceholder="Pick a transaction to see it here."
      kind="split"
      title="Transactions"
    >
      <cmn-segmented [options]="months" [(value)]="month" label="Month" layout="fit" />
      <cmn-list-section heading="November">
        @for (payment of payments; track payment.id) {
          <cmn-list-item-row
            [label]="payment.merchant"
            [action]="true"
            [sublabel]="payment.account + ' · ' + payment.date"
            (activated)="choose(payment.id)"
          >
            <span amount class="text-cmn-sm tabular-nums text-text-primary">{{
              payment.amount
            }}</span>
          </cmn-list-item-row>
        }
      </cmn-list-section>
      @if (selected(); as payment) {
        <div cmnPageDetail>
          <h2 class="mb-cmn-4 font-headline text-cmn-xl font-semibold text-text-primary">
            {{ payment.merchant }}
          </h2>
          <cmn-description-list>
            <cmn-description-item [value]="payment.amount" label="Amount" />
            <cmn-description-item [value]="payment.account" label="Account" />
            <cmn-description-item [value]="payment.date" label="Date" />
          </cmn-description-list>
        </div>
      }
    </cmn-page>
  `,
})
class SplitTransactionsPageComponent {
  protected readonly payments = PAYMENTS;
  protected readonly months = MONTHS;
  protected readonly month = signal('Nov');
  protected readonly open = signal(false);
  protected readonly selectedId = signal(PAYMENTS[0].id);
  protected readonly selected = computed(() => PAYMENTS.find(p => p.id === this.selectedId()));

  protected choose(id: string): void {
    this.selectedId.set(id);
    this.open.set(true);
  }

  protected step(by: 1 | -1): void {
    const index = PAYMENTS.findIndex(p => p.id === this.selectedId());
    const next = Math.min(PAYMENTS.length - 1, Math.max(0, index + by));
    this.choose(PAYMENTS[next].id);
  }
}

@Component({
  selector: 'cmn-split-shell',
  imports: [AppLayoutComponent, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    <cmn-app-layout [navItems]="nav" brand="Ledger" desktopTitleBar>
      <router-outlet />
    </cmn-app-layout>
  `,
})
class SplitShellComponent {
  protected readonly nav = NAV;
}

/**
 * The list-and-pane page in the shell with the PC title-bar option: from 1280px the title is the
 * top bar's heading, search sits in the sidebar, the sidebar lists More under its own heading
 * and the open record sits beside the list. On a phone it is the plain list with a bottom sheet.
 */
const meta: Meta<SplitShellComponent> = {
  title: 'Templates/Split',
  component: SplitShellComponent,
  parameters: {layout: 'fullscreen', viewport: {options: GOLDEN_VIEWPORTS}},
  decorators: [
    applicationConfig({
      providers: [
        provideRouter(
          [
            {
              path: 'transactions',
              component: SplitTransactionsPageComponent,
              data: {title: 'Transactions'},
            },
            {path: '**', redirectTo: 'transactions'},
          ],
          withHashLocation()
        ),
      ],
    }),
  ],
};

export default meta;
type Story = StoryObj<SplitShellComponent>;

export const Desktop: Story = {globals: GOLDEN_DESKTOP};

export const DesktopDark: Story = {globals: {...GOLDEN_DESKTOP, theme: 'dark'}};

export const Phone: Story = {globals: GOLDEN_PHONE};
