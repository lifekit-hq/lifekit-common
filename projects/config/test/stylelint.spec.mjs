import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

import stylelint from 'stylelint';

import config from '../stylelint/index.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
// Prettier resolves its config from the file's location, so lint inside the repo.
const CODE_FILENAME = join(HERE, 'fixtures', 'planted.scss');

async function lint(code) {
  const {results} = await stylelint.lint({code, codeFilename: CODE_FILENAME, config});
  return results[0].warnings.map(({rule, text}) => ({rule, text}));
}

test('an app styles.scss that uses Tailwind passes', async () => {
  const code = readFileSync(join(HERE, 'fixtures', 'app-styles.scss'), 'utf8');
  assert.deepEqual(await lint(code), []);
});

test('@tailwind and @apply are accepted, not unknown at-rules', async () => {
  const code = '@tailwind base;\n@tailwind components;\n\n.a {\n  @apply p-4;\n}\n';
  assert.deepEqual(await lint(code), []);
});

test('!important fails (Z1)', async () => {
  const found = await lint('.a {\n  color: red !important;\n}\n');
  assert.deepEqual(
    found.map(w => w.rule),
    ['declaration-no-important']
  );
});

test('::ng-deep fails, alone and after :host (Z2)', async () => {
  for (const selector of [':host ::ng-deep .a', '.a::ng-deep .b']) {
    const found = await lint(`${selector} {\n  margin: 0;\n}\n`);
    assert.deepEqual(
      found.map(w => w.rule),
      ['selector-pseudo-element-disallowed-list'],
      selector
    );
  }
});

test('100vh fails, bare or inside calc(); 100dvh and 100svh pass (Z3)', async () => {
  for (const value of ['100vh', 'calc(100vh - 3rem)']) {
    const found = await lint(`.a {\n  min-height: ${value};\n}\n`);
    assert.deepEqual(
      found.map(w => w.rule),
      ['declaration-property-value-disallowed-list'],
      value
    );
  }
  for (const value of ['100dvh', '100svh', '50vh', '1100vh']) {
    assert.deepEqual(await lint(`.a {\n  min-height: ${value};\n}\n`), [], value);
  }
});

test('class names are kebab-case or BEM', async () => {
  assert.deepEqual(await lint('.cmn-link__icon--row {\n  margin: 0;\n}\n'), []);
  const found = await lint('.cmnLink {\n  margin: 0;\n}\n');
  assert.deepEqual(
    found.map(w => w.rule),
    ['selector-class-pattern']
  );
});

test('a disable comment with a reason lets one !important through', async () => {
  const code =
    '/* stylelint-disable declaration-no-important -- Reduce Motion must win */\n.a {\n  animation: none !important;\n}\n/* stylelint-enable declaration-no-important */\n';
  assert.deepEqual(await lint(code), []);
});
