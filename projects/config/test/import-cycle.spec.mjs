import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';

import {ESLint} from 'eslint';

import {createEslintConfig} from '../eslint/index.mjs';

// Intent: the preset still reports an import cycle after its import rule moved from
// eslint-plugin-import to eslint-plugin-import-x. The cycle is planted in a real project on disk, so
// the rule resolves the imports the way a consumer's lint does.
const CYCLE_RULE = 'import-x/no-cycle';

function plantProject(files) {
  const dir = mkdtempSync(join(tmpdir(), 'lifekit-import-cycle-'));
  mkdirSync(join(dir, 'src'), {recursive: true});
  writeFileSync(
    join(dir, 'tsconfig.json'),
    JSON.stringify({compilerOptions: {strict: true, target: 'es2022'}, include: ['src']})
  );
  for (const [name, code] of Object.entries(files)) {
    writeFileSync(join(dir, 'src', name), code);
  }
  return dir;
}

async function lintWithPreset(dir, file) {
  const eslint = new ESLint({
    cwd: dir,
    overrideConfigFile: true,
    overrideConfig: createEslintConfig({selectorPrefix: 'cmn', tsconfigRootDir: dir}),
  });
  const [result] = await eslint.lintFiles([join(dir, 'src', file)]);
  return result.messages.filter(message => message.ruleId === CYCLE_RULE);
}

test('the preset reports a planted two-file import cycle', async () => {
  const dir = plantProject({
    'a.ts': "import {b} from './b';\n\nexport const a = (): number => b() + 1;\n",
    'b.ts': "import {a} from './a';\n\nexport const b = (): number => a() + 1;\n",
  });
  try {
    const cycles = await lintWithPreset(dir, 'a.ts');
    assert.equal(cycles.length, 1);
    assert.equal(cycles[0].severity, 2);
    assert.match(cycles[0].message, /cycle/i);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('the preset does not report an acyclic import chain', async () => {
  const dir = plantProject({
    'a.ts': "import {b} from './b';\n\nexport const a = (): number => b() + 1;\n",
    'b.ts': 'export const b = (): number => 1;\n',
  });
  try {
    assert.deepEqual(await lintWithPreset(dir, 'a.ts'), []);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
