/**
 * App conformance: the half of the drift check that is about an application behaving like the other
 * lifekit apps, not about a style literal. It runs in an app's CI through `lifekit-chrome-check
 * drift`, when the directory holds a `package.json` that depends on `@lifekit-hq/*`:
 *
 *   design-presets   the app overrides the default design: a `data-preset` on `<html>` other than
 *                    `lifekit`, or its own `DESIGN_PRESETS` provider in place of `provideDesignPresets`
 *   version-lag      a `@lifekit-hq/*` package resolves to more than one minor behind the latest
 *                    release (or a major behind, once the new major is `MAJOR_GRACE_DAYS` old; until
 *                    then the previous major is measured against its own newest release)
 *   theme-service    `ThemeService` is imported: appearance goes through `AppearanceService`
 *   account-service  a class named exactly `AccountService`, or `GATEWAY_ACCOUNT` provided by hand
 *                    instead of `provideGatewayAccount`
 *
 * Rules in `WARN_RULES` report the same way but never fail the run, until the next major moves them
 * into `APP_RULES`:
 *
 *   status-bar-style `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`:
 *                    iOS gives a Home Screen icon added under it a viewport a status bar's height
 *                    short of the screen's bottom edge, so the tab bar floats above an empty band
 *
 * A justified exception goes in `lifekit-waivers.json` (see `WAIVER_FILE`): each waiver names a
 * rule, a reason and an expiry date at most `MAX_WAIVER_DAYS` days out. Past its date it stops
 * waiving, and a waiver that matches nothing is itself a finding, so exceptions cannot linger.
 */
import {execSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {join, relative, sep} from 'node:path';

import {sourceFiles} from './index.mjs';
import {lineAt, maskComments} from './source.mjs';

export const APP_RULES = ['design-presets', 'version-lag', 'theme-service', 'account-service'];
/**
 * App rules that only warn. A rule that starts failing apps is a major release, so a new one ships
 * here first and moves into `APP_RULES` in the next major (docs/NEXT-MAJOR.md lists each move).
 * A warning cannot be waived: it fails nothing.
 */
export const WARN_RULES = ['status-bar-style'];
export const WAIVER_RULE = 'waiver';
export const WAIVER_FILE = 'lifekit-waivers.json';
export const MAX_WAIVER_DAYS = 90;
/** The package the latest release is read from; the six packages are released in lockstep. */
export const RELEASE_PACKAGE = '@lifekit-hq/tokens';
/** The newest release an app may trail by, in minors. */
export const MAX_MINORS_BEHIND = 1;
/** How long an app may stay on the previous major, counted from the new major's first release. */
export const MAJOR_GRACE_DAYS = 90;

const SCOPE = '@lifekit-hq/';
const DEFAULT_PRESET = 'warm';
const DAY_MS = 86_400_000;
const REGISTRY_TIMEOUT_MS = 30_000;
const VERSION = /(\d+)\.(\d+)\.(\d+)/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const THEME_SERVICE_IMPORT =
  /\bimport\s+(?:type\s+)?\{[^}]*\bThemeService\b[^}]*\}\s*from\s*['"]@lifekit-hq\/[^'"]+['"]/g;
const ACCOUNT_SERVICE_CLASS = /\bclass\s+(AccountService)\b/g;
const GATEWAY_ACCOUNT_PROVIDER = /\bprovide\s*:\s*GATEWAY_ACCOUNT\b/g;
const DESIGN_PRESETS_PROVIDER = /\bprovide\s*:\s*DESIGN_PRESETS\b/g;
const HTML_TAG = /<html\b[^>]*>/gi;
const DATA_PRESET = /\bdata-preset\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/i;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const META_TAG = /<meta\b[^>]*>/gi;
const STATUS_BAR_META = 'apple-mobile-web-app-status-bar-style';
const TRANSLUCENT_STATUS_BAR = 'black-translucent';

/** The value of attribute `name` in one tag's source, or `undefined`; `data-name` is not `name`. */
function attribute(tag, name) {
  const match = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>"']+))`, 'i').exec(
    tag
  );
  return match ? (match[1] ?? match[2] ?? match[3]) : undefined;
}

/** `{major, minor, patch}` of the first `x.y.z` in `text`, or `null`. */
export function parseVersion(text) {
  const match = VERSION.exec(text ?? '');
  return match ? {major: +match[1], minor: +match[2], patch: +match[3]} : null;
}

/** How many minors `current` trails `latest` by; a lower major counts as unboundedly behind. */
export function minorsBehind(current, latest) {
  if (current.major !== latest.major) return current.major < latest.major ? Infinity : 0;
  return Math.max(0, latest.minor - current.minor);
}

/**
 * The latest release: `latest` (the `--latest` option), then `env.LIFEKIT_LATEST`, then the registry
 * through npm, which an app's CI can already reach to install the packages.
 *
 * @throws Error when none gives a version.
 */
export function resolveLatest({
  latest,
  env = process.env,
  cwd = process.cwd(),
  exec = execSync,
} = {}) {
  const given = latest ?? env.LIFEKIT_LATEST;
  if (given) {
    if (!parseVersion(given)) throw new Error(`the latest release "${given}" is not x.y.z`);
    return parseVersion(given);
  }
  let out;
  try {
    // Through a shell: on Windows npm is a .cmd shim, which only cmd.exe can start.
    out = exec(`npm view ${RELEASE_PACKAGE} version`, {
      cwd,
      encoding: 'utf8',
      timeout: REGISTRY_TIMEOUT_MS,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    throw new Error(
      `cannot read the latest ${RELEASE_PACKAGE} release from the registry (${error.message.split('\n')[0]}); ` +
        'pass --latest <x.y.z> or set LIFEKIT_LATEST'
    );
  }
  const version = parseVersion(String(out));
  if (!version)
    throw new Error(`the registry answered "${String(out).trim()}" for the latest release`);
  return version;
}

/**
 * The grace window a new major gives the previous one: `{previous, until}`, where `previous` is the
 * newest release of the previous major and `until` is the millisecond timestamp
 * `MAJOR_GRACE_DAYS` after the new major's first release was published. `null` when there is no
 * previous major or the publish dates cannot be read: the strict rule then holds, so a registry
 * failure never loosens the check. An explicit `--latest` or `LIFEKIT_LATEST` (`latestGiven`) pins
 * the strict rule without reading the registry.
 */
export function resolveGrace(
  latest,
  {latestGiven = false, cwd = process.cwd(), exec = execFileSync} = {}
) {
  if (latestGiven || latest.major < 1) return null;
  let times;
  try {
    times = JSON.parse(
      String(
        exec('npm', ['view', RELEASE_PACKAGE, 'time', '--json'], {
          cwd,
          encoding: 'utf8',
          timeout: REGISTRY_TIMEOUT_MS,
          stdio: ['ignore', 'pipe', 'pipe'],
        })
      )
    );
  } catch {
    return null;
  }
  let previous = null;
  let published = Infinity;
  for (const [key, date] of Object.entries(times ?? {})) {
    if (!/^\d+\.\d+\.\d+$/.test(key)) continue;
    const version = parseVersion(key);
    const at = Date.parse(date);
    if (Number.isNaN(at)) continue;
    if (version.major === latest.major) published = Math.min(published, at);
    else if (version.major === latest.major - 1) {
      const newer =
        !previous ||
        version.minor > previous.minor ||
        (version.minor === previous.minor && version.patch > previous.patch);
      if (newer) previous = version;
    }
  }
  if (!previous || published === Infinity) return null;
  return {previous, until: published + MAJOR_GRACE_DAYS * DAY_MS};
}

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}

/** The `@lifekit-hq/*` dependencies a `package.json` declares: `{name: range}`. */
export function lifekitDependencies(pkg) {
  const found = {};
  for (const field of ['dependencies', 'devDependencies', 'peerDependencies']) {
    for (const [name, range] of Object.entries(pkg?.[field] ?? {})) {
      if (name.startsWith(SCOPE)) found[name] ??= range;
    }
  }
  return found;
}

/** The directory is an app when its `package.json` depends on a `@lifekit-hq/*` package. */
export function isApp(root) {
  try {
    return Object.keys(lifekitDependencies(readJson(join(root, 'package.json')))).length > 0;
  } catch {
    return false;
  }
}

/** What an app resolves a package to: its lockfile, else `node_modules`, else its declared range. */
function resolvedVersion(root, name, range) {
  const lock = readJson(join(root, 'package-lock.json'));
  const locked =
    lock?.packages?.[`node_modules/${name}`]?.version ?? lock?.dependencies?.[name]?.version;
  const installed = () =>
    readJson(join(root, 'node_modules', ...name.split('/'), 'package.json'))?.version;
  return parseVersion(locked) ?? parseVersion(installed()) ?? parseVersion(range);
}

function versionFindings(root, latest, grace, now) {
  const text = readFileSync(join(root, 'package.json'), 'utf8');
  const lines = text.split('\n');
  const findings = [];
  for (const [name, range] of Object.entries(lifekitDependencies(JSON.parse(text)))) {
    const current = resolvedVersion(root, name, range);
    if (!current) continue;
    const inGrace = grace && now < grace.until && current.major === grace.previous.major;
    const target = inGrace ? grace.previous : latest;
    if (minorsBehind(current, target) <= MAX_MINORS_BEHIND) continue;
    const index = lines.findIndex(line => line.includes(`"${name}"`));
    findings.push({
      file: 'package.json',
      line: index === -1 ? 1 : index + 1,
      rule: 'version-lag',
      message:
        `${name} resolves to ${current.major}.${current.minor}.${current.patch}, more than ${MAX_MINORS_BEHIND} minor behind ` +
        `the latest release ${target.major}.${target.minor}.${target.patch}; upgrade it`,
    });
  }
  return findings;
}

function matches(masked, pattern) {
  return [...masked.matchAll(pattern)];
}

function scanTypeScript(file, text) {
  const masked = maskComments(text);
  const found = [];
  const add = (rule, offset, message) =>
    found.push({file, line: lineAt(masked, offset), rule, message});
  for (const match of matches(masked, THEME_SERVICE_IMPORT)) {
    add(
      'theme-service',
      match.index + match[0].indexOf('ThemeService'),
      'imports ThemeService; read and change appearance through AppearanceService (provideAccountAppearance), which keeps the account and the page in step'
    );
  }
  for (const match of matches(masked, ACCOUNT_SERVICE_CLASS)) {
    add(
      'account-service',
      match.index,
      `defines its own ${match[1]}; provideGatewayAccount gives every app the same account (inject GATEWAY_ACCOUNT)`
    );
  }
  for (const match of matches(masked, GATEWAY_ACCOUNT_PROVIDER)) {
    add(
      'account-service',
      match.index,
      'provides GATEWAY_ACCOUNT by hand; use provideGatewayAccount so the account is built the same way in every app'
    );
  }
  for (const match of matches(masked, DESIGN_PRESETS_PROVIDER)) {
    add(
      'design-presets',
      match.index,
      'provides DESIGN_PRESETS itself, which can drop Warm and Calm; add presets with provideDesignPresets'
    );
  }
  return found;
}

function scanHtml(file, text) {
  const found = [];
  for (const tag of matches(text, HTML_TAG)) {
    const attr = DATA_PRESET.exec(tag[0]);
    const preset = attr?.[1] ?? attr?.[2] ?? attr?.[3];
    if (preset === undefined || preset === DEFAULT_PRESET) continue;
    found.push({
      file,
      line: lineAt(text, tag.index + attr.index),
      rule: 'design-presets',
      message: `sets data-preset="${preset}" on <html>, overriding the ${DEFAULT_PRESET} default; remove it, a user picks Calm in Settings`,
    });
  }
  const uncommented = text.replace(HTML_COMMENT, comment => comment.replace(/[^\n]/g, ' '));
  for (const tag of matches(uncommented, META_TAG)) {
    if ((attribute(tag[0], 'name') ?? '').trim().toLowerCase() !== STATUS_BAR_META) continue;
    if ((attribute(tag[0], 'content') ?? '').trim().toLowerCase() !== TRANSLUCENT_STATUS_BAR) {
      continue;
    }
    found.push({
      file,
      line: lineAt(uncommented, tag.index),
      rule: 'status-bar-style',
      message:
        `asks iOS for a ${TRANSLUCENT_STATUS_BAR} status bar: a Home Screen icon added under it opens a status ` +
        "bar's height short of the screen's bottom edge, so the tab bar floats above an empty band; delete the " +
        'meta (docs/BROWSER-CHROME.md, Status bar)',
    });
  }
  return found;
}

/** Waivers read from the app's waiver file, and the findings about the file itself. */
function readWaivers(root, now) {
  const path = join(root, WAIVER_FILE);
  if (!existsSync(path)) return {waivers: [], findings: []};
  const findings = [];
  const bad = message => findings.push({file: WAIVER_FILE, line: 1, rule: WAIVER_RULE, message});
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    bad(`is not valid JSON (${error.message})`);
    return {waivers: [], findings};
  }
  if (!Array.isArray(parsed?.waivers)) {
    bad('must be {"waivers": [{"rule", "reason", "expires", "path"?}]}');
    return {waivers: [], findings};
  }
  const waivers = [];
  parsed.waivers.forEach((entry, index) => {
    const at = `waiver ${index + 1}`;
    const problems = [];
    if (!APP_RULES.includes(entry?.rule))
      problems.push(`rule must be one of ${APP_RULES.join(', ')}`);
    if (typeof entry?.reason !== 'string' || !entry.reason.trim()) problems.push('needs a reason');
    if (entry?.path !== undefined && (typeof entry.path !== 'string' || !entry.path)) {
      problems.push('path must be a non-empty string');
    }
    const expires =
      typeof entry?.expires === 'string' && ISO_DATE.test(entry.expires)
        ? Date.parse(entry.expires)
        : NaN;
    if (Number.isNaN(expires)) problems.push('needs expires as YYYY-MM-DD');
    else if (expires - now > MAX_WAIVER_DAYS * DAY_MS) {
      problems.push(
        `expires ${entry.expires}, more than ${MAX_WAIVER_DAYS} days out; a waiver is short-lived`
      );
    }
    if (problems.length) {
      bad(`${at}: ${problems.join('; ')}`);
      return;
    }
    if (expires + DAY_MS <= now) {
      bad(
        `${at} (${entry.rule}) expired on ${entry.expires}; fix the drift or renew it with a reason`
      );
      return;
    }
    waivers.push({...entry, index});
  });
  return {waivers, findings};
}

const covers = (waiver, finding) =>
  waiver.rule === finding.rule &&
  (!waiver.path ||
    finding.file === waiver.path ||
    finding.file.startsWith(`${waiver.path.replace(/\/+$/, '')}/`));

/**
 * The app-conformance findings for one app. `paths` are the source files and directories to scan
 * (as for `checkDrift`); `root` holds `package.json` and the waiver file.
 *
 * Returns `{files, findings, waived, warnings}`: `waived` lists `{file, line, rule, message, waiver}`
 * for what a live waiver covers, which is not a finding, and `warnings` the `WARN_RULES` findings,
 * which fail nothing. `latest` is `{major, minor, patch}`; `now` is a millisecond timestamp.
 */
export function checkApp(paths, {root = process.cwd(), latest, grace = null, now = Date.now()} = {}) {
  const found = versionFindings(root, latest, grace, now);
  let files = 0;
  for (const path of paths) {
    for (const file of sourceFiles(path)) {
      const shown = relative(root, file).split(sep).join('/');
      const text = readFileSync(file, 'utf8');
      files++;
      if (/\.html$/i.test(file)) found.push(...scanHtml(shown, text));
      else if (/\.tsx?$/i.test(file)) found.push(...scanTypeScript(shown, text));
    }
  }
  const {waivers, findings: waiverProblems} = readWaivers(root, now);
  const used = new Set();
  const findings = [];
  const waived = [];
  const warnings = [];
  for (const finding of found) {
    if (WARN_RULES.includes(finding.rule)) {
      warnings.push(finding);
      continue;
    }
    const waiver = waivers.find(candidate => covers(candidate, finding));
    if (waiver) {
      used.add(waiver.index);
      waived.push({...finding, waiver});
    } else findings.push(finding);
  }
  for (const waiver of waivers) {
    if (!used.has(waiver.index)) {
      waiverProblems.push({
        file: WAIVER_FILE,
        line: 1,
        rule: WAIVER_RULE,
        message: `waiver ${waiver.index + 1} (${waiver.rule}) matches nothing; delete it`,
      });
    }
  }
  const byPlace = (a, b) =>
    a.file.localeCompare(b.file) || a.line - b.line || a.rule.localeCompare(b.rule);
  return {
    files,
    findings: [...findings, ...waiverProblems].sort(byPlace),
    waived,
    warnings: warnings.sort(byPlace),
  };
}
