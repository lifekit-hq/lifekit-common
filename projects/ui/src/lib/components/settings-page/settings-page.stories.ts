import {signal} from '@angular/core';
import {provideRouter} from '@angular/router';
import type {Meta, StoryObj} from '@storybook/angular';
import {applicationConfig, moduleMetadata} from '@storybook/angular';

import {APPEARANCE_STORE} from '../../services/appearance/appearance.service';
import {AppearanceSettingsComponent} from '../appearance-settings/appearance-settings.component';
import {DangerZoneComponent} from '../danger-zone/danger-zone.component';
import {SettingsSectionComponent} from '../settings-section/settings-section.component';
import {provideWhatsNew} from '../whats-new/whats-new.config';
import {SettingsPageComponent} from './settings-page.component';

const VERSION = '4.4.0';

const meta: Meta<SettingsPageComponent> = {
  title: 'Components/SettingsPage',
  component: SettingsPageComponent,
  tags: ['autodocs'],
  parameters: {layout: 'fullscreen'},
  args: {
    appName: 'Lifekit',
    account: {name: 'Ada Lovelace', email: 'ada@example.com'},
    accountCaption: 'Signed in through the Lifekit gate',
  },
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([]),
        provideWhatsNew({
          version: VERSION,
          storage: {getItem: () => VERSION, setItem: () => undefined},
        }),
        {
          provide: APPEARANCE_STORE,
          useValue: {appearance: signal(null), patch: () => Promise.resolve(true)},
        },
      ],
    }),
    moduleMetadata({
      imports: [AppearanceSettingsComponent, DangerZoneComponent, SettingsSectionComponent],
    }),
  ],
};

export default meta;
type Story = StoryObj<SettingsPageComponent>;

/** The frame with nothing added: Account, About and Session, in that order. */
export const Default: Story = {};

/** An app adds its own sections between Account and About, and a danger zone before Session. */
export const WithAppSections: Story = {
  render: args => ({
    props: args,
    template: `
      <cmn-settings-page [appName]="appName" [account]="account" [accountCaption]="accountCaption">
        <cmn-settings-section heading="Appearance" description="Light or dark, and the colour the app takes.">
          <cmn-appearance-settings appSeed="#175a6d" />
        </cmn-settings-section>
        <cmn-settings-section heading="Dispatch" description="How tasks reach an agent." caption="Synced to your account" />
        <cmn-danger-zone
          cmnSettingsFooter
          actionLabel="Delete account"
          description="Permanently delete your account and all associated data."
        />
      </cmn-settings-page>
    `,
  }),
};

/** An app that must leave a block out says why; a blank reason would leave it in. */
export const HiddenWithReason: Story = {
  args: {
    hide: {session: 'The gate ends the session, so this app has no Sign out of its own.'},
  },
};

/** The same frame in the phone viewport. */
export const Phone: Story = {globals: {viewport: {value: 'mobile2', isRotated: false}}};
