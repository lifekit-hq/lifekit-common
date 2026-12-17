# Guardrail checks

How the checks named in [guardrails.md](guardrails.md) read the rules: the consumer CSS preset, the
story-state categories and the consumer lint rules. The rules themselves, and which check holds each,
stay on the guardrails page.

## Consumer CSS (Z1 to Z3)

`@lifekit-hq/config/stylelint` is the one stylesheet preset. An app adds a `stylelint.config.mjs`
holding `export {default} from '@lifekit-hq/config/stylelint';`, a `lint:css` script running
`stylelint "src/**/*.{css,scss}"`, and runs it in CI. It extends `stylelint-config-standard-scss`
with Prettier owning the layout, and adds:

| Rule | Preset setting                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------------ |
| Z1   | `declaration-no-important`                                                                             |
| Z2   | `selector-pseudo-element-disallowed-list` for `ng-deep`                                                |
| Z3   | `declaration-property-value-disallowed-list` matching `100vh` in any property, bare or inside `calc()` |

Each finding names its replacement. Four settings carry no rule number, because they only let the
standard preset read lifekit's own CSS:

- Tailwind v3 at-rules (`@tailwind`, `@apply`, `@layer`, `@config`, `@screen`) are not
  unknown at-rules, and a `@tailwind` stack before an `@import` is in position.
- Class names are kebab-case or BEM (`cmn-link__icon--row`), the form the `cmn-*` classes take.
- Colours are six-digit hex and media queries use `min-width` and `max-width`, the forms the
  contrast and drift checks read and Tailwind emits; the standard prefers `#fff` and `width >= 768px`.
- Blank lines around the `@tailwind` directives are the author's choice.

The library lints its own `projects/**/*.{css,scss}` in CI, through `stylelint.config.mjs` at the
root. It excludes only the generated token files (`projects/tokens/seeds/*.css` and
`carbon-bridge.css`): their generators own the notation, and `npm run test:tokens` rebuilds them.
A disable comment in a stylesheet states its reason after `--`, as for the `lifekit/*` rules.

## Story-state categories (X2)

`scripts/check-story-states.mjs` holds each component in a category to a story per state, by
export name. A state a component cannot show yet is listed, with its reason, in
[`docs/story-states-baseline.json`](../story-states-baseline.json); the list only shrinks, and an
entry whose story lands fails the check until it is removed.

| Category      | Components                                                   | Required stories                                                  |
| ------------- | ------------------------------------------------------------ | ----------------------------------------------------------------- |
| Field         | input, textarea, select, date-range, search-input            | `Default`, `Filled`, `Disabled`, `ReadOnly`, `Error`              |
| Choice        | checkbox, toggle, segmented, chip                            | `Off` (or `Unchecked`), `On` (or `Checked`, `Chosen`), `Disabled` |
| Async surface | data-table (and its list rows), every chart, stat-card, chat | `Loading`, `Empty`, `Error`, populated, long content              |
| Feedback      | toast, alert                                                 | `Info`, `Success`, `Warning`, `Error`, `WithAction`, long content |
| Empty state   | empty-state                                                  | `FirstUse`, `NoResults`, `Error`                                  |
| Overlay       | dialog, drawer, command palette                              | one launcher story per service                                    |

## Consumer lint (X1, $1, K3, page-root, disables, inline styles, classes)

`@lifekit-hq/config`'s ESLint preset carries the `lifekit` plugin for apps:

- `lifekit/no-raw-controls` flags a raw `<button>`, `<input>`, `<select>`, `<textarea>` or
  `<table>` in a template where a `cmn-*` exists, and names the component to use. Input types with
  no component yet (`file`, `date`, `range` and the like) pass.
- `lifekit/no-local-currency-format` flags `Intl.NumberFormat` and `toLocaleString` with
  `style: 'currency'`, and the Angular `currency` pipe.
- `lifekit/page-root` holds a routed page to its template: the template root is `<cmn-page>` or
  `<cmn-more-page>`, the library's ready-made More tab, which is built on it, or `<cmn-auth-page>` /
  `<cmn-status-page>`, the shell-less `status` screens (whitespace, comments,
  `@let` and `<ng-template>` aside), and the page sets no padding, margin or width of its own. The page template owns them, so a spacing finding is fixed in
  `@lifekit-hq/ui` once, not per page. It flags a root that is anything else, content outside the
  `<cmn-page>`, and spacing on the `<cmn-page>` element (`class`, `style`, `[class.x]`,
  `[style.x]`) or on the page host: `host` metadata, `@HostBinding`, `styles`, and a `styleUrl`
  stylesheet it can read (flat CSS or SCSS; a nested `:host` block is not followed). Spacing on
  the page's own children is content, not the page. Spacing is a Tailwind `p-*`, `m-*`, `w-*`,
  `min-w-*`, `max-w-*` or `size-*` utility (any variant or `!`), or the CSS `padding`, `margin`,
  `width`, `min-width`, `max-width` and `inline-size` families. A dynamic `[class]` or `[ngClass]`
  expression is not read.
- `lifekit/require-disable-reason` asks every comment that disables a rule, `lifekit/*` or not,
  to say why after `--`, so each exception can be reviewed: `// eslint-disable-next-line rule -- why`.
  The preset also reports a disable that no longer suppresses anything
  (`linterOptions.reportUnusedDisableDirectives: 'error'`).
- `@angular-eslint/template/no-inline-styles` is on with `allowNgStyle` and `allowBindToStyle` set
  to `'dynamic'` where angular-eslint accepts it (22.4 and later): a `style` attribute and a
  constant `[style.x]` or `[ngStyle]` fail, a value only known at run time
  (`[style.width.px]="column.width"`) passes. On older angular-eslint (every 21.x) every binding
  passes and only the `style` attribute fails; see `docs/MIGRATING-TO-6.md`.
- `lifekit/no-restricted-classes` flags a raw px class (`w-[12px]`, `grid-cols-[1fr_200px]`) and an
  important class (`!p-2`, `md:!p-2`, `p-2!`) in a template: the static `class` attribute,
  `[class.x]`, and string literals in `[class]` and `[ngClass]`. A class chosen at run time is not
  read.

A lint rule sees one file, not the route table, so the preset applies `page-root` where a routed
page lives: `*.page.ts` and `*.page.html`, `*-page.component.ts` and `*-page.component.html`, and
anything under a `pages/` folder (inline templates included; specs and stories excluded). A component there that is not a routed page, such as an
auth screen or a layout shell with its own frame, disables the rule with a reason.

`page-root` is an error since 5.0; `no-raw-controls`, `no-local-currency-format` and
`require-disable-reason` are errors since 6.0 (warnings through 5.x), as are `no-inline-styles` and
`no-restricted-classes`. The library lints its own source with
`createEslintConfig({consumerGuardrails: false})`, since that is where the components themselves
are built. K3's two template rules are errors
from the start.
