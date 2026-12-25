/**
 * The next channel (README "Next builds"): versions every package as the patch after the current
 * stable plus a run counter, and refuses any publish that could move `latest`.
 *
 *   node scripts/next-build.mjs set <run-number>   rewrite versions and @lifekit-hq pins; prints the version
 *   node scripts/next-build.mjs guard <workflow>   fail if a publish line lacks `--tag next`
 */
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const PACKAGE_DIRS = ['tokens', 'charts-core', 'elements', 'ui', 'core', 'config'];
const DEP_FIELDS = ['dependencies', 'peerDependencies', 'devDependencies', 'optionalDependencies'];
const SCOPE = '@lifekit-hq/';

/** `7.1.0` and run `42` give `7.1.1-next.42`: above the stable, below the stable's next minor. */
export function nextVersion(stable, run) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(stable);
  if (!match) throw new Error(`stable version "${stable}" is not plain MAJOR.MINOR.PATCH`);
  if (!Number.isInteger(run) || run < 1) throw new Error(`run counter "${run}" is not a positive integer`);
  return `${match[1]}.${match[2]}.${Number(match[3]) + 1}-next.${run}`;
}

function rewrite(file, version) {
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  manifest.version = version;
  for (const field of DEP_FIELDS) {
    for (const name of Object.keys(manifest[field] ?? {})) {
      if (name.startsWith(SCOPE)) manifest[field][name] = version;
    }
  }
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

/** Sets the six packages and the root manifest (read by the build) to the next build of the stable. */
export function applyNext(root, run) {
  const rootFile = join(root, 'package.json');
  const version = nextVersion(JSON.parse(readFileSync(rootFile, 'utf8')).version, run);
  rewrite(rootFile, version);
  for (const dir of PACKAGE_DIRS) rewrite(join(root, 'projects', dir, 'package.json'), version);
  return version;
}

/** Lines of a workflow that run `npm publish` without `--tag next`. */
export function guardErrors(workflowText) {
  return workflowText
    .split('\n')
    .map((text, index) => ({text, line: index + 1}))
    .filter(({text}) => /\bnpm publish\b/.test(text) && !text.trim().startsWith('#'))
    .filter(({text}) => !/--tag next(\s|$)/.test(text))
    .map(({text, line}) => `line ${line}: ${text.trim()}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, arg] = process.argv.slice(2);
  if (command === 'set') {
    console.log(applyNext(process.cwd(), Number(arg)));
  } else if (command === 'guard') {
    const errors = guardErrors(readFileSync(arg, 'utf8'));
    if (errors.length > 0) {
      console.error(`npm publish without --tag next would move latest:\n${errors.join('\n')}`);
      process.exit(1);
    }
  } else {
    console.error('usage: next-build.mjs set <run-number> | guard <workflow>');
    process.exit(2);
  }
}
