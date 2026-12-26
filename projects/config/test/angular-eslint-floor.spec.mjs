import assert from 'node:assert/strict';
import {execSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire, register} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';

import semver from 'semver';

// The preset's peer range names the oldest angular-eslint an app may have. This test installs that
// version next to the repo's own (under node_modules/.cache, so `eslint`, `typescript-eslint` and
// the other peers still resolve from the repo), points the preset's `angular-eslint` import at it,
// and lints with the result: an option the oldest version rejects stops ESLint, and this test.
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const {peerDependencies} = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
);
const FLOOR = semver.minVersion(peerDependencies['angular-eslint']).version;
const FLOOR_DIR = join(ROOT, 'node_modules', '.cache', 'angular-eslint-floor', FLOOR);
const FLOOR_PACKAGE = join(FLOOR_DIR, 'node_modules', 'angular-eslint', 'package.json');
const INSTALL_TIMEOUT_MS = 300_000;

function installFloor() {
  if (existsSync(FLOOR_PACKAGE)) {
    return;
  }
  mkdirSync(FLOOR_DIR, {recursive: true});
  writeFileSync(join(FLOOR_DIR, 'package.json'), '{"private": true}\n');
  // Through a shell: on Windows npm is a .cmd shim, which only cmd.exe can start. The words are
  // fixed and need no quoting. `--legacy-peer-deps`: the peers (eslint, typescript-eslint, the
  // Angular CLI) are the repo's.
  execSync(
    [
      'npm install',
      `angular-eslint@${FLOOR}`,
      '--no-save',
      '--no-package-lock',
      '--legacy-peer-deps',
      '--ignore-scripts',
      '--no-audit',
      '--no-fund',
    ].join(' '),
    {cwd: FLOOR_DIR, stdio: 'inherit', timeout: INSTALL_TIMEOUT_MS}
  );
}

test(`the ESLint preset loads and lints on the oldest supported angular-eslint`, async () => {
  installFloor();
  const parent = pathToFileURL(FLOOR_PACKAGE).href;
  const hooks = `
    export async function resolve(specifier, context, next) {
      if (specifier === 'angular-eslint' || specifier.startsWith('@angular-eslint/')) {
        return next(specifier, {...context, parentURL: ${JSON.stringify(parent)}});
      }
      return next(specifier, context);
    }`;
  register(`data:text/javascript,${encodeURIComponent(hooks)}`);

  const floor = createRequire(FLOOR_PACKAGE);
  assert.equal(floor('./package.json').version, FLOOR);
  const {createEslintConfig} = await import('../eslint/index.mjs');

  const dir = mkdtempSync(join(tmpdir(), 'lifekit-eslint-floor-'));
  try {
    const app = join(dir, 'src', 'app');
    mkdirSync(app, {recursive: true});
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({compilerOptions: {strict: true, target: 'es2022'}, include: ['src']})
    );
    writeFileSync(join(app, 'a.component.html'), '<p style="color: red">A</p>\n');
    writeFileSync(
      join(app, 'c.component.html'),
      '<p [style.width.px]="width" [ngStyle]="styles">C</p>\n'
    );
    writeFileSync(
      join(app, 'b.component.ts'),
      [
        "import {ChangeDetectionStrategy, Component} from '@angular/core';",
        '',
        '@Component({',
        "  selector: 'app-b',",
        "  template: '<p>B</p>',",
        '  changeDetection: ChangeDetectionStrategy.OnPush,',
        '})',
        'export class BComponent {}',
        '',
      ].join('\n')
    );

    const config = createEslintConfig({selectorPrefix: 'app', tsconfigRootDir: dir});
    const template = config.find(c => c.plugins?.['@angular-eslint/template'])?.plugins[
      '@angular-eslint/template'
    ];
    assert.equal(template, floor('angular-eslint').templatePlugin, 'preset uses the floor copy');

    const {ESLint} = await import('eslint');
    const eslint = new ESLint({cwd: dir, overrideConfigFile: true, overrideConfig: config});
    // An option the floor version rejects throws here ("Configuration for rule ... is invalid").
    const results = await eslint.lintFiles([
      'src/app/a.component.html',
      'src/app/b.component.ts',
      'src/app/c.component.html',
    ]);
    const messages = results.flatMap(result => result.messages);
    assert.deepEqual(
      messages.filter(message => message.fatal),
      [],
      'no file failed to parse'
    );
    assert.ok(
      messages.some(message => message.ruleId === '@angular-eslint/template/no-inline-styles'),
      'no-inline-styles still reports a style attribute'
    );
    const bindings = results.find(result => result.filePath.endsWith('c.component.html'));
    assert.deepEqual(
      bindings.messages.filter(
        message => message.ruleId === '@angular-eslint/template/no-inline-styles'
      ),
      [],
      'no-inline-styles allows [style.x] and [ngStyle] bindings'
    );
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
