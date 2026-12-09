/**
 * The lifekit stylelint preset: stylelint-config-standard-scss (standards-first), Prettier owning
 * the layout, Tailwind v3 directives accepted, and the three CSS bans docs/design/guardrails.md
 * names (`!important`, `::ng-deep`, `100vh`).
 *
 * @type {import('stylelint').Config}
 */

// Tailwind v3 at-rules (and the v4 ones an app moving up will use) are not CSS to stylelint.
const TAILWIND_AT_RULES = [
  'tailwind',
  'apply',
  'layer',
  'config',
  'screen',
  'theme',
  'source',
  'utility',
  'variant',
  'custom-variant',
  'plugin',
  'reference',
];

// BEM on a kebab-case block: `cmn-link`, `cmn-link__icon`, `cmn-link--primary`. Plain kebab-case
// (the standard) is the same pattern without the two BEM separators.
const KEBAB = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*';
const BEM_CLASS = `^${KEBAB}(?:__${KEBAB})?(?:--${KEBAB})?$`;

export default {
  extends: ['stylelint-config-standard-scss', 'stylelint-prettier/recommended'],
  rules: {
    'scss/at-rule-no-unknown': [true, {ignoreAtRules: TAILWIND_AT_RULES}],
    // The standard's own setting, plus `@tailwind`: its directives stack with or without a blank
    // line between them and the `@import` above, and neither is a finding.
    'at-rule-empty-line-before': [
      'always',
      {
        except: ['blockless-after-same-name-blockless', 'first-nested'],
        ignore: ['after-comment'],
        ignoreAtRules: ['tailwind'],
      },
    ],
    // The cdk overlay stylesheet is imported ahead of `@tailwind`, and an app that puts its own
    // `@import` after the directives is still resolved in order by the Angular build.
    'no-invalid-position-at-import-rule': [true, {ignoreAtRules: ['tailwind']}],
    // Two lifekit conventions where the standard picks the other form: tokens are six-digit hex, the
    // form the contrast and drift tooling reads, and media queries are `min-width`/`max-width`, the
    // form Tailwind emits for `md:` and the breakpoint tests match.
    'color-hex-length': 'long',
    'media-feature-range-notation': 'prefix',
    // `::ng-deep` is unknown CSS; the ban below is the one finding it should produce.
    'selector-pseudo-element-no-unknown': [true, {ignorePseudoElements: ['ng-deep']}],
    'selector-class-pattern': [
      BEM_CLASS,
      {message: selector => `Expected class selector "${selector}" to be kebab-case or BEM`},
    ],

    // The bans. Each names its replacement, so the finding is the fix.
    'declaration-no-important': [
      true,
      {message: 'Unexpected !important: raise specificity or fix the cascade order instead'},
    ],
    'selector-pseudo-element-disallowed-list': [
      ['ng-deep'],
      {message: 'Unexpected ::ng-deep: style a component through its inputs or a design token'},
    ],
    'selector-pseudo-class-disallowed-list': [
      ['ng-deep'],
      {message: 'Unexpected :ng-deep: style a component through its inputs or a design token'},
    ],
    'declaration-property-value-disallowed-list': [
      {'/.*/': [/(?<![\w.-])100vh(?![\w-])/i]},
      {message: 'Unexpected 100vh: use 100dvh (or 100svh) so a phone address bar cannot clip it'},
    ],
  },
};
