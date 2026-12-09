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

const CARBON: DesignPresetOption = {id: 'carbon', label: 'Carbon'};
const LINEAR: DesignPresetOption = {id: 'linear', label: 'Linear'};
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

  it('is Lifekit with no attribute and nothing stored by default', () => {
    const {service, storage} = build({});
    expect(service.preset()).toBe(DEFAULT_PRESET);
    expect(DEFAULT_PRESET).toBe('lifekit');
    expect(attribute()).toBeNull();
    expect(storage.getItem('cmn-preset')).toBeNull();
  });

  it('offers Lifekit and Carbon with no configuration', () => {
    const {service} = build({});
    expect(service.available).toEqual([
      {id: 'lifekit', label: 'Lifekit'},
      {id: 'carbon', label: 'Carbon'},
    ]);
  });

  it('keeps Lifekit and Carbon first and ignores a repeat of either among the provided presets', () => {
    const {service} = build({
      offered: [LINEAR, {id: 'lifekit', label: 'Other'}, {id: 'carbon', label: 'Other'}, SOFT],
    });
    expect(service.available.map(p => p.id)).toEqual(['lifekit', 'carbon', 'linear', 'soft']);
    expect(service.available[0].label).toBe('Lifekit');
    expect(service.available[1].label).toBe('Carbon');
  });

  it('sets data-preset, publishes the signal and persists a chosen preset', () => {
    const {service, storage} = build({});
    service.setPreset('carbon');
    expect(attribute()).toBe('carbon');
    expect(service.preset()).toBe('carbon');
    expect(service.getPreset()).toBe('carbon');
    expect(storage.getItem('cmn-preset')).toBe('carbon');
  });

  it('goes back to Lifekit by removing the attribute and storing lifekit as the choice', () => {
    const {service, storage} = build({});
    service.setPreset('carbon');
    service.setPreset('lifekit');
    expect(attribute()).toBeNull();
    expect(service.preset()).toBe('lifekit');
    expect(storage.getItem('cmn-preset')).toBe('lifekit');
  });

  it('stores an explicit Lifekit pick even when nothing was stored before', () => {
    const {service, storage} = build({});
    expect(storage.getItem('cmn-preset')).toBeNull();
    service.setPreset('lifekit');
    expect(storage.getItem('cmn-preset')).toBe('lifekit');
  });

  it('keeps a Lifekit pick across a reload on an app whose index.html ships another preset', () => {
    document.documentElement.setAttribute('data-preset', 'carbon');
    const first = build({});
    expect(first.service.preset()).toBe('carbon');
    first.service.setPreset('lifekit');
    expect(attribute()).toBeNull();

    // reload: the page ships its default again, the stored choice is all that survives
    document.documentElement.setAttribute('data-preset', 'carbon');
    const second = build({storage: first.storage});
    expect(second.service.preset()).toBe('lifekit');
    expect(attribute()).toBeNull();
  });

  it('reads a stored lifekit as a choice that beats the page default', () => {
    document.documentElement.setAttribute('data-preset', 'carbon');
    const {service} = build({stored: 'lifekit'});
    expect(service.preset()).toBe('lifekit');
    expect(attribute()).toBeNull();
  });

  it('keeps a Carbon pick made before Lifekit became the default', () => {
    const {service} = build({stored: 'carbon'});
    expect(service.preset()).toBe('carbon');
    expect(attribute()).toBe('carbon');
  });

  it('reads the absent key as no choice, so the page default stands', () => {
    document.documentElement.setAttribute('data-preset', 'carbon');
    const {service} = build({});
    expect(service.preset()).toBe('carbon');
    expect(attribute()).toBe('carbon');
  });

  it('restores a stored preset the app offers', () => {
    const {service} = build({stored: 'soft', offered: [LINEAR, SOFT]});
    expect(service.preset()).toBe('soft');
    expect(attribute()).toBe('soft');
  });

  it('falls back to Lifekit, and clears the attribute the pre-paint script set, for a stored preset the app does not offer', () => {
    document.documentElement.setAttribute('data-preset', 'gone');
    const {service} = build({stored: 'gone', offered: [LINEAR]});
    expect(service.preset()).toBe('lifekit');
    expect(attribute()).toBeNull();
  });

  it('keeps an offered data-preset already on the page when nothing is stored, as an app default', () => {
    document.documentElement.setAttribute('data-preset', 'linear');
    const {service, storage} = build({offered: [LINEAR]});
    expect(service.preset()).toBe('linear');
    expect(attribute()).toBe('linear');
    expect(storage.getItem('cmn-preset')).toBeNull();
  });

  it('lets a stored choice win over the data-preset already on the page', () => {
    document.documentElement.setAttribute('data-preset', 'linear');
    const {service} = build({stored: 'soft', offered: [LINEAR, SOFT]});
    expect(service.preset()).toBe('soft');
    expect(attribute()).toBe('soft');
  });

  it('rejects a preset the app does not offer and changes nothing', () => {
    const {service, storage} = build({});
    expect(() => service.setPreset('soft')).toThrow(TypeError);
    expect(service.preset()).toBe('lifekit');
    expect(attribute()).toBeNull();
    expect(storage.getItem('cmn-preset')).toBeNull();
  });

  it('still applies the choice for the session when storage is blocked', () => {
    const {service} = build({storage: new BlockedStorage()});
    expect(service.preset()).toBe('lifekit');
    service.setPreset('carbon');
    expect(attribute()).toBe('carbon');
    service.setPreset('lifekit');
    expect(attribute()).toBeNull();
  });

  it('is independent of the theme attribute', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const {service} = build({});
    service.setPreset('carbon');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    document.documentElement.removeAttribute('data-theme');
  });

  it('reads DESIGN_PRESETS as the offered list', () => {
    build({offered: [LINEAR]});
    expect(TestBed.inject(DESIGN_PRESETS).map(p => p.id)).toEqual(['lifekit', 'carbon', 'linear']);
    expect(TestBed.inject(DESIGN_PRESETS)).toContainEqual(CARBON);
  });
});
