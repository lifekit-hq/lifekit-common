# Migrating to 6.0

6.0 is the first release since 5.9.1 to break an app's build. This note covers the
`@lifekit-hq/config` ESLint preset; the design-preset default (Lifekit instead of Carbon, `feat(ui)!`)
needs nothing beyond the upgrade. All six `@lifekit-hq/*` packages move together; bump them in one
commit.

## Supported versions

6.x supports Angular 21.2 and later 21.x, and Angular 22. The ESLint preset needs angular-eslint
21.3.1 or later on Angular 21, or any 22.x on Angular 22 (peer range `^21.3.1 || ^22.0.0`); CI
loads the preset against 21.3.1, the oldest version in that range.

The inline-style rule depends on the angular-eslint version. From angular-eslint 22.4 it reports a
constant `[style.x]` or `[ngStyle]` and allows one bound to a run-time value. Older versions,
including every 21.x, cannot tell the two apart, so there the preset allows every `[style.x]` and
`[ngStyle]` binding and reports only the `style="..."` attribute. An app can drop the override it added to
load the 6.0.0 preset on Angular 21 (`allowNgStyle: false, allowBindToStyle: false`).

## ESLint preset (`@lifekit-hq/config/eslint`)

Three rules that shipped as warnings "for one release" are errors, every disable needs a reason, and
two new rules are on. An app that runs `ng lint --max-warnings 0` already treats the warnings as
errors, so the first three rows below are what that run already shows.

| Change                                                           | What fails in an app                                                                                                              |
| ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `lifekit/no-raw-controls` is an **error**                        | A raw `<button>`, `<input>`, `<select>`, `<textarea>` or `<table>` where a `cmn-*` exists                                         |
| `lifekit/no-local-currency-format` is an **error**               | `Intl.NumberFormat` or `toLocaleString` with `style: 'currency'`, or the `currency` pipe                                          |
| `lifekit/require-disable-reason` is an **error**, for every rule | `// eslint-disable...` with no `-- reason`, for any rule (it was `lifekit/*` rules only)                                          |
| `reportUnusedDisableDirectives` is **error**                     | A disable comment that no longer suppresses anything                                                                              |
| `@angular-eslint/template/no-inline-styles` is an **error**      | `style="..."`, and from angular-eslint 22.4 a constant `[style.x]` or `[ngStyle]`; `[style.width.px]="column.width"` still passes |
| `lifekit/no-restricted-classes` is an **error** (new)            | A raw px class (`w-[12px]`) or an important class (`!p-2`, `p-2!`) in a template                                                  |

## Steps

1. **Bump** every `@lifekit-hq/*` dependency to `^6.0.0` and reinstall.
2. **Run** `npx ng lint` (or your lint script) and fix what it reports:
   - Disables: add the reason after `--` (`// eslint-disable-next-line rule -- why`), or delete the
     disable if the code no longer needs it. An unused disable is reported at the comment.
   - Raw controls and currency formatting: use the `cmn-*` component, `formatMoney` or `cmnMoney`
     the message names; if the library cannot cover the case, disable the rule for that line with
     a reason.
   - Inline styles: move a constant style to a class. A style bound to a run-time value
     (`[style.width.px]="x"`, `[ngStyle]="{width: w}"`) is allowed.
   - Raw px and `!` classes: use a token step (`p-cmn-4`, `text-cmn-sm`, a `--cmn-*` variable) and
     fix the cascade instead of forcing it with `!`. Classes built at run time are not read, and
     the rule reads templates only, not class strings in `.ts` files.
3. **Drop `--max-warnings 0`** if you added it only to promote these three warnings. It is harmless
   to keep.

finance-sentry carries the known debt (the reasonless disables and the inline styles and raw px
classes); the other apps are close to clean. The library lints itself with
`createEslintConfig({consumerGuardrails: false})`, which keeps the `lifekit/*` rules and the inline-style rule off; the unused-disable report applies to it too.
