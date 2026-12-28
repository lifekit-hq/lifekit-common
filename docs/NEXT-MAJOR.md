# Next major

Everything that goes in lifekit-common's next major, 8.0.0. Each entry still works and is marked
deprecated where it is defined. The rule that fills this list, its earliest date (Mar 24, 2027) and
the one `docs/MIGRATING-TO-8.md` are in `AGENTS.md`, "Deprecate first".

| Deprecated                                                                                       | Added in         | Replacement                                                                                    |
| ------------------------------------------------------------------------------------------------ | ---------------- | ---------------------------------------------------------------------------------------------- |
| `ThemeService.setAccent` (`@lifekit-hq/ui`)                                                      | 3.0.0            | `setSeed`                                                                                      |
| `ThemeService.resetAccent` (`@lifekit-hq/ui`)                                                    | 3.0.0            | `resetSeed`                                                                                    |
| `ThemeService.getStoredAccent` (`@lifekit-hq/ui`)                                                | 3.0.0            | `getSeed`                                                                                      |
| `cmn-app-layout` input `avatarLabel` (`@lifekit-hq/ui`)                                          | 1.0.0 (see note) | `account`, which takes precedence                                                              |
| `cmn-app-layout` input `avatarMenuItems` (`@lifekit-hq/ui`)                                      | 1.0.0 (see note) | `account`, which takes precedence                                                              |
| `PALETTE_THEME_ACTION` (`@lifekit-hq/ui`)                                                        | 3.3.0            | `APPEARANCE_PALETTE_ITEMS`, which can return to System                                         |
| `SERIES` (`@lifekit-hq/charts-core`)                                                             | 3.0.0            | The step number (1 is the accent, 9 the neutral), or `CATEGORICAL_STEPS` for the default order |
| `--cmn-ease-emphasized-decelerate` and `--cmn-ease-emphasized-accelerate` (`@lifekit-hq/tokens`) | 4.5.0            | `--cmn-ease-decelerate` and `--cmn-ease-accelerate`                                            |
| `--color-delta-up` and `--color-delta-down` (`@lifekit-hq/tokens`)                               | 3.2.0            | `--color-gain` and `--color-loss`                                                              |
| The `status-bar-style` app rule of `lifekit-chrome-check drift` warns (`@lifekit-hq/tokens`)     | 7.3.0            | It fails like the other app rules: it moves from `WARN_RULES` to `APP_RULES`                   |

Note: "Added in" is the first release that contains the deprecation. The avatar inputs, `SERIES`
and the `ThemeService` methods were marked in major releases, not in a minor that kept the old way
working as the rule now asks.

A row no app uses may be removed in a minor after checking every app; it need not wait for the major.
