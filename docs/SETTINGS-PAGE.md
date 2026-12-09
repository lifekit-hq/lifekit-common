# `cmn-settings-page`: Account, Session and About as the default Settings frame

`cmn-settings-page` (`@lifekit-hq/ui`) is the Settings page every lifekit app shares: a
`cmn-page kind="settings"` that draws **Account**, **About** and **Session** by itself, in the order
of [APP-SHELL-STANDARD.md](APP-SHELL-STANDARD.md) section 4, and gives the app the space between
them for its own sections. It is additive: `cmn-settings-section`, `cmn-account-section`,
`cmn-about-section` and `cmn-session-section` stay exported and work on their own.

```html
<cmn-settings-page appName="Lifekit" accountCaption="Signed in through the Lifekit gate">
  <cmn-settings-section heading="Appearance">
    <cmn-appearance-settings [appSeed]="appSeed" />
  </cmn-settings-section>
  <cmn-settings-section heading="Dispatch">...</cmn-settings-section>
  <cmn-danger-zone cmnSettingsFooter ... />
</cmn-settings-page>
```

## What it draws

| Position | Block              | From                                                                                                |
| -------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| 1        | Account            | `cmn-account-section`: `account` input, else the enclosing `cmn-app-layout`'s account               |
| 2        | the app's sections | the default content slot: Appearance, Notifications, app sections, Security, People                 |
| 3        | About              | `cmn-about-section`: `version` input, else the one given to `provideWhatsNew` / `provideLifekitApp` |
| 4        | the footer         | content marked `cmnSettingsFooter`: the danger zone                                                 |
| 5        | Session            | `cmn-session-section`: "Sign out of {`appName`}"                                                    |

The frame does not draw Appearance: it is the app's own section, written as above, because the
colour picker needs the app's `appSeed` (`APP_SEEDS[appId].seed` when the app uses
`provideLifekitApp`).

Inside a `cmn-app-layout` nothing needs binding: the account comes from the layout, and Sign out
reaches the layout's `(signOut)` (the same output the account menu, the palette and the More page
use), so the app binds Sign out once, on `cmn-app-layout`, and the page needs no `(signOut)`. Bind
`(signOut)` on `cmn-settings-page`, and pass `[account]`, only when the page is used outside a
layout. The page's own `(signOut)` also fires inside a layout; bind one of the two, not both, or the
session ends twice.

## Hiding a block

An app that cannot show a block names it in `hide` with the reason, which is the only way to leave
one out:

```html
<cmn-settings-page [hide]="{account: 'Identity is managed by the school SSO.'}"
  >…</cmn-settings-page
>
```

`hide` takes `account`, `about` or `session`. A blank reason hides nothing, so a block is never
dropped by accident, and the reason sits in the app's template for the next reader.

## What each app deletes

Read from each app's `main` on 2026-12-09. Each app's change lands in its own repository, after the
release that carries `cmn-settings-page` is installed. Every app also drops the imports the deleted
markup was the only user of (`cmn-setting-row`, `cmn-button`, `AccountService`, `APP_VERSION`).

| App               | Delete                                                                                                                                                                                                                            | Keep or add                                                                                                                                                                                                                                                |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lifekit-dashboard | `<cmn-page kind="settings">`; the hand-built Account section (Name, Email, "Not signed in" rows); the About section's Version row and its `version`/`APP_VERSION` field; the Session section with its `accounts.signOut()` button | `<cmn-settings-page appName="Lifekit">` around Appearance and Notifications; signs out through the layout's `(signOut)`                                                                                                                                    |
| devclaw           | `<cmn-page kind="settings">`; the hand-built Account section; the About section and its `VERSION` field. It has no Session block today: the frame adds one                                                                        | `<cmn-settings-page appName="devclaw">` around Appearance, "This devclaw" and Run window                                                                                                                                                                   |
| backstage         | `<cmn-page kind="settings">`; the hand-built Account section (`auth.me()` Name and Email rows); `<cmn-about-section />`; the hand-built Session section and its `auth.signOut()` button                                           | `<cmn-settings-page appName="Backstage">` around Appearance, Workspace: Agency and Browser extension; signs out through the layout's `(signOut)`, already bound on `cmn-app-layout`, so the page binds nothing                                             |
| basket            | `<cmn-page kind="settings">`; the Account `<dl>`; the About section (`basket v{{ version }}` and its What's new button); the "Sign out" section and its `signOut()` method                                                        | `<cmn-settings-page appName="basket">` around Appearance, Workspace, Security and People; signs out through the layout's `(signOut)`, already bound on `cmn-app-layout`, so the page binds nothing; the version and What's new come from `provideWhatsNew` |
| finance-sentry    | `<cmn-page kind="settings">`; the hand-built Sign out button under the danger zone                                                                                                                                                | `[hide]="{account: 'The profile is editable here, so the Profile section carries identity.'}"` and its Profile section as the first app section; the frame adds About (it has none) and Session                                                            |

`devclaw` and `backstage` need no `hide`. finance-sentry is the one app whose Account is an editable
profile, which `cmn-account-section` does not cover.
