import {_IdGenerator} from '@angular/cdk/a11y';
import {NgTemplateOutlet} from '@angular/common';
import {booleanAttribute, ChangeDetectionStrategy, Component, inject, input} from '@angular/core';

import {CmnListMotionDirective} from '../../directives/list-motion/list-motion.directive';
import {CardComponent} from '../card/card.component';

/**
 * Sticky on a phone, pinned under the app shell's top bar and its notices. Inside `cmn-app-layout`'s
 * scroll container a sticky offset counts from the container's padding edge, which the shell
 * already pushes below the top bar (`--cmn-content-inset-top`), so the header only adds the
 * notices' height (`--cmn-sticky-top`, 0px anywhere else). The surface fill hides the rows that
 * scroll under it.
 *
 * Carbon's contained-list header (heading-compact-01): sentence case at body size and semibold,
 * in the primary text colour, at least a 40px layout step tall. DESIGN.md allows no uppercase or
 * tracked micro-labels. The group gap sits under it; the page's section gap above it is larger,
 * so the heading reads as belonging to its rows.
 */
const HEADING_CLASSES =
  'flex min-h-cmn-size-md items-center justify-between gap-cmn-2 bg-surface-bg px-cmn-1 ' +
  'py-cmn-group-gap text-cmn-sm font-semibold text-text-primary ' +
  'max-md:sticky max-md:top-[var(--cmn-sticky-top,0px)] max-md:z-10';

/**
 * Clips the rows to the card's rounded corners. A row's fill reaches the card's edges (a swipe row's
 * opaque surface and its trays, a hover or selected tint), and unclipped its square corners are drawn
 * over the card's rounded border. The clip is a box inside the card's border that takes the card's
 * own radius, so it follows a preset's radius and never reaches the border. `overflow-clip`, not
 * `overflow-hidden`: the box is not a scroll container, so focus or `scrollIntoView` never scroll
 * the rows inside it.
 */
const ROWS_CLIP_CLASSES = 'overflow-clip rounded-[inherit]';

/**
 * A group of rows under a heading: one day of transactions, one status of alerts. The heading
 * names the section (`section` labelled by the heading text, not its aside) and, on a phone, sticks under the top bar while
 * its rows scroll past; the next section's heading pushes it out. The rows sit in an unpadded
 * `cmn-card` (`padding="none"`), so each row draws its own padding and dividers, clipped to the
 * card's rounded corners.
 *
 * Project a trailing summary (a day's total, a count) with the `cmnListSectionAside` attribute;
 * it sits at the heading's end. Set `card` to false when the rows bring their own container.
 *
 * Rows added, removed or reordered move (`CmnListMotionDirective`: Carbon's entrance, a faster exit
 * and a slide for the rows that shift), on the motion tokens and not at all under Reduce Motion.
 */
@Component({
  selector: 'cmn-list-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardComponent, NgTemplateOutlet],
  host: {class: 'block'},
  hostDirectives: [CmnListMotionDirective],
  template: `
    <section [attr.aria-labelledby]="headingId">
      <h2 [class]="headingClasses">
        <span [id]="headingId" class="min-w-0 truncate">{{ heading() }}</span>
        <ng-content select="[cmnListSectionAside]" />
      </h2>
      <ng-template #rows><ng-content /></ng-template>
      @if (card()) {
        <cmn-card padding="none">
          <div [class]="rowsClipClasses"><ng-container *ngTemplateOutlet="rows" /></div>
        </cmn-card>
      } @else {
        <ng-container *ngTemplateOutlet="rows" />
      }
    </section>
  `,
})
export class ListSectionComponent {
  public readonly heading = input.required<string>();
  /** Wraps the rows in a `cmn-card`; false leaves them bare. */
  public readonly card = input(true, {transform: booleanAttribute});

  protected readonly headingId = inject(_IdGenerator).getId('cmn-list-section-');
  protected readonly headingClasses = HEADING_CLASSES;
  protected readonly rowsClipClasses = ROWS_CLIP_CLASSES;
}
