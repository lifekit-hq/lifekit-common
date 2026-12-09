import {defineScreenBaselines} from '@lifekit-hq/tokens/screen';
import {expect, test} from '@playwright/test';

import {controlsRoute, listsRoute, shellRoute, templateRoutes} from './support/golden-routes';

// The Carbon preset (`data-preset="carbon"`, the values theme.css declares): the same golden stories
// the default specs hold (templates, controls, lists and shell: no `preset` global, so Lifekit),
// opened with the Storybook toolbar's `preset` global set, at 390 and 1280, light and dark. These
// sit beside them as `carbon-<screen>`. The images come from the Update screen baselines workflow,
// never from a local run.
const PRESET = 'carbon';

defineScreenBaselines(
  {test, expect},
  {
    routes: [
      ...templateRoutes(PRESET),
      controlsRoute(PRESET),
      listsRoute(PRESET),
      shellRoute(PRESET),
    ],
  }
);
