import {ChangeDetectionStrategy, Component, computed, signal} from '@angular/core';
import {applicationConfig, type Meta, type StoryObj} from '@storybook/angular';

import {CMN_MEDIA_XL} from '../../tokens/breakpoints';
import {
  DescriptionItemComponent,
  DescriptionListComponent,
} from '../description-list/description-list.component';
import {ListItemRowComponent} from '../list-item-row/list-item-row.component';
import {ListSectionComponent} from '../list-section/list-section.component';
import {ProseComponent} from '../prose/prose.component';
import {SegmentedComponent} from '../segmented/segmented.component';
import {
  GOLDEN_DESKTOP,
  GOLDEN_PHONE,
  GOLDEN_VIEWPORTS,
  goldenProviders,
  GoldenShellComponent,
} from './golden-screen';
import {PageComponent} from './page.component';

interface Chore {
  readonly id: string;
  readonly title: string;
  readonly who: string;
  readonly due: string;
  readonly note: string;
}

interface Week {
  readonly heading: string;
  readonly chores: readonly Chore[];
}

/** In the order the rows are drawn, so ArrowDown and ArrowUp step through them as they read. */
const WEEKS: readonly Week[] = [
  {
    heading: 'This week',
    chores: [
      {
        id: 'c1',
        title: 'Book the boiler service',
        who: 'Alex',
        due: 'Fri',
        note: 'The last service was a year ago. The engineer needs someone home for the morning.',
      },
      {
        id: 'c3',
        title: 'Return the library books',
        who: 'Alex',
        due: 'Sat',
        note: 'Three books are due back at the central branch.',
      },
    ],
  },
  {
    heading: 'Next week',
    chores: [
      {
        id: 'c4',
        title: 'Call the dentist about the crown',
        who: 'Sam',
        due: 'Mon',
        note: 'Ask for an afternoon appointment.',
      },
      {
        id: 'c5',
        title: 'Pay the water bill',
        who: 'Alex',
        due: 'Tue',
        note: 'The quarterly bill came by post and is paid by card.',
      },
      {
        id: 'c2',
        title: 'Renew the car insurance',
        who: 'Sam',
        due: '14 Nov',
        note: 'The policy ends on 14 November. Compare two quotes before renewing.',
      },
    ],
  },
];

const CHORES: readonly Chore[] = WEEKS.flatMap(week => week.chores);

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(label => ({
  value: label,
  label,
}));

/**
 * A list-and-pane screen as an app writes it: the chores list opens its record in a pane beside it
 * from 1280px and in the drawer below that; ArrowDown and ArrowUp move the chosen row and Esc closes
 * the record. With no row chosen the pane shows a summary. The day row is seven
 * segments in the default segmented layout, which fits a 390px phone.
 *
 * The record's note and the two week sections are there for the route scan: its design judge
 * counts body text only in a `<p>` or an `<li>` and reads each role at its most common size, so a
 * page with no paragraph, or with one 14px and one 16px h2, is never held to the type hierarchy.
 * With them the PC title bar's h1 is judged against 14px body copy and 14px section headings, as on
 * an app's list page.
 */
@Component({
  selector: 'cmn-golden-chores-page',
  imports: [
    DescriptionItemComponent,
    DescriptionListComponent,
    ListItemRowComponent,
    ListSectionComponent,
    PageComponent,
    ProseComponent,
    SegmentedComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cmn-page
      [(detailOpen)]="open"
      (selectStep)="step($event)"
      detailLabel="Chore"
      kind="split"
      title="Chores"
    >
      <cmn-segmented [options]="days" [(value)]="day" label="Day" />
      @for (week of weeks; track week.heading) {
        <cmn-list-section [heading]="week.heading">
          @for (chore of week.chores; track chore.id) {
            <cmn-list-item-row
              [action]="true"
              [label]="chore.title"
              [selected]="open() && chore.id === selectedId()"
              [sublabel]="chore.who + ' · ' + chore.due"
              (activated)="choose(chore.id)"
            />
          }
        </cmn-list-section>
      }
      <div cmnPageDetailEmpty>
        <h2 class="mb-cmn-4 font-headline text-cmn-xl font-semibold text-text-primary">
          Open chores
        </h2>
        <cmn-description-list>
          <cmn-description-item label="Open" value="5" />
          <cmn-description-item label="Alex" value="3" />
          <cmn-description-item label="Sam" value="2" />
        </cmn-description-list>
      </div>
      @if (selected(); as chore) {
        <div cmnPageDetail>
          <h2 class="mb-cmn-4 font-headline text-cmn-xl font-semibold text-text-primary">
            {{ chore.title }}
          </h2>
          <cmn-prose class="mb-cmn-4">
            <p>{{ chore.note }}</p>
          </cmn-prose>
          <cmn-description-list>
            <cmn-description-item [value]="chore.who" label="Assigned to" />
            <cmn-description-item [value]="chore.due" label="Due" />
          </cmn-description-list>
        </div>
      }
    </cmn-page>
  `,
})
class ChoresPageComponent {
  protected readonly weeks = WEEKS;
  protected readonly days = DAYS;
  protected readonly day = signal('Wed');
  /** Open in the pane on a window wide enough for one, closed (list only) on a phone. */
  protected readonly open = signal(matchMedia(CMN_MEDIA_XL).matches);
  protected readonly selectedId = signal(CHORES[0].id);
  protected readonly selected = computed(() => CHORES.find(c => c.id === this.selectedId()));

  protected choose(id: string): void {
    this.selectedId.set(id);
    this.open.set(true);
  }

  protected step(by: 1 | -1): void {
    const index = CHORES.findIndex(c => c.id === this.selectedId());
    this.choose(CHORES[Math.min(CHORES.length - 1, Math.max(0, index + by))].id);
  }
}

/**
 * Golden screens for the split kind, in the shell with the PC title-bar option: from 1280px the
 * title is the top bar's heading, search sits in the sidebar, People and Settings sit under a More
 * heading and the open record sits beside the list.
 */
const meta: Meta<GoldenShellComponent> = {
  title: 'Templates/Split',
  component: GoldenShellComponent,
  parameters: {layout: 'fullscreen', viewport: {options: GOLDEN_VIEWPORTS}},
  decorators: [
    applicationConfig({
      providers: goldenProviders([
        {path: 'tasks', component: ChoresPageComponent, data: {title: 'Chores'}},
      ]),
    }),
  ],
  args: {start: '/tasks', desktopTitleBar: true},
};

export default meta;
type Story = StoryObj<GoldenShellComponent>;

export const Phone: Story = {globals: GOLDEN_PHONE};

export const PhoneDark: Story = {globals: {...GOLDEN_PHONE, theme: 'dark'}};

export const Desktop: Story = {globals: GOLDEN_DESKTOP};

export const DesktopDark: Story = {globals: {...GOLDEN_DESKTOP, theme: 'dark'}};

/**
 * The pane's summary, shown while no row is chosen: the close button empties the pane. It is drawn
 * on a desktop window; the `Phone` prefix is the screen baselines' story naming, not its size.
 */
export const PhoneEmpty: Story = {
  globals: GOLDEN_DESKTOP,
  play: async ({canvasElement}) => {
    canvasElement.querySelector<HTMLButtonElement>('[aria-label="Close details"]')?.click();
  },
};

/** Below 1280px a row opens its record in the drawer. */
export const PhoneDrawer: Story = {
  globals: GOLDEN_PHONE,
  play: async ({canvasElement}) => {
    canvasElement.querySelector<HTMLButtonElement>('cmn-list-item-row button')?.click();
  },
};
