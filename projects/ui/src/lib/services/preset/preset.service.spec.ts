import {TestBed} from '@angular/core/testing';
import {afterEach, describe, expect, it} from 'vitest';

import {LOCAL_STORAGE} from '../theme/theme.service';
import {
  DEFAULT_PRESET,
  DESIGN_PRESETS,
  type DesignPresetOption,
  PresetService,
  provideDesignPresets,
} from './preset.service';

const CALM: DesignPresetOption = {id: 'calm', label: 'Calm'};
const BRAND: DesignPresetOption = {id: 'brand', label: 'Brand'};
const SOFT: DesignPresetOption = {id: 'soft', label: 'Soft'};

class MemoryStorage implements Storage {
  private readonly map = new Map<string, string>();

  public get length(): number {
    return this.map.size;
  }

  public clear(): void {
    this.map.clear();
  }

  public getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  public key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  public removeItem(key: string): void {
    this.map.delete(key);
  }

  public setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

/** A storage that refuses every call, as a locked-down browser does. */
class BlockedStorage extends MemoryStorage {
  public override getItem(): string | null {
    throw new Error('blocked');
  }

  public override setItem(): void {
    throw new Error('blocked');
  }

  public override removeItem(): void {
    throw new Error('blocked');
  }
}

function build(options: {stored?: string; offered?: DesignPresetOption[]; storage?: Storage}): {
  service: PresetService;
  storage: Storage;
} {
  const storage = options.storage ?? new MemoryStorage();
  if (options.stored !== undefined) {
    storage.setItem('cmn-preset', options.stored);
  }
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      {provide: LOCAL_STORAGE, useValue: storage},
      ...(options.offered ? [provideDesignPresets(...options.offered)] : []),
    ],
  });
  return {service: TestBed.inject(PresetService), storage};
}

const attribute = (): string | null => document.documentElement.getAttribute('data-preset');

describe('PresetService', () => {
  afterEach(() => document.documentElement.removeAttribute('data-preset'));

  it('is Warm with no attribute and nothing stored by default', () => {
    const {service, storage} = build({});
    expect(service.preset()).toBe(DEFAULT_PRESET);
    expect(DEFAULT_PRESET).toBe('warm');
    expect(attribute()).toBeNull();
    expect(storage.getItem('cmn-preset')).toBeNull();
  });

  it('offers every preset the library ships with no configuration', () => {
    const {service} = build({});
    expect(service.available).toEqual([
      {id: 'warm', label: 'Warm'},
      {id: 'calm', label: 'Calm'},
    ]);
  });

  it('keeps the shipped presets first and ignores a repeat of any among the provided presets', () => {
    const {service} = build({
      offered: [BRAND, {id: 'warm', label: 'Other'}, {id: 'calm', label: 'Other'}, SOFT],
    });
    expect(service.available.map(p => p.id)).toEqual(['warm', 'calm', 'brand', 'soft']);
    expect(service.available.map(p => p.label).slice(0, 2)).toEqual(['Warm', 'Calm']);
  });

  it('applies Calm with nothing provided, as the app has no way to offer it otherwise', () => {
    const {service} = build({});
    service.setPreset('calm');
    expect(attribute()).toBe('calm');
  });

  it('sets data-preset, publishes the signal and persists a chosen preset', () => {
    const {service, storage} = build({});
    service.setPreset('calm');
    expect(attribute()).toBe('calm');
    expect(service.preset()).toBe('calm');
    expect(service.getPreset()).toBe('calm');
    expect(storage.getItem('cmn-preset')).toBe('calm');
  });

  it('goes back to Warm by removing the attribute and storing lifekit as the choice', () => {
    const {service, storage} = build({});
    service.setPreset('calm');
    service.setPreset('warm');
    expect(attribute()).toBeNull();
    expect(service.preset()).toBe('warm');
    expect(storage.getItem('cmn-preset')).toBe('warm');
  });

  it('stores an explicit Warm pick even when nothing was stored before', () => {
    const {service, storage} = build({});
    expect(storage.getItem('cmn-preset')).toBeNull();
    service.setPreset('warm');
    expect(storage.getItem('cmn-preset')).toBe('warm');
  });

  it('keeps a Warm pick across a reload on an app whose index.html ships another preset', () => {
    document.documentElement.setAttribute('data-preset', 'calm');
    const first = build({});
    expect(first.service.preset()).toBe('calm');
    first.service.setPreset('warm');
    expect(attribute()).toBeNull();

    // reload: the page ships its default again, the stored choice is all that survives
    document.documentElement.setAttribute('data-preset', 'calm');
    const second = build({storage: first.storage});
    expect(second.service.preset()).toBe('warm');
    expect(attribute()).toBeNull();
  });

  it('reads a stored lifekit as a choice that beats the page default', () => {
    document.documentElement.setAttribute('data-preset', 'calm');
    const {service} = build({stored: 'warm'});
    expect(service.preset()).toBe('warm');
    expect(attribute()).toBeNull();
  });

  it('keeps a Calm pick made before Warm became the default', () => {
    const {service} = build({stored: 'calm'});
    expect(service.preset()).toBe('calm');
    expect(attribute()).toBe('calm');
  });

  it('reads the absent key as no choice, so the page default stands', () => {
    document.documentElement.setAttribute('data-preset', 'calm');
    const {service} = build({});
    expect(service.preset()).toBe('calm');
    expect(attribute()).toBe('calm');
  });

  it('restores a stored preset the app offers', () => {
    const {service} = build({stored: 'soft', offered: [BRAND, SOFT]});
    expect(service.preset()).toBe('soft');
    expect(attribute()).toBe('soft');
  });

  it('falls back to Warm, and clears the attribute the pre-paint script set, for a stored preset the app does not offer', () => {
    document.documentElement.setAttribute('data-preset', 'gone');
    const {service} = build({stored: 'gone', offered: [BRAND]});
    expect(service.preset()).toBe('warm');
    expect(attribute()).toBeNull();
  });

  it('keeps an offered data-preset already on the page when nothing is stored, as an app default', () => {
    document.documentElement.setAttribute('data-preset', 'brand');
    const {service, storage} = build({offered: [BRAND]});
    expect(service.preset()).toBe('brand');
    expect(attribute()).toBe('brand');
    expect(storage.getItem('cmn-preset')).toBeNull();
  });

  it('lets a stored choice win over the data-preset already on the page', () => {
    document.documentElement.setAttribute('data-preset', 'brand');
    const {service} = build({stored: 'soft', offered: [BRAND, SOFT]});
    expect(service.preset()).toBe('soft');
    expect(attribute()).toBe('soft');
  });

  it('rejects a preset the app does not offer and changes nothing', () => {
    const {service, storage} = build({});
    expect(() => service.setPreset('soft')).toThrow(TypeError);
    expect(service.preset()).toBe('warm');
    expect(attribute()).toBeNull();
    expect(storage.getItem('cmn-preset')).toBeNull();
  });

  it('still applies the choice for the session when storage is blocked', () => {
    const {service} = build({storage: new BlockedStorage()});
    expect(service.preset()).toBe('warm');
    service.setPreset('calm');
    expect(attribute()).toBe('calm');
    service.setPreset('warm');
    expect(attribute()).toBeNull();
  });

  it('is independent of the theme attribute', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const {service} = build({});
    service.setPreset('calm');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('reads DESIGN_PRESETS as the offered list', () => {
    build({offered: [BRAND]});
    expect(TestBed.inject(DESIGN_PRESETS).map(p => p.id)).toEqual(['warm', 'calm', 'brand']);
    expect(TestBed.inject(DESIGN_PRESETS)).toContainEqual(CALM);
  });
});
