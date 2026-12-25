/**
 * Intent: the next channel publishes 7.1.1-next.42-style prerelease versions of the six packages
 * with their internal pins, and never runs a publish that could move `latest`
 * (LIC-31 part common-next-channel).
 */
import assert from 'node:assert/strict';
import {cpSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {after, describe, it} from 'node:test';
import {fileURLToPath} from 'node:url';

import {parse} from 'yaml';

import {PACKAGE_DIRS, applyNext, guardErrors, nextVersion} from '../next-build.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
const trees = [];
after(() => trees.forEach((tree) => rmSync(tree, {recursive: true, force: true})));

describe('nextVersion', () => {
  it('is the patch after the stable, with the run counter', () => {
    assert.equal(nextVersion('7.1.0', 42), '7.1.1-next.42');
    assert.equal(nextVersion('7.0.9', 3), '7.0.10-next.3');
  });
  it('rejects a stable that is already a prerelease and a bad counter', () => {
    assert.throws(() => nextVersion('7.1.1-next.2', 5));
    assert.throws(() => nextVersion('7.1.0', 0));
  });
});

describe('applyNext', () => {
  it('rewrites the six packages and every @lifekit-hq pin to one version', () => {
    const root = mkdtempSync(join(tmpdir(), 'next-'));
    trees.push(root);
    for (const file of ['package.json', ...PACKAGE_DIRS.map((d) => `projects/${d}/package.json`)]) {
      cpSync(join(REPO, file), join(root, file), {recursive: true});
    }
    const stable = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
    const version = applyNext(root, 42);
    assert.equal(version, nextVersion(stable, 42));
    for (const dir of PACKAGE_DIRS) {
      const manifest = JSON.parse(readFileSync(join(root, 'projects', dir, 'package.json'), 'utf8'));
      assert.equal(manifest.version, version, dir);
      for (const [name, range] of Object.entries(manifest.dependencies ?? {})) {
        if (name.startsWith('@lifekit-hq/')) assert.equal(range, version, `${dir} -> ${name}`);
      }
    }
  });
});

describe('guardErrors', () => {
  it('accepts publishes that carry --tag next', () => {
    assert.deepEqual(guardErrors('run: npm publish ./projects/config --tag next\n'), []);
  });
  it('flags a publish without the tag and one that only mentions next elsewhere', () => {
    const text = 'a\nnpm publish ./dist/ui\nnpm publish ./x --access public\n# npm publish ./c\n';
    assert.equal(guardErrors(text).length, 2);
  });
  it('holds for CI, which runs the next publish', () => {
    const text = readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8');
    assert.deepEqual(guardErrors(text), []);
    assert.ok(/npm publish/.test(text));
  });
});

// Intent: a push to main publishes a next build only after CI passes (README "Next builds"). The
// publish is a CI job, so a CI job missing from its `needs` would no longer hold the publish back, and
// a pull-request-only job in it would skip every publish.
describe('the next-publish job in CI', () => {
  it('needs every other job that runs on a push, and no job that runs only on a pull request', () => {
    const {jobs} = parse(readFileSync(join(REPO, '.github/workflows/ci.yml'), 'utf8'));
    assert.ok(jobs['next-publish'], 'CI has no next-publish job');
    const pullRequestOnly = /^github\.event_name == 'pull_request'( &&|$)/;
    const afterPublish = (job) => [job.needs ?? []].flat().includes('next-publish');
    const runsBefore = ([id, job]) => id !== 'next-publish' && !afterPublish(job);
    const onPush = Object.entries(jobs)
      .filter((entry) => runsBefore(entry) && !pullRequestOnly.test(entry[1].if ?? ''))
      .map(([id]) => id);
    assert.deepEqual([...jobs['next-publish'].needs].sort(), onPush.sort());
  });
});
