import {signal} from '@angular/core';
import {APP_SEEDS} from '@lifekit-hq/tokens/engine';
import {applicationConfig, type Meta, moduleMetadata, type StoryObj} from '@storybook/angular';

import {APPEARANCE_STORE, type AppearanceStore} from '../../services/appearance/appearance.service';
import {provideDesignPresets} from '../../services/preset/preset.service';
import {SettingsSectionComponent} from '../settings-section/settings-section.component';
import {AppearanceSettingsComponent} from './appearance-settings.component';

/** Stands in for an app's `accountPreferencesStore`: it keeps the saved appearance in memory. */
function fakeAccountStore(): AppearanceStore {
  const appearance = signal<{theme: 'system' | 'light' | 'dark'} | null>(null);
  return {
    appearance: appearance as AppearanceStore['appearance'],
    patch: partial => {
      appearance.set(partial.appearance as never);
      return Promise.resolve(true);
    },
  };
}

const meta: Meta<AppearanceSettingsComponent> = {
  title: 'Components/AppearanceSettings',
  component: AppearanceSettingsComponent,
  tags: ['autodocs'],
  args: {appSeed: APP_SEEDS.fs.seed},
  parameters: {layout: 'padded'},
};

export default meta;
type Story = StoryObj<AppearanceSettingsComponent>;

/** The app has an account preferences store: the caption says the choice is synced. */
export const SyncedToAccount: Story = {
  decorators: [
    // `AppearanceService` is root-provided, so the store has to be in the application config.
    applicationConfig({providers: [{provide: APPEARANCE_STORE, useFactory: fakeAccountStore}]}),
  ],
};

/** No preferences endpoint: the choice is kept in this browser only, and the caption says so. */
export const DeviceOnly: Story = {};

/**
 * Every app gets a Design control above the colour with no configuration: Lifekit, chosen, Carbon
 * and Linear. The choice is kept on this device whatever the caption below says about the rest: it is not
 * part of the account appearance. Picking Carbon applies `data-preset="carbon"`.
 */
export const DesignDefault: Story = {};

/**
 * An app that brings a preset of its own, with its stylesheet, lists it with `provideDesignPresets`,
 * and it joins the ones every app has.
 */
export const WithAnotherPreset: Story = {
  decorators: [
    applicationConfig({
      providers: [provideDesignPresets({id: 'brand', label: 'Brand'})],
    }),
  ],
};

/** The way an app places it: the body of the standard Appearance section. */
export const InASettingsSection: Story = {
  decorators: [
    applicationConfig({providers: [{provide: APPEARANCE_STORE, useFactory: fakeAccountStore}]}),
    moduleMetadata({imports: [SettingsSectionComponent]}),
  ],
  render: args => ({
    props: args,
    template: `
      <div class="max-w-[900px]">
        <cmn-settings-section
          heading="Appearance"
          description="Light or dark, and the colour the app takes."
        >
          <cmn-appearance-settings [appSeed]="appSeed" />
        </cmn-settings-section>
      </div>
    `,
  }),
};
