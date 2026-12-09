import {type Decorator, type Preview} from '@storybook/angular';

// theme.css is injected via angular.json styles array — do not import here,
// as Webpack does not have a PostCSS/Tailwind loader for raw CSS imports.

/**
 * The design presets the toolbar previews: every preset the library ships, all of them in
 * `theme.css`, so a story is drawn as an app that configures nothing draws it.
 */
const PRESETS = [
  {value: 'lifekit', title: 'Lifekit'},
  {value: 'carbon', title: 'Carbon'},
  {value: 'linear', title: 'Linear'},
];
const DEFAULT_PRESET = 'lifekit';

function activePreset(context: {globals: Record<string, unknown>}): string {
  return (context.globals['preset'] as string) ?? DEFAULT_PRESET;
}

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
  decorators: [withThemeAndPreset],
};

export default preview;
