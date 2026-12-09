import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  input,
  type Signal,
} from '@angular/core';
import {type ThemeMode} from '@lifekit-hq/core/preferences';
import {type LkThemeChoice, LkThemePicker} from '@lifekit-hq/elements';
import {DEFAULT_INTENSITY} from '@lifekit-hq/tokens/engine';

import {AppearanceService, THEME_MODES} from '../../services/appearance/appearance.service';
import {PresetService} from '../../services/preset/preset.service';
import {type ThemePreference} from '../../services/theme/theme.service';
import {APP_SEED} from '../../tokens/app-seed';
import {SegmentedComponent, type SegmentedOption} from '../segmented/segmented.component';

const LABELS: Record<ThemePreference, string> = {system: 'System', light: 'Light', dark: 'Dark'};

const MODE_OPTIONS: readonly SegmentedOption[] = THEME_MODES.map(value => ({
  value,
  label: LABELS[value],
}));

const MODE_HELP: Record<ThemePreference, string> = {
  system: 'Follows your device, and changes with it.',
  light: 'Always light.',
  dark: 'Always dark.',
};

const PRESET_HELP = 'The look of the whole app. Kept on this device.';
/** The custom property every seed stylesheet (`@lifekit-hq/tokens/seeds/<app>.css`) sets to its seed. */
const APP_SEED_PROPERTY = '--app-seed';

/** The app's seed from the seed theme on `<html>`; empty without a document or a seed stylesheet. */
function readAppSeed(): string {
  if (typeof document === 'undefined') {
    return '';
  }
  return getComputedStyle(document.documentElement).getPropertyValue(APP_SEED_PROPERTY).trim();
}

const SYNCED_CAPTION = 'Synced to your account';
const DEVICE_CAPTION = 'On this device';

/**
 * The body of the standard Appearance settings section: light or dark (System, Light, Dark) and the
 * colour the app takes, the same in every lifekit app. Put it inside a
 * `cmn-settings-section heading="Appearance"`; it renders its own caption, so leave the section's
 * `caption` unset.
 *
 * Changes apply at once. They go through `AppearanceService`, which writes the local cache (the page
 * changes now) and the account (`PATCH /api/me/preferences`) together, and applies the server's value
 * when the account loads. The caption says where the choice lives: "Synced to your account" when the
 * app has called `provideAppearanceSync`, "On this device" when it has not.
 *
 * A Design control lists the design presets above the colour: Lifekit, which an app gets with no
 * configuration, Carbon and Linear, plus any other the app brings with `provideDesignPresets`. The choice goes
 * through `PresetService` and stays on this device: it is not part of the account appearance.
 *
 * `appSeed` is the app's own colour (an `APP_SEEDS` entry): the picker's first swatch, and what a
 * reset goes back to. Omitted, it is the seed the app's seed stylesheet declares (`--app-seed`, read
 * once); an app with no seed stylesheet gets only the presets and a custom colour.
 */
@Component({
  selector: 'cmn-appearance-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SegmentedComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: {class: 'block'},
  template: `
    <div class="space-y-cmn-5">
      <div>
        <div class="font-label text-cmn-sm font-medium text-text-primary">Theme</div>
        <div class="mt-cmn-2">
          <cmn-segmented
            [options]="modeOptions"
            [value]="mode()"
            (valueChange)="onMode($event)"
            label="Theme"
          />
        </div>
        <p class="mt-cmn-2 text-cmn-xs leading-relaxed text-text-secondary">{{ modeHelp() }}</p>
      </div>

      @if (presetOptions.length > 1) {
        <div>
          <div class="font-label text-cmn-sm font-medium text-text-primary">Design</div>
          <div class="mt-cmn-2">
            <cmn-segmented
              [options]="presetOptions"
              [value]="preset()"
              (valueChange)="onPreset($event)"
              label="Design"
            />
          </div>
          <p class="mt-cmn-2 text-cmn-xs leading-relaxed text-text-secondary">{{ presetHelp }}</p>
        </div>
      }

      <lk-theme-picker
        [attr.app-seed]="effectiveSeed() || null"
        [seed]="seed()?.seed ?? ''"
        [intensity]="seed()?.intensity ?? defaultIntensity"
        (lk-theme-picker-change)="onSeed($event)"
      />

      <p class="text-cmn-xs font-medium text-text-secondary">{{ caption() }}</p>
    </div>
  `,
})
export class AppearanceSettingsComponent {
  private readonly appearance = inject(AppearanceService);
  private readonly presets = inject(PresetService);
  private readonly themeSeed = inject(APP_SEED) || readAppSeed();

  /** The app's own colour as `#rrggbb` (an `APP_SEEDS` entry); defaults to `APP_SEED`, then the seed theme's. */
  public readonly appSeed = input<string>('');

  protected readonly effectiveSeed = computed(() => this.appSeed() || this.themeSeed);

  protected readonly modeOptions = MODE_OPTIONS;
  protected readonly defaultIntensity = DEFAULT_INTENSITY;

  protected readonly mode: Signal<ThemeMode> = this.appearance.mode;
  protected readonly seed = this.appearance.seed;
  protected readonly preset = this.presets.preset;
  protected readonly presetHelp = PRESET_HELP;
  protected readonly presetOptions: readonly SegmentedOption[] = this.presets.available.map(
    ({id, label}) => ({value: id, label})
  );
  protected readonly modeHelp = computed(() => MODE_HELP[this.mode()]);
  protected readonly caption = computed(() =>
    this.appearance.synced ? SYNCED_CAPTION : DEVICE_CAPTION
  );

  constructor() {
    // Importing the class keeps the bundler from dropping the element; define it where it is used.
    if (!customElements.get('lk-theme-picker')) {
      customElements.define('lk-theme-picker', LkThemePicker);
    }
  }

  protected onMode(value: string): void {
    this.appearance.setMode(value as ThemePreference);
  }

  protected onPreset(value: string): void {
    this.presets.setPreset(value);
  }

  protected onSeed(event: Event): void {
    const {seed, intensity} = (event as CustomEvent<LkThemeChoice>).detail;
    if (seed === null) {
      this.appearance.resetSeed();
    } else {
      this.appearance.setSeed(seed, intensity);
    }
  }
}
