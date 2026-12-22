/**
 * What each Angular Material token reads from the looks. Every value is a `var()` on a theme.css
 * token, so a Material control follows the look (Warm or Calm), light and dark, increased contrast
 * and the app's seed accent with no Sass theme and no JS.
 */

/** `--mat-sys-*` colour roles. */
export const COLOURS = {
  primary: 'var(--color-accent-default)',
  'on-primary': 'var(--color-text-inverse)',
  'primary-container': 'var(--color-accent-subtle)',
  'on-primary-container': 'var(--color-text-primary)',
  'primary-fixed': 'var(--color-accent-subtle)',
  'primary-fixed-dim': 'var(--color-accent-subtle)',
  'on-primary-fixed': 'var(--color-text-primary)',
  'on-primary-fixed-variant': 'var(--color-text-secondary)',
  // Secondary is the neutral fill: a tonal button or a chosen chip is grey, as ours are.
  secondary: 'var(--color-text-secondary)',
  'on-secondary': 'var(--color-surface-card)',
  'secondary-container': 'var(--color-surface-raised)',
  'on-secondary-container': 'var(--color-text-primary)',
  'secondary-fixed': 'var(--color-surface-raised)',
  'secondary-fixed-dim': 'var(--color-surface-hover)',
  'on-secondary-fixed': 'var(--color-text-primary)',
  'on-secondary-fixed-variant': 'var(--color-text-secondary)',
  tertiary: 'var(--color-accent-default)',
  'on-tertiary': 'var(--color-text-inverse)',
  'tertiary-container': 'var(--color-accent-subtle)',
  'on-tertiary-container': 'var(--color-text-primary)',
  'tertiary-fixed': 'var(--color-accent-subtle)',
  'tertiary-fixed-dim': 'var(--color-accent-subtle)',
  'on-tertiary-fixed': 'var(--color-text-primary)',
  'on-tertiary-fixed-variant': 'var(--color-text-secondary)',
  error: 'var(--color-status-error)',
  'on-error': 'var(--color-text-inverse)',
  'error-container': 'var(--color-status-error-subtle)',
  'on-error-container': 'var(--color-text-primary)',
  background: 'var(--color-surface-bg)',
  'on-background': 'var(--color-text-primary)',
  surface: 'var(--color-surface-card)',
  'surface-bright': 'var(--color-surface-card)',
  'surface-dim': 'var(--color-surface-raised)',
  'surface-container-lowest': 'var(--color-surface-card)',
  'surface-container-low': 'var(--color-surface-card)',
  'surface-container': 'var(--color-surface-card)',
  'surface-container-high': 'var(--color-surface-card)',
  'surface-container-highest': 'var(--color-surface-raised)',
  'surface-variant': 'var(--color-surface-raised)',
  'surface-tint': 'transparent',
  'on-surface': 'var(--color-text-primary)',
  'on-surface-variant': 'var(--color-text-secondary)',
  outline: 'var(--color-border-strong)',
  'outline-variant': 'var(--color-border-default)',
  'inverse-surface': 'var(--color-text-primary)',
  'inverse-on-surface': 'var(--color-surface-bg)',
  'inverse-primary': 'color-mix(in srgb, var(--color-accent-default) 35%, var(--color-surface-bg))',
  scrim: '#000000',
  shadow: '#000000',
  neutral10: 'var(--color-text-primary)',
  'neutral-variant20': 'var(--color-text-primary)',
};

/** The type scale: `[size, line height, weight, family]`, on the `text-cmn-*` ramp. */
const DISPLAY = 'var(--font-display)';
const SANS = 'var(--font-sans)';
export const TYPE = {
  'display-large': ['2.625rem', '3.15rem', 700, DISPLAY],
  'display-medium': ['2.625rem', '3.15rem', 700, DISPLAY],
  'display-small': ['2rem', '2.6rem', 700, DISPLAY],
  'headline-large': ['2rem', '2.6rem', 700, DISPLAY],
  'headline-medium': ['1.75rem', '2.275rem', 600, DISPLAY],
  // A dialog's title: title-size text stays in the text font, as cmn dialogs keep it.
  'headline-small': ['1.25rem', '1.75rem', 600, SANS],
  'title-large': ['1.25rem', '1.75rem', 600, SANS],
  'title-medium': ['1rem', '1.5rem', 600, SANS],
  'title-small': ['0.875rem', '1.3125rem', 500, SANS],
  'body-large': ['1rem', '1.5rem', 400, SANS],
  'body-medium': ['0.875rem', '1.3125rem', 400, SANS],
  'body-small': ['0.75rem', '1rem', 400, SANS],
  'label-large': ['0.875rem', '1.3125rem', 500, SANS],
  'label-medium': ['0.75rem', '1rem', 500, SANS],
  'label-small': ['0.75rem', '1rem', 500, SANS],
};
export const PROMINENT_WEIGHT = 700;

/** `--mat-sys-*` shape, elevation and state roles. */
export const SHAPE = {
  'corner-none': '0',
  'corner-extra-small': 'var(--radius-sm)',
  'corner-extra-small-top': 'var(--radius-sm) var(--radius-sm) 0 0',
  'corner-small': 'var(--radius-md)',
  'corner-medium': 'var(--radius-lg)',
  'corner-large': 'var(--radius-lg)',
  'corner-large-top': 'var(--radius-lg) var(--radius-lg) 0 0',
  'corner-large-start': 'var(--radius-lg) 0 0 var(--radius-lg)',
  'corner-large-end': '0 var(--radius-lg) var(--radius-lg) 0',
  'corner-extra-large': 'var(--radius-lg)',
  'corner-extra-large-top': 'var(--radius-lg) var(--radius-lg) 0 0',
  'corner-full': 'var(--radius-full)',
  // Flat: a card is held by its hairline; only what floats casts a shadow.
  level0: 'none',
  level1: 'none',
  level2: 'var(--shadow-lg)',
  level3: 'var(--shadow-lg)',
  level4: 'var(--shadow-lg)',
  level5: 'var(--shadow-lg)',
  'hover-state-layer-opacity': '0.08',
  'focus-state-layer-opacity': '0.12',
  'pressed-state-layer-opacity': '0.12',
  'dragged-state-layer-opacity': '0.16',
};

const BUTTONS = ['filled', 'outlined', 'protected', 'text', 'tonal'];

/**
 * Component tokens the system roles cannot reach: the looks' one control height (44px on a phone,
 * 40px on a desktop, 32px there under Calm) and control corners.
 */
export const COMPONENTS = {
  ...Object.fromEntries(
    BUTTONS.flatMap(kind => [
      [`button-${kind}-container-height`, 'var(--cmn-control-h)'],
      [`button-${kind}-container-shape`, 'var(--cmn-radius-control)'],
    ])
  ),
  'icon-button-state-layer-size': 'var(--cmn-control-h)',
  'tab-container-height': 'var(--cmn-control-h)',
  'button-toggle-height': 'var(--cmn-control-h)',
  'form-field-container-height': 'var(--cmn-control-h)',
  'form-field-container-vertical-padding': 'calc((var(--cmn-control-h) - 1.5rem) / 2)',
  'form-field-outlined-container-shape': 'var(--cmn-radius-field)',
  'form-field-filled-container-shape': 'var(--cmn-radius-field)',
};

/** What no token reaches: ripples off, a focus ring, and the floating panels' hairline. */
export const RULES = `/* Ripples off. No transition, so Material drops the element at once instead of waiting for one
   to end. */
.mat-ripple-element {
  display: none;
  transition: none;
}

/* The switch handle and the tab body animate width, height and margin, which reflows the page on
   every toggle; the design scan fails any layout transition. The :root prefix outranks the
   component's own rule, which Angular injects after this stylesheet. */
:root .mat-mdc-slide-toggle .mdc-switch__handle,
:root .mat-mdc-slide-toggle .mdc-switch__handle::before,
:root .mat-mdc-slide-toggle .mdc-switch__handle::after,
:root .mat-mdc-tab-body-wrapper {
  transition: none;
}

/* Material shows the focus of a checkbox, radio or slider with a ripple element, which is off. */
.mat-mdc-button-base:focus-visible,
.mat-mdc-checkbox:has(input:focus-visible) .mdc-checkbox__background,
.mat-mdc-radio-button:has(input:focus-visible) .mdc-radio__background,
.mat-mdc-slide-toggle:has(button:focus-visible) .mdc-switch__track,
.mat-mdc-slider:has(input:focus-visible) .mdc-slider__thumb--focused .mdc-slider__thumb-knob {
  outline: 2px solid var(--color-border-focus);
  outline-offset: 2px;
}

/* Rows that clip their content draw the ring inside. */
.mat-mdc-menu-item:focus-visible,
.mat-mdc-option:focus-visible,
.mat-mdc-tab:focus-visible {
  outline: 2px solid var(--color-border-focus);
  outline-offset: -2px;
}

.mat-mdc-menu-panel,
.mat-mdc-select-panel,
.mat-mdc-autocomplete-panel,
.mat-mdc-dialog-surface {
  border: 1px solid var(--cmn-float-border-color);
}
`;
