import {derive, normalizeHex, PRESETS} from '@lifekit-hq/tokens/engine';
import {css, html, LitElement, nothing, type PropertyDeclarations, type TemplateResult} from 'lit';

/** What `lk-theme-picker-change` carries: the chosen colour, or `null` for the app's own. */
export interface LkThemeChoice {
  seed: string | null;
}

const CUSTOM = 'custom';
const APP_DEFAULT = '';

let nextId = 0;

/**
 * Colour picker for Settings > Appearance: the app's own colour, the preset colours and any custom
 * colour. The palette is derived from the one colour by the `@lifekit-hq/tokens` engine, so every
 * choice keeps text and controls readable; a colour close to a status colour gets a note saying so.
 *
 * The element is controlled: it shows `seed` and emits `lk-theme-picker-change` with `{seed}`
 * (`seed: null` for the app's own colour). In an Angular app, use
 * `cmn-appearance-settings`, which hands that to `AppearanceService.setSeed` / `resetSeed`.
 *
 * @example
 * <lk-theme-picker app-seed="#175a6d" seed="#4f46e5"></lk-theme-picker>
 */
export class LkThemePicker extends LitElement {
  private readonly groupName = `lk-theme-picker-${nextId++}`;

  declare private customSeed: string;
  declare private nearStatusNote: string;

  public static override styles = css`
    :host {
      display: block;
      font-family: var(--font-sans);
      font-size: 0.875rem;
      color: var(--color-text-primary, #141413);
    }

    :host([hidden]) {
      display: none;
    }

    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
      min-width: 0;
    }

    legend,
    .label {
      margin-bottom: var(--space-2, 0.5rem);
      padding: 0;
      font-weight: 600;
    }

    .swatches {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2, 0.5rem);
    }

    .swatch {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: var(--space-2, 0.5rem);
      padding: var(--space-1, 0.25rem) var(--space-3, 0.75rem) var(--space-1, 0.25rem)
        var(--space-1, 0.25rem);
      border: 1px solid var(--color-border-default, #e8e6dc);
      border-radius: var(--radius-full);
      background: var(--color-surface-card, #ffffff);
      cursor: pointer;
    }

    .swatch:has(input:checked) {
      border-color: var(--color-accent-default, #a64c2b);
      background: var(--color-accent-subtle, #fef3ef);
    }

    .swatch:has(input:focus-visible),
    button:focus-visible,
    input[type='color']:focus-visible {
      outline: 2px solid var(--color-border-focus, #c15f3b);
      outline-offset: 2px;
    }

    .swatch input[type='radio'] {
      position: absolute;
      opacity: 0;
      pointer-events: none;
    }

    .chip {
      width: 1.5rem;
      height: 1.5rem;
      border-radius: 50%;
      border: 1px solid var(--color-border-default, #e8e6dc);
      background: var(--swatch);
    }

    .swatch input[type='color'] {
      width: 1.5rem;
      height: 1.5rem;
      padding: 0;
      border: 1px solid var(--color-border-default, #e8e6dc);
      border-radius: 50%;
      background-color: var(--color-surface-card, #ffffff);
      cursor: pointer;
    }

    .swatch input[type='color']::-webkit-color-swatch-wrapper {
      padding: 0;
    }

    .swatch input[type='color']::-webkit-color-swatch {
      border: 0;
      border-radius: 50%;
    }

    .swatch input[type='color']::-moz-color-swatch {
      border: 0;
      border-radius: 50%;
    }

    button.reset {
      padding: var(--space-1, 0.25rem) var(--space-2, 0.5rem);
      border: 1px solid transparent;
      border-radius: var(--radius-md);
      background: none;
      color: var(--color-text-secondary, #5e5d59);
      font: inherit;
      cursor: pointer;
    }

    .note {
      margin: var(--space-3, 0.75rem) 0 0;
      color: var(--color-text-secondary, #5e5d59);
    }

    button.reset {
      margin-top: var(--space-3, 0.75rem);
      border-color: var(--color-border-default, #e8e6dc);
      color: var(--color-text-primary, #141413);
    }

    button.reset:hover {
      background: var(--color-surface-raised, #f0eee6);
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }
  `;

  public static override properties: PropertyDeclarations = {
    appSeed: {type: String, attribute: 'app-seed', reflect: true},
    seed: {type: String, reflect: true},
    customSeed: {state: true},
    nearStatusNote: {state: true},
  };

  /** The app's own colour, offered as "App default". */
  declare public appSeed: string;
  /** The chosen colour (`#rrggbb`); empty for the app's own. */
  declare public seed: string;
  constructor() {
    super();
    this.appSeed = '';
    this.seed = '';
    this.customSeed = '';
    this.nearStatusNote = '';
  }

  protected override willUpdate(changed: Map<PropertyKey, unknown>): void {
    if (changed.has('seed') || changed.has('appSeed')) {
      const seed = normalizeHex(this.seed);
      if (seed && !this.isPreset(seed)) {
        this.customSeed = seed;
      }
      const effective = seed ?? normalizeHex(this.appSeed);
      this.nearStatusNote = effective ? (derive({seed: effective}).warnings[0]?.message ?? '') : '';
    }
  }

  private isPreset(seed: string): boolean {
    return PRESETS.some(preset => preset.seed === seed);
  }

  /** What Custom starts at before a colour is dialled in: the app's own colour, else the first preset. */
  private get customFallback(): string {
    return this.customSeed || normalizeHex(this.appSeed) || PRESETS[0].seed;
  }

  private get selected(): string {
    const seed = normalizeHex(this.seed);
    if (!seed) {
      return APP_DEFAULT;
    }
    return this.isPreset(seed) ? seed : CUSTOM;
  }

  private readonly onPick = (event: Event): void => {
    const value = (event.target as HTMLInputElement).value;
    if (value === APP_DEFAULT) {
      this.choose(null);
    } else {
      this.choose(value === CUSTOM ? this.customFallback : value);
    }
  };

  private readonly onCustomColour = (event: Event): void => {
    const seed = normalizeHex((event.target as HTMLInputElement).value);
    if (seed) {
      this.customSeed = seed;
      this.choose(seed);
    }
  };

  private readonly onReset = (): void => {
    this.choose(null);
  };

  private choose(seed: string | null): void {
    const choice: LkThemeChoice = {seed: normalizeHex(seed)};
    this.seed = choice.seed ?? '';
    this.dispatchEvent(
      new CustomEvent<LkThemeChoice>('lk-theme-picker-change', {
        detail: choice,
        bubbles: true,
        composed: true,
      })
    );
  }

  private renderSwatch(value: string, label: string, colour: string): TemplateResult {
    return html`
      <label class="swatch">
        <input
          type="radio"
          name=${this.groupName}
          .value=${value}
          .checked=${this.selected === value}
          @change=${this.onPick}
        />
        <span class="chip" style=${`--swatch: ${colour}`} aria-hidden="true"></span>
        <span>${label}</span>
      </label>
    `;
  }

  protected override render(): TemplateResult {
    const appSeed = normalizeHex(this.appSeed);
    return html`
      <fieldset>
        <legend>Colour</legend>
        <div class="swatches">
          ${appSeed ? this.renderSwatch(APP_DEFAULT, 'App default', appSeed) : nothing}
          ${PRESETS.map(preset => this.renderSwatch(preset.seed, preset.name, preset.seed))}
          <label class="swatch">
            <input
              type="radio"
              name=${this.groupName}
              .value=${CUSTOM}
              .checked=${this.selected === CUSTOM}
              @change=${this.onPick}
            />
            <input
              type="color"
              aria-label="Custom colour"
              .value=${this.customFallback}
              @input=${this.onCustomColour}
            />
            <span>Custom</span>
          </label>
        </div>
      </fieldset>

      ${
        this.nearStatusNote
          ? html`<p class="note" role="status">${this.nearStatusNote}</p>`
          : nothing
      }

      <button
        type="button"
        class="reset"
        ?disabled=${!normalizeHex(this.seed)}
        @click=${this.onReset}
      >
        Use the app's colour
      </button>
    `;
  }
}

customElements.define('lk-theme-picker', LkThemePicker);
