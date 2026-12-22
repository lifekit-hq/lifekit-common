/**
 * Intent: the library keeps its components and stops growing; new controls come from Angular
 * Material, and a piece only one app uses lives in that app.
 */
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {after, describe, it} from 'node:test';
import {fileURLToPath} from 'node:url';

import {ROSTER_FILE, rosterErrors} from '../check-component-roster.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
const trees = [];

/** A library tree holding `cmn-button` plus the given source files. */
function library(files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'roster-'));
  trees.push(root);
  const all = {
    'projects/ui/src/lib/components/button/button.component.ts':
      "@Component({\n  selector: 'cmn-button',\n})\nexport class ButtonComponent {}\n",
    ...files,
  };
  for (const [path, text] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), {recursive: true});
    writeFileSync(join(root, path), text);
  }
  return root;
}

const STEPPER = 'projects/ui/src/lib/components/stepper/stepper.component.ts';
const stepper = imports =>
  `${imports}@Component({\n  selector: 'cmn-stepper',\n})\nexport class StepperComponent {}\n`;
const roster = added => ({existing: ['cmn-button'], added});
const ENTRY = {basis: 'material', why: 'Wraps MatStepper', apps: ['finance-sentry', 'basket']};

after(() => {
  for (const root of trees) rmSync(root, {recursive: true, force: true});
});

describe('component roster', () => {
  it('matches the library as it is', () => {
    const file = JSON.parse(readFileSync(join(REPO, ROSTER_FILE), 'utf8'));
    assert.deepEqual(rosterErrors(file, REPO), []);
  });

  it('fails a new component, a new directive and a new element', () => {
    const root = library({
      [STEPPER]: stepper(''),
      'projects/ui/src/lib/directives/ripple.directive.ts':
        "@Directive({selector: '[cmnRipple]'})\nexport class RippleDirective {}\n",
      'projects/elements/src/lk-rating.ts': "customElements.define(\n  'lk-rating', LkRating);\n",
    });
    const errors = rosterErrors(roster({}), root);
    assert.equal(errors.length, 3);
    for (const name of ['cmn-stepper', '[cmnRipple]', 'lk-rating']) {
      assert.ok(
        errors.some(error => error.startsWith(`'${name}'`)),
        name
      );
    }
  });

  it('fails a component or element that hides its name from the roster', () => {
    for (const [path, text] of [
      ['projects/ui/src/lib/x.component.ts', '@Component({})\nclass X {}\n'],
      ['projects/ui/src/lib/y.directive.ts', '@Directive({selector: Y_SELECTOR})\nclass Y {}\n'],
      ['projects/elements/src/lk-z.ts', 'customElements.define(TAG, LkZ);\n'],
    ]) {
      assert.match(
        rosterErrors(roster({}), library({[path]: text}))[0],
        /no literal selector/,
        path
      );
    }
  });

  it('accepts a shared rebuild over Angular Material', () => {
    const root = library({
      [STEPPER]: stepper("import {MatStepper} from '@angular/material/stepper';\n"),
    });
    assert.deepEqual(rosterErrors(roster({'cmn-stepper': ENTRY}), root), []);
  });

  it('fails an added entry that names Material and imports nothing from it', () => {
    const root = library({[STEPPER]: stepper('')});
    const errors = rosterErrors(roster({'cmn-stepper': ENTRY}), root);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /imports nothing from @angular\/material/);
  });

  it('fails an added entry only one app uses, or with no reason', () => {
    const root = library({[STEPPER]: stepper('')});
    const errors = rosterErrors(
      roster({'cmn-stepper': {basis: 'pattern', why: ' ', apps: ['basket', 'basket']}}),
      root
    );
    assert.equal(errors.length, 2);
    assert.match(errors.join('\n'), /why/);
    assert.match(errors.join('\n'), /only one app/);
  });

  it('fails an entry whose component is gone, so the list only shrinks', () => {
    const errors = rosterErrors({existing: ['cmn-button', 'cmn-gone'], added: {}}, library());
    assert.deepEqual(errors, ["'cmn-gone' is gone from the source: remove its entry"]);
  });
});
