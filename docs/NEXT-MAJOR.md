# Next major

The list of everything that goes in lifekit-common's next major, version 8.0.0. The rule that fills
it is in `AGENTS.md`, "Deprecate first". Each entry is code that still works and is marked
`@deprecated`; the next major removes every row below in one breaking change, with one
`docs/MIGRATING-TO-8.md`.

**Earliest date: Mar 24, 2027** (90 days after 7.0.0 on Dec 24, 2026). A major before that needs the
owner's rule skip on the merge card.

Add a row in the same pull request that adds the `@deprecated` tag. Never remove a row until the major
that removes the code.

| Deprecated                                                  | Added in         | Replacement                                                                                    |
| ----------------------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------------------- |
| `ThemeService.setAccent` (`@lifekit-hq/ui`)                 | 3.0.0            | `setSeed`                                                                                      |
| `ThemeService.resetAccent` (`@lifekit-hq/ui`)               | 3.0.0            | `resetSeed`                                                                                    |
| `ThemeService.getStoredAccent` (`@lifekit-hq/ui`)           | 3.0.0            | `getSeed`                                                                                      |
| `cmn-app-layout` input `avatarLabel` (`@lifekit-hq/ui`)     | 1.0.0 (see note) | `account`, which takes precedence                                                              |
| `cmn-app-layout` input `avatarMenuItems` (`@lifekit-hq/ui`) | 1.0.0 (see note) | `account`, which takes precedence                                                              |
| `PALETTE_THEME_ACTION` (`@lifekit-hq/ui`)                   | 3.3.0            | `APPEARANCE_PALETTE_ITEMS`, which can return to System                                         |
| `SERIES` (`@lifekit-hq/charts-core`)                        | 3.0.0            | The step number (1 is the accent, 9 the neutral), or `CATEGORICAL_STEPS` for the default order |

Note: the "Added in" column is the first release that contains the tag. The two avatar inputs and
`SERIES` and the `ThemeService` methods were marked in major releases (1.0.0, 3.0.0), not in a minor
that kept the old way working as the rule now asks; the rule applies to deprecations from now on.
The two avatar inputs go once both apps pass `account`; check that before the major.
