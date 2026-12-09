import {applicationConfig, type Decorator, type Preview} from '@storybook/angular';

import {provideDesignPresets} from '../src/lib/services/preset/preset.service';

// theme.css is injected via angular.json styles array — do not import here,
// as Webpack does not have a PostCSS/Tailwind loader for raw CSS imports.

/**
 * The design presets the toolbar previews. Lifekit is the default and Carbon the other every app
 * offers, and both come with `theme.css`; every other entry needs its
 * `@lifekit-hq/tokens/presets/<id>.css` imported in `storybook.css`. Adding a preset is one entry
 * here and that import.
 */
const PRESETS = [
  {value: 'lifekit', title: 'Lifekit'},
  {value: 'carbon', title: 'Carbon'},
  {value: 'linear', title: 'Linear'},
];
const DEFAULT_PRESET = 'lifekit';
const BUILT_IN = ['lifekit', 'carbon'];

function activePreset(context: {globals: Record<string, unknown>}): string {
  return (context.globals['preset'] as string) ?? DEFAULT_PRESET;
}

/**
 * `PresetService` keeps a `data-preset` it is offered, so a story drawn in a preset an app has to
 * import (Linear) is offered it, next to the two every app has. A Lifekit or Carbon story is drawn
 * as an app that configures nothing draws it, so the Design control lists just those two.
 */
const withOfferedPresets: Decorator = (storyFn, context) => {
  const offered = BUILT_IN.includes(activePreset(context))
    ? []
    : PRESETS.map(({value, title}) => ({id: value, label: title}));
  return applicationConfig({providers: [provideDesignPresets(...offered)]})(storyFn, context);
};

const withThemeAndPreset: Decorator = (storyFn, context) => {
  const theme = (context.globals['theme'] as string) ?? 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const preset = activePreset(context);
  if (preset === DEFAULT_PRESET) {
    document.documentElement.removeAttribute('data-preset');
  } else {
    document.documentElement.setAttribute('data-preset', preset);
  }
  return storyFn();
};

const preview: Preview = {
  globalTypes: {
    theme: {
      description: 'Color theme',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: [
          {value: 'light', title: 'Light'},
          {value: 'dark', title: 'Dark'},
        ],
        dynamicTitle: true,
      },
    },
    preset: {
      description: 'Design preset',
      defaultValue: DEFAULT_PRESET,
      toolbar: {
        title: 'Design',
        icon: 'paintbrush',
        items: PRESETS,
        dynamicTitle: true,
      },
    },
  },
  decorators: [withOfferedPresets, withThemeAndPreset],
};

export default preview;
