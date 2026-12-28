import {ChangeDetectionStrategy, Component, computed, signal} from '@angular/core';
import {applicationConfig, type Meta, type StoryObj} from '@storybook/angular';

import {CMN_MEDIA_XL} from '../../tokens/breakpoints';
import {
  DescriptionItemComponent,
  DescriptionListComponent,
} from '../description-list/description-list.component';
import {ListItemRowComponent} from '../list-item-row/list-item-row.component';
import {ListSectionComponent} from '../list-section/list-section.component';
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
}

const CHORES: readonly Chore[] = [
  {id: 'c1', title: 'Book the boiler service', who: 'Alex', due: 'Fri'},
  {id: 'c2', title: 'Renew the car insurance', who: 'Sam', due: '14 Nov'},
  {id: 'c3', title: 'Return the library books', who: 'Alex', due: 'Sat'},
  {id: 'c4', title: 'Call the dentist about the crown', who: 'Sam', due: 'Tomorrow'},
  {id: 'c5', title: 'Pay the water bill', who: 'Alex', due: 'Mon'},
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(label => ({
  value: label,
  label,
}));

/**
 * A list-and-pane screen as an app writes it: the chores list opens its record in a pane beside it
 * from 1280px and in the drawer below that; ArrowDown and ArrowUp move the chosen row and Esc closes
 * the record. With no row chosen the pane shows a summary. The day row is seven
 * segments in the default segmented layout, which fits a 390px phone.
 */
@Component({
  selector: 'cmn-golden-chores-page',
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
      detailLabel="Chore"
      kind="split"
      title="Chores"
    >
      <cmn-segmented [options]="days" [(value)]="day" label="Day" />
      <cmn-list-section heading="This week">
        @for (chore of chores; track chore.id) {
          <cmn-list-item-row
            [action]="true"
            [label]="chore.title"
            [selected]="open() && chore.id === selectedId()"
            [sublabel]="chore.who + ' · ' + chore.due"
            (activated)="choose(chore.id)"
          />
        }
      </cmn-list-section>
      <div cmnPageDetailEmpty>
        <h2 class="mb-cmn-4 font-headline text-cmn-xl font-semibold text-text-primary">
          This week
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
  protected readonly chores = CHORES;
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
