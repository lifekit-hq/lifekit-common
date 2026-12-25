/**
 * A colour that is a bare `var(--token)` gives Tailwind 3 nothing to put an alpha channel into, so
 * `border-status-warning/40` is dropped without a warning and the border falls back to Preflight's
 * gray-200 in both themes. This returns the colour as a function Tailwind calls with the opacity the
 * class asks for: no modifier keeps the plain `var(--token)` (so the CSS an app already ships does not
 * change), a modifier mixes the token with transparent, which follows the theme because the token is
 * still resolved at paint time. Tailwind hands a bare utility its `--tw-*-opacity` variable; that
 * stays the plain token too.
 */
const TW_OPACITY_VARIABLE = 'var(--tw-';

const tokenColour =
  value =>
  ({opacityValue}) =>
    opacityValue === undefined || String(opacityValue).startsWith(TW_OPACITY_VARIABLE)
      ? value
      : `color-mix(in srgb, ${value} calc(${opacityValue} * 100%), transparent)`;

/** Every `var(--token)` entry of a colour map as an opacity-aware colour. */
const withOpacity = colours =>
  Object.fromEntries(
    Object.entries(colours).map(([name, value]) => [
      name,
      typeof value === 'string' && value.startsWith('var(') ? tokenColour(value) : value,
    ])
  );

/**
 * Sizing is not spacing. `w-*`, `h-*`, `size-*`, `min-*`, `max-*` and `basis-*` size an element (a dot,
 * an avatar, a bar, a list cap) and keep Tailwind's numeric scale, which they read from `spacing`,
 * so replacing `spacing` below would drop every one of them without a warning. Each takes the
 * default scale plus whatever `spacing` adds (the `cmn-*` steps, the control heights and the page
 * rhythm), so `h-cmn-control-h` and `w-8` both still generate.
 */
const sizing = key => context =>
  require('tailwindcss/defaultTheme')[key]({
    ...context,
    theme: name =>
      name === 'spacing'
        ? {...require('tailwindcss/defaultTheme').spacing, ...context.theme('spacing')}
        : context.theme(name),
  });

const SIZING_KEYS = [
  'width',
  'height',
  'size',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'flexBasis',
];

/** @type {Partial<import('tailwindcss').Config>} */
module.exports = {
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    // Spacing is replaced, not extended: padding, margin, gap, `space-*`, inset, translate and the like
    // take the `cmn-*` steps below (plus 0 and 1px) and nothing else, so the space around and between
    // things is a step of the scale or a page-rhythm token and never a call-site number. Tailwind's own
    // 0.5, 1, 2 ... 96 steps are gone from this preset; `p-4` is `p-cmn-4`, the step with the same value.
    // 2px (`cmn-0.5`) is the one half step the scale keeps.
    spacing: {
      0: '0px',
      px: '1px',
      'cmn-0.5': '2px',
      'cmn-1': '4px',
      'cmn-2': '8px',
      'cmn-3': '12px',
      'cmn-4': '16px',
      'cmn-5': '20px',
      'cmn-6': '24px',
      'cmn-7': '28px',
      'cmn-8': '32px',
      'cmn-10': '40px',
      'cmn-touch': 'var(--size-touch)',
      'cmn-12': '48px',
      // Layout sizes (theme.css): 24 / 32 / 40 / 44, the control heights.
      'cmn-size-xs': 'var(--cmn-size-xs)',
      'cmn-size-sm': 'var(--cmn-size-sm)',
      'cmn-size-md': 'var(--cmn-size-md)',
      'cmn-size-lg': 'var(--cmn-size-lg)',
      // Desktop shell (theme.css): the side nav's two widths, 256 and 64.
      'cmn-nav': 'var(--cmn-nav-width)',
      'cmn-nav-rail': 'var(--cmn-nav-rail-width)',
      'cmn-nav-inset': 'var(--cmn-nav-inset)',
      'cmn-nav-gap': 'var(--cmn-nav-gap)',
      'cmn-nav-item': 'var(--cmn-nav-item-h)',
      'cmn-toggle-w': 'var(--cmn-toggle-w)',
      'cmn-toggle-h': 'var(--cmn-toggle-h)',
      'cmn-toggle-thumb': 'var(--cmn-toggle-thumb)',
      'cmn-toggle-pad': 'var(--cmn-toggle-pad)',
      'cmn-tabs-pad': 'var(--cmn-tabs-pad)',
      'cmn-tabs-gap': 'var(--cmn-tabs-gap)',
      'cmn-16': '64px',
      // Page rhythm (theme.css): semantic steps the page template owns. `px-cmn-page-gutter`,
      // `mt-cmn-title-gap`, `gap-cmn-section-gap`, `gap-cmn-group-gap`, `h-cmn-control-h`.
      'cmn-page-gutter': 'var(--cmn-page-gutter)',
      'cmn-title-gap': 'var(--cmn-title-gap)',
      'cmn-section-gap': 'var(--cmn-section-gap)',
      'cmn-group-gap': 'var(--cmn-group-gap)',
      'cmn-control-h': 'var(--cmn-control-h)',
    },

    // The type ramp: xs is the 12px label floor, sm the 14px compact body (held at a 1.5 line, so
    // 21px), md 16px, lg 20px, then 2xl to 4xl for headline and display, under 1.3 leading (the
    // floor the design judge holds multi-line text to).
    // Replaced, not extended: Tailwind's text-xs ... text-9xl are gone, so a size is a step of this ramp.
    // There is no xl (a second 20px step beside lg).
    fontSize: {
      'cmn-xs': ['0.75rem', {lineHeight: '1.33333'}],
      'cmn-sm': ['0.875rem', {lineHeight: '1.5'}],
      'cmn-md': ['1rem', {lineHeight: '1.5'}],
      'cmn-lg': ['1.25rem', {lineHeight: '1.4'}],
      'cmn-2xl': ['1.75rem', {lineHeight: '1.3'}],
      'cmn-3xl': ['2rem', {lineHeight: '1.3'}],
      'cmn-4xl': ['2.625rem', {lineHeight: '1.2'}],
    },

    ...Object.fromEntries(SIZING_KEYS.map(key => [key, sizing(key)])),

    extend: {
      colors: withOpacity({
        'surface-bg': 'var(--color-surface-bg)',
        'surface-card': 'var(--color-surface-card)',
        'surface-raised': 'var(--color-surface-raised)',
        'surface-hover': 'var(--color-surface-hover)',
        'surface-side': 'var(--color-surface-side)',
        skeleton: 'var(--color-skeleton)',
        'skeleton-sheen': 'var(--color-skeleton-sheen)',

        'text-primary': 'var(--color-text-primary)',
        'text-secondary': 'var(--color-text-secondary)',
        'text-disabled': 'var(--color-text-disabled)',
        'text-placeholder': 'var(--color-text-placeholder)',
        'text-inverse': 'var(--color-text-inverse)',

        'accent-100': 'var(--color-accent-100)',
        'accent-200': 'var(--color-accent-200)',
        'accent-300': 'var(--color-accent-300)',
        'accent-400': 'var(--color-accent-400)',
        'accent-500': 'var(--color-accent-500)',
        'accent-600': 'var(--color-accent-600)',
        'accent-700': 'var(--color-accent-700)',
        'accent-800': 'var(--color-accent-800)',
        'accent-900': 'var(--color-accent-900)',
        'accent-1000': 'var(--color-accent-1000)',
        'accent-default': 'var(--color-accent-default)',
        'accent-hover': 'var(--color-accent-hover)',
        'accent-active': 'var(--color-accent-active)',
        'accent-subtle': 'var(--color-accent-subtle)',

        'status-info': 'var(--color-status-info)',
        'status-success': 'var(--color-status-success)',
        'status-warning': 'var(--color-status-warning)',
        'status-error': 'var(--color-status-error)',
        'status-info-subtle': 'var(--color-status-info-subtle)',
        'status-success-subtle': 'var(--color-status-success-subtle)',
        'status-warning-subtle': 'var(--color-status-warning-subtle)',
        'status-error-subtle': 'var(--color-status-error-subtle)',

        'delta-up': 'var(--color-delta-up)',
        'delta-down': 'var(--color-delta-down)',

        'asset-equity': 'var(--color-asset-equity)',
        'asset-crypto': 'var(--color-asset-crypto)',
        'asset-cash': 'var(--color-asset-cash)',
        gain: 'var(--color-gain)',
        loss: 'var(--color-loss)',
        'flow-in': 'var(--color-flow-in)',
        'flow-out': 'var(--color-flow-out)',
        'flow-in-fill': 'var(--color-flow-in-fill)',
        'flow-out-fill': 'var(--color-flow-out-fill)',
        ...Object.fromEntries(
          [...Array.from({length: 14}, (_, i) => `category-${i + 1}`), 'category-other'].map(
            name => [name, `var(--color-${name})`]
          )
        ),

        'border-default': 'var(--color-border-default)',
        'border-strong': 'var(--color-border-strong)',
        'border-focus': 'var(--color-border-focus)',

        // The field fill (theme.css --cmn-field-bg); its outline is a 1px border in cmn-field-border.
        'cmn-field': 'var(--cmn-field-bg)',
        'cmn-field-border': 'var(--cmn-field-border-color)',
        'cmn-card-border': 'var(--cmn-card-border-color)',
        'cmn-shell': 'var(--cmn-shell-border-color)',
        'cmn-float': 'var(--cmn-float-border-color)',
        'cmn-segmented-outline': 'var(--cmn-segmented-outline)',
        'cmn-segmented-active': 'var(--cmn-segmented-active-bg)',
        'cmn-segmented-active-fg': 'var(--cmn-segmented-active-fg)',
        'cmn-nav-active': 'var(--cmn-nav-active-bg)',
        'cmn-btn-secondary': 'var(--cmn-btn-secondary-bg)',
        'cmn-btn-secondary-fg': 'var(--cmn-btn-secondary-fg)',
        'cmn-btn-secondary-hover': 'var(--cmn-btn-secondary-hover)',
        'cmn-btn-secondary-border': 'var(--cmn-btn-secondary-border)',
        'cmn-toggle-on': 'var(--cmn-toggle-on)',
        'cmn-tab-active': 'var(--cmn-tab-active-bg)',
        'cmn-tabs': 'var(--cmn-tabs-bg)',
        'cmn-table-head': 'var(--cmn-table-head-bg)',
      }),

      ringOffsetColor: {
        DEFAULT: 'var(--color-surface-card)',
      },

      fontFamily: {
        sans: ['var(--font-sans)'],
        base: ['var(--font-sans)'],
        display: ['var(--font-display)'],
        headline: ['var(--font-display)'],
        label: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },

      // Tailwind's `leading-tight` is 1.25, under the 1.3 floor the design judge holds multi-line
      // text to; the utility follows the type ramp instead.
      lineHeight: {
        tight: '1.3',
      },

      // The measure of body copy. `ch` is the width of a "0" in the text's own font and size, and
      // Instrument Sans sets about 1.55 characters of English per `ch`, so Tailwind's 65ch runs
      // lines of 91 to 102 characters, past the design judge's `line-length` aim of under 80. The
      // longest line of real app copy is 75 characters at 48ch, 78 at 50ch and 85 at 54ch, so 48ch
      // keeps a margin for copy with more narrow letters. Calm's Inter sets fewer characters per
      // `ch` (68 at most at 48ch). `cmn-prose`, the empty state and an app's own `max-w-prose` all
      // read this one value.
      maxWidth: {
        prose: '48ch',
      },

      borderRadius: {
        'cmn-sm': 'var(--radius-sm)',
        'cmn-md': 'var(--radius-md)',
        'cmn-lg': 'var(--radius-lg)',
        'cmn-full': 'var(--radius-full)',
        // The semantic radius, by role (theme.css --cmn-radius-*). Named `role-*` on purpose: Tailwind
        // writes same-property utilities in alphabetical order, and a caller's `rounded-cmn-full` has
        // always lost to a component's `rounded-cmn-md` (m after f). Names that sort before `full`
        // would flip that, so every consumer's override would change shape.
        'cmn-role-control': 'var(--cmn-radius-control)',
        'cmn-role-field': 'var(--cmn-radius-field)',
        'cmn-role-surface': 'var(--cmn-radius-surface)',
        'cmn-role-inset': 'var(--cmn-radius-inset)',
        'cmn-nav': 'var(--cmn-nav-item-radius)',
        'cmn-tab': 'var(--cmn-tab-radius)',
        'cmn-tabs': 'var(--cmn-tabs-radius)',
        'cmn-segmented': 'var(--cmn-segmented-radius)',
        'cmn-segmented-cell': 'var(--cmn-segmented-cell-radius)',
      },

      boxShadow: {
        'cmn-sm': 'var(--shadow-sm)',
        'cmn-md': 'var(--shadow-md)',
        'cmn-lg': 'var(--shadow-lg)',
        // The inset focus ring (a button, a tile): the border takes the focus colour, this adds
        // the 1px inside it and a 1px ground-coloured line inside that.
        'cmn-focus-inset':
          'inset 0 0 0 1px var(--color-border-focus), inset 0 0 0 2px var(--color-surface-card)',
        'cmn-card': 'var(--cmn-card-shadow)',
        'cmn-btn': 'var(--cmn-btn-shadow)',
      },
      // The 3px bar and the alert stripe width are off Tailwind's 0/1/2/4/8 steps.
      borderWidth: {
        'cmn-bar': '3px',
        'cmn-tab': 'var(--cmn-tab-indicator)',
        'cmn-stripe': 'var(--cmn-alert-stripe)',
      },

      keyframes: {
        'cmn-spin': {to: {transform: 'rotate(360deg)'}},
        'cmn-pulse': {
          '0%, 100%': {opacity: '1'},
          '50%': {opacity: '0.45'},
        },
        'cmn-fade-in': {
          from: {opacity: '0'},
          to: {opacity: '1'},
        },
        'cmn-slide-in': {
          from: {transform: 'translateY(10px) scale(0.98)', opacity: '0'},
          to: {transform: 'translateY(0) scale(1)', opacity: '1'},
        },
        'cmn-slide-in-right': {
          from: {transform: 'translateX(16px)', opacity: '0'},
          to: {transform: 'translateX(0)', opacity: '1'},
        },
      },

      animation: {
        'cmn-spin': 'cmn-spin 1s linear infinite',
        'cmn-pulse': 'cmn-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'cmn-fade-in': 'cmn-fade-in var(--cmn-duration-short) var(--cmn-ease-standard)',
        'cmn-slide-in': 'cmn-slide-in var(--cmn-duration-medium) var(--cmn-ease-decelerate)',
        'cmn-slide-in-right':
          'cmn-slide-in-right var(--cmn-duration-medium) var(--cmn-ease-decelerate)',
      },

      // A bare `transition`, `transition-colors` or `transition-opacity` takes the motion tokens
      // too, not Tailwind's 150ms and its own curve, so nothing in a component or an app carries a
      // duration the tokens do not own (and a design preset can retime them all).
      transitionDuration: {
        DEFAULT: 'var(--cmn-duration-short)',
        'cmn-short': 'var(--cmn-duration-short)',
        'cmn-medium': 'var(--cmn-duration-medium)',
        'cmn-long': 'var(--cmn-duration-long)',
      },

      transitionTimingFunction: {
        DEFAULT: 'var(--cmn-ease-standard)',
        'cmn-standard': 'var(--cmn-ease-standard)',
        'cmn-decelerate': 'var(--cmn-ease-decelerate)',
        'cmn-accelerate': 'var(--cmn-ease-accelerate)',
        'cmn-expressive': 'var(--cmn-ease-expressive-standard)',
        'cmn-expressive-decelerate': 'var(--cmn-ease-expressive-decelerate)',
        'cmn-expressive-accelerate': 'var(--cmn-ease-expressive-accelerate)',
      },
    },
  },
  plugins: [],
};
