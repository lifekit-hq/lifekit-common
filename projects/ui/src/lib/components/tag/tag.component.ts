import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

/** The four status hues plus neutral; each a status-tinted tag. */
export type TagVariant = 'success' | 'error' | 'warning' | 'info' | 'neutral';
/** Tag sizes: 24px (default) and 32px tall. */
export type TagSize = 'md' | 'lg';

// A read-only tag: a tinted fill with text in the hue, both from the status roles so the look and
// light/dark set them, never a seed. Colour is never the only signal; the label says the status.
const VARIANT_CLASSES: Record<TagVariant, string> = {
  success: 'bg-status-success-subtle text-status-success',
  error: 'bg-status-error-subtle text-status-error',
  warning: 'bg-status-warning-subtle text-status-warning',
  info: 'bg-status-info-subtle text-status-info',
  neutral: 'bg-surface-raised text-text-secondary',
};

// 12px regular in a pill.
const BASE_CLASSES =
  'inline-flex items-center rounded-cmn-full px-cmn-2 text-cmn-xs font-label font-normal';

const SIZE_CLASSES: Record<TagSize, string> = {
  md: 'min-h-cmn-size-xs',
  lg: 'min-h-cmn-size-sm px-cmn-3',
};

@Component({
  selector: 'cmn-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<span [class]="classes()"><ng-content /></span>',
})
export class TagComponent {
  public readonly variant = input<TagVariant>('neutral');
  public readonly size = input<TagSize>('md');

  public readonly classes = computed(
    () => `${BASE_CLASSES} ${SIZE_CLASSES[this.size()]} ${VARIANT_CLASSES[this.variant()]}`
  );
}
