/**
 * App conformance (drift/app.mjs): one passing and one failing (for a rule that only warns, one
 * warned) fixture app per rule, the waiver file, and `lifekit-chrome-check drift` run inside an
 * app. A fixture is a small app tree written to a temp directory, so the repo's own `check:drift`
 * never scans it.
 */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {delimiter, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {after, describe, it} from 'node:test';

import {
  APP_RULES,
  checkApp,
  isApp,
  MAX_WAIVER_DAYS,
  minorsBehind,
  parseVersion,
  resolveGrace,
  resolveLatest,
  WAIVER_FILE,
} from '../drift/app.mjs';

const BIN = fileURLToPath(new URL('../bin/lifekit-chrome-check.mjs', import.meta.url));
const NOW = Date.parse('2026-12-09');
const LATEST = parseVersion('5.9.1');
const PACKAGES = ['tokens', 'ui', 'core', 'elements', 'charts-core'];

const INDEX =
  '<!doctype html>\n<html lang="en">\n<head><title>App</title></head>\n<body></body>\n</html>\n';
const CONFIG =
  "import {provideAccountAppearance, provideDesignPresets, provideGatewayAccount} from '@lifekit-hq/ui';\n" +
  "export const providers = [provideAccountAppearance(), provideDesignPresets({id: 'linear', label: 'Linear'}), provideGatewayAccount({})];\n";

/** A compliant app on `version`, with `files` laid over (or, as `null`, removed from) the tree. */
function appTree(files = {}, version = '5.9.0') {
  const base = {
    'package.json': JSON.stringify({
      name: 'fixture-app',
      dependencies: Object.fromEntries(
        PACKAGES.map(name => [`@lifekit-hq/${name}`, `^${version}`])
      ),
    }),
    'package-lock.json': JSON.stringify({
      lockfileVersion: 3,
      packages: Object.fromEntries(
        PACKAGES.map(name => [`node_modules/@lifekit-hq/${name}`, {version}])
      ),
    }),
    'src/index.html': INDEX,
    'src/app/app.config.ts': CONFIG,
  };
  return Object.fromEntries(
    Object.entries({...base, ...files}).filter(([, content]) => content !== null)
  );
}

const roots = [];
function write(tree) {
  const root = mkdtempSync(join(tmpdir(), 'lifekit-app-'));
  roots.push(root);
  for (const [name, content] of Object.entries(tree)) {
    mkdirSync(dirname(join(root, name)), {recursive: true});
    writeFileSync(join(root, name), content);
  }
  return root;
}
after(() => roots.forEach(root => rmSync(root, {recursive: true, force: true})));

function check(tree, options = {}) {
  const root = write(tree);
  return checkApp([join(root, 'src')], {root, latest: LATEST, now: NOW, ...options});
}
const summary = ({findings}) => findings.map(({file, line, rule}) => `${file}:${line}:${rule}`);
const waiverFile = waivers => ({[WAIVER_FILE]: JSON.stringify({waivers})});
const waiver = (rule, extra = {}) => ({rule, reason: 'migrating', expires: '2027-01-15', ...extra});

describe('the rules', () => {
  it('names every app rule', () => {
    assert.deepEqual(APP_RULES, [
      'design-presets',
      'version-lag',
      'theme-service',
      'account-service',
    ]);
  });
});

describe('a compliant app', () => {
  it('passes', () => {
    const result = check(appTree());
    assert.deepEqual(result.findings, []);
    assert.deepEqual(result.waived, []);
    assert.equal(result.files, 2);
  });

  it('may ship data-preset="lifekit" on <html>, add presets and use AppearanceService', () => {
    const result = check(
      appTree({
        'src/index.html': INDEX.replace(
          '<html lang="en">',
          "<html lang='en' data-preset='warm'>"
        ),
        'src/app/theme.ts':
          "import {AppearanceService} from '@lifekit-hq/ui';\n// ThemeService is not used here\nexport const a = AppearanceService;\n",
      })
    );
    assert.deepEqual(result.findings, []);
  });
});

describe('design-presets', () => {
  it('fails an app that ships another data-preset on <html>', () => {
    const result = check(
      appTree({
        'src/index.html': INDEX.replace(
          '<html lang="en">',
          '<html lang="en" data-preset="calm">'
        ),
      })
    );
    assert.deepEqual(summary(result), ['src/index.html:2:design-presets']);
    assert.match(
      result.findings[0].message,
      /data-preset="calm".*overriding the warm default/
    );
  });

  it('fails an app that provides DESIGN_PRESETS itself', () => {
    const result = check(
      appTree({
        'src/app/presets.ts':
          "import {DESIGN_PRESETS} from '@lifekit-hq/ui';\nexport const p = {\n  provide: DESIGN_PRESETS,\n  useValue: [],\n};\n",
      })
    );
    assert.deepEqual(summary(result), ['src/app/presets.ts:3:design-presets']);
  });

  it('reads <html> only: a data-preset on another element is not the app default', () => {
    const result = check(
      appTree({'src/index.html': INDEX.replace('<body>', '<body data-preset="calm">')})
    );
    assert.deepEqual(result.findings, []);
  });
});

describe('version-lag', () => {
  it('passes an app one minor behind, on the latest minor or ahead', () => {
    assert.deepEqual(check(appTree({}, '5.8.3')).findings, []);
    assert.deepEqual(check(appTree({}, '5.9.1')).findings, []);
    assert.deepEqual(check(appTree({}, '5.10.0')).findings, []);
  });

  it('fails an app two minors behind, one finding per package, on its package.json line', () => {
    const result = check(appTree({}, '5.7.2'));
    assert.equal(result.findings.length, PACKAGES.length);
    assert.ok(
      result.findings.every(({rule, file}) => rule === 'version-lag' && file === 'package.json')
    );
    assert.match(
      result.findings[0].message,
      /@lifekit-hq\/\w[\w-]* resolves to 5\.7\.2, more than 1 minor behind the latest release 5\.9\.1/
    );
    assert.ok(result.findings.every(({line}) => line >= 1));
  });

  it('fails an app on an older major', () => {
    assert.equal(check(appTree({}, '4.30.0')).findings.length, PACKAGES.length);
  });

  it('reads the lockfile first, then node_modules, then the declared range', () => {
    const noLock = {'package-lock.json': null};
    assert.equal(check(appTree(noLock, '5.5.0')).findings.length, PACKAGES.length);
    const installed = Object.fromEntries(
      PACKAGES.map(name => [
        `node_modules/@lifekit-hq/${name}/package.json`,
        JSON.stringify({version: '5.9.0'}),
      ])
    );
    assert.deepEqual(check(appTree({...noLock, ...installed}, '5.5.0')).findings, []);
    assert.deepEqual(
      check(appTree({'package-lock.json': JSON.stringify({packages: {}})}, '5.9.0')).findings,
      []
    );
  });

  it('measures the previous major against its own newest release during the grace window', () => {
    const latest = parseVersion('7.0.1');
    const grace = {previous: parseVersion('6.0.2'), until: Date.parse('2027-03-01')};
    const options = {latest, grace};
    assert.deepEqual(check(appTree({}, '6.0.0'), options).findings, []);
    assert.equal(check(appTree({}, '6.0.0'), {latest}).findings.length, PACKAGES.length);
    assert.equal(check(appTree({}, '5.9.0'), options).findings.length, PACKAGES.length);
    const after = {...options, now: Date.parse('2027-03-02')};
    assert.equal(check(appTree({}, '6.0.0'), after).findings.length, PACKAGES.length);
  });

  it('compares versions by minor', () => {
    assert.equal(minorsBehind(parseVersion('5.7.0'), parseVersion('5.9.1')), 2);
    assert.equal(minorsBehind(parseVersion('5.9.1'), parseVersion('5.9.1')), 0);
    assert.equal(minorsBehind(parseVersion('6.0.0'), parseVersion('5.9.1')), 0);
    assert.equal(minorsBehind(parseVersion('4.9.0'), parseVersion('5.0.0')), Infinity);
    assert.equal(parseVersion('workspace:*'), null);
  });
});

describe('theme-service', () => {
  const direct = "import {ThemeService} from '@lifekit-hq/ui';\nexport const t = ThemeService;\n";

  it('fails an app that imports ThemeService, plain, aliased, type-only or among others', () => {
    for (const source of [
      direct,
      "import {Foo, ThemeService as T, Bar} from '@lifekit-hq/ui';\n",
      "import type {ThemeService} from '@lifekit-hq/ui';\n",
      "import {\n  AppearanceService,\n  ThemeService,\n} from '@lifekit-hq/ui';\n",
    ]) {
      const rules = summary(check(appTree({'src/app/page.ts': source}))).map(
        entry => entry.split(':')[2]
      );
      assert.deepEqual(rules, ['theme-service'], source);
    }
  });

  it('points at the ThemeService specifier', () => {
    const lines = summary(
      check(
        appTree({
          'src/app/page.ts':
            "import {\n  AppearanceService,\n  ThemeService,\n} from '@lifekit-hq/ui';\n",
        })
      )
    );
    assert.deepEqual(lines, ['src/app/page.ts:3:theme-service']);
  });

  it('ignores a comment, a spec and a stories file', () => {
    const result = check(
      appTree({
        'src/app/a.ts':
          "// import {ThemeService} from '@lifekit-hq/ui';\n/* import {ThemeService} from '@lifekit-hq/ui'; */\n",
        'src/app/a.spec.ts': direct,
        'src/app/a.stories.ts': direct,
      })
    );
    assert.deepEqual(result.findings, []);
  });
});

describe('account-service', () => {
  it('fails an app that defines its own account service', () => {
    const result = check(
      appTree({
        'src/app/account.ts': "@Injectable({providedIn: 'root'})\nexport class AccountService {}\n",
      })
    );
    assert.deepEqual(summary(result), ['src/app/account.ts:2:account-service']);
    assert.match(result.findings[0].message, /own AccountService/);
  });

  it('fails an app that provides GATEWAY_ACCOUNT by hand', () => {
    const result = check(
      appTree({
        'src/app/app.config.ts': `${CONFIG}export const mine = {provide: GATEWAY_ACCOUNT, useValue: {}};\n`,
      })
    );
    assert.deepEqual(summary(result), ['src/app/app.config.ts:3:account-service']);
  });

  it('leaves unrelated classes and the shared provider alone', () => {
    const result = check(
      appTree({
        'src/app/other.ts':
          'export class AccountMenu {}\nexport class PreferencesService {}\nexport class AccountPreferencesStore {}\nexport class BankAccountService {}\nexport class AccountsService {}\n',
      })
    );
    assert.deepEqual(result.findings, []);
  });
});

/**
 * basket's iPhone Home Screen app drew its tab bar above the screen's bottom edge over an empty
 * band, and this meta was the cause. The head lines are basket's.
 */
describe('status-bar-style', () => {
  const homeScreenIndex = statusBar =>
    '<!doctype html>\n<html lang="en">\n<head>\n<title>basket</title>\n' +
    '<meta name="apple-mobile-web-app-capable" content="yes" />\n' +
    '<meta name="apple-mobile-web-app-title" content="basket" />\n' +
    `${statusBar}\n</head>\n<body></body>\n</html>\n`;

  it('warns, without failing, on an app that asks iOS for a black-translucent status bar', () => {
    const result = check(
      appTree({
        'src/index.html': homeScreenIndex(
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />'
        ),
      })
    );
    assert.deepEqual(result.findings, []);
    assert.deepEqual(summary({findings: result.warnings}), ['src/index.html:7:status-bar-style']);
    assert.match(result.warnings[0].message, /black-translucent.*bottom edge.*delete the meta/);
  });

  it('leaves another style, an attribute that only ends in name, and comments alone', () => {
    const result = check(
      appTree({
        'src/index.html': homeScreenIndex(
          '<meta name="apple-mobile-web-app-status-bar-style" content="default" />\n' +
            '<meta data-name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n' +
            '<!-- No apple-mobile-web-app-status-bar-style: it shortens the Home Screen viewport. -->\n' +
            '<!--\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />\n-->'
        ),
      })
    );
    assert.deepEqual(result.warnings, []);
  });
});

describe('waivers', () => {
  const themeFile = {
    'src/app/legacy/page.ts':
      "import {ThemeService} from '@lifekit-hq/ui';\nexport const t = ThemeService;\n",
  };

  it('waive a finding until the date, and report what they waived', () => {
    const result = check(appTree({...themeFile, ...waiverFile([waiver('theme-service')])}));
    assert.deepEqual(result.findings, []);
    assert.deepEqual(
      result.waived.map(({file, rule, waiver: w}) => [file, rule, w.expires, w.reason]),
      [['src/app/legacy/page.ts', 'theme-service', '2027-01-15', 'migrating']]
    );
  });

  it('can be limited to a path, a directory or the package.json', () => {
    const covered = (path, rule = 'theme-service') =>
      check(appTree({...themeFile, ...waiverFile([waiver(rule, {path})])}));
    assert.deepEqual(covered('src/app/legacy/page.ts').findings, []);
    assert.deepEqual(covered('src/app/legacy').findings, []);
    assert.deepEqual(covered('src/app/legacy/').findings, []);
    assert.deepEqual(summary(covered('src/app/leg')), [
      WAIVER_FILE + ':1:waiver',
      'src/app/legacy/page.ts:1:theme-service',
    ]);
    const behind = check(
      appTree(waiverFile([waiver('version-lag', {path: 'package.json'})]), '5.7.0')
    );
    assert.deepEqual(behind.findings, []);
    assert.equal(behind.waived.length, PACKAGES.length);
  });

  it('cover only the rule they name', () => {
    const result = check(appTree({...themeFile, ...waiverFile([waiver('account-service')])}));
    assert.deepEqual(summary(result), [
      WAIVER_FILE + ':1:waiver',
      'src/app/legacy/page.ts:1:theme-service',
    ]);
  });

  it('stop covering once expired, and say so', () => {
    const result = check(
      appTree({...themeFile, ...waiverFile([waiver('theme-service', {expires: '2026-12-08'})])})
    );
    assert.deepEqual(summary(result), [
      WAIVER_FILE + ':1:waiver',
      'src/app/legacy/page.ts:1:theme-service',
    ]);
    assert.match(result.findings[0].message, /expired on 2026-12-08/);
    const today = check(
      appTree({...themeFile, ...waiverFile([waiver('theme-service', {expires: '2026-12-09'})])})
    );
    assert.deepEqual(today.findings, [], 'the expiry date itself is still covered');
  });

  it('are refused past the horizon, without a reason, with a bad rule or date, or unused', () => {
    const farOut = new Date(NOW + (MAX_WAIVER_DAYS + 1) * 86_400_000).toISOString().slice(0, 10);
    const cases = [
      [waiver('theme-service', {expires: farOut}), /more than 90 days out/],
      [waiver('theme-service', {reason: ' '}), /needs a reason/],
      [waiver('color'), /rule must be one of/],
      [waiver('theme-service', {expires: 'soon'}), /expires as YYYY-MM-DD/],
      [waiver('theme-service', {expires: undefined}), /expires as YYYY-MM-DD/],
      [waiver('theme-service', {path: ''}), /path must be a non-empty string/],
    ];
    for (const [entry, pattern] of cases) {
      const result = check(appTree({...themeFile, ...waiverFile([entry])}));
      assert.deepEqual(summary(result), [
        WAIVER_FILE + ':1:waiver',
        'src/app/legacy/page.ts:1:theme-service',
      ]);
      assert.match(result.findings[0].message, pattern);
    }
    const unused = check(appTree(waiverFile([waiver('theme-service')])));
    assert.deepEqual(summary(unused), [WAIVER_FILE + ':1:waiver']);
    assert.match(unused.findings[0].message, /matches nothing; delete it/);
  });

  it('are refused as a file that is not JSON or not a list', () => {
    assert.match(check(appTree({[WAIVER_FILE]: '{nope'})).findings[0].message, /not valid JSON/);
    assert.match(check(appTree({[WAIVER_FILE]: '{}'})).findings[0].message, /must be \{"waivers"/);
  });
});

describe('the latest release', () => {
  it('comes from the option, then the environment, then the registry', () => {
    const exec = () => '5.9.1\n';
    assert.deepEqual(
      resolveLatest({latest: '6.1.0', env: {LIFEKIT_LATEST: '7.0.0'}, exec}),
      parseVersion('6.1.0')
    );
    assert.deepEqual(resolveLatest({env: {LIFEKIT_LATEST: '7.0.0'}, exec}), parseVersion('7.0.0'));
    assert.deepEqual(resolveLatest({env: {}, exec}), parseVersion('5.9.1'));
  });

  it('fails loudly when it cannot be read, so a gate never passes unchecked', () => {
    const offline = () => {
      throw new Error('ENOTFOUND npm.pkg.github.com\nmore');
    };
    assert.throws(
      () => resolveLatest({env: {}, exec: offline}),
      /cannot read the latest .*ENOTFOUND.*--latest/
    );
    assert.throws(() => resolveLatest({env: {}, exec: () => 'nonsense'}), /registry answered/);
    assert.throws(() => resolveLatest({latest: 'next', env: {}}), /is not x\.y\.z/);
  });
});

describe('the major grace window', () => {
  const time = {
    '6.0.0': '2026-09-01T00:00:00Z',
    '6.1.0': '2026-10-01T00:00:00Z',
    '6.0.5': '2026-10-02T00:00:00Z',
    '7.0.0': '2026-12-01T00:00:00Z',
    '7.0.1': '2026-12-10T00:00:00Z',
    modified: '2026-12-11T00:00:00Z',
  };
  const exec = () => JSON.stringify(time);

  it('runs 90 days from the new major first publish, on the newest previous-major release', () => {
    assert.deepEqual(resolveGrace(parseVersion('7.0.1'), {exec}), {
      previous: parseVersion('6.1.0'),
      until: Date.parse('2027-03-01T00:00:00Z'),
    });
  });

  it('is absent when pinned, unreadable or without a previous major', () => {
    assert.equal(resolveGrace(parseVersion('7.0.1'), {exec, latestGiven: true}), null);
    assert.equal(resolveGrace(parseVersion('7.0.1'), {exec: () => 'nonsense'}), null);
    const noPrevious = () => '{"7.0.0":"2026-12-01"}';
    assert.equal(resolveGrace(parseVersion('7.0.1'), {exec: noPrevious}), null);
  });
});

describe('lifekit-chrome-check drift in an app', () => {
  const run = (tree, ...args) => {
    const cwd = write(tree);
    return spawnSync(process.execPath, [BIN, 'drift', ...args], {
      cwd,
      encoding: 'utf8',
      env: {...process.env, LIFEKIT_LATEST: ''},
    });
  };

  it('asks npm for the latest release and the grace window when none is given, on Windows too', () => {
    // A stand-in npm first on the PATH, as a sh script and as the .cmd shim Windows has: a direct
    // launch of `npm` cannot start a .cmd file, so on Windows the check failed with ENOENT. The
    // app's 5.9.0 passes only if both reads answer: 6.0.1 is the latest and 6.0.0 is days old.
    const daysAgo = days => new Date(Date.now() - days * 86_400_000).toISOString();
    const time = JSON.stringify({'5.9.0': daysAgo(60), '6.0.0': daysAgo(10), '6.0.1': daysAgo(2)});
    const bin = write({
      npm: `#!/bin/sh\ncase "$*" in *time*) echo '${time}' ;; *) echo 6.0.1 ;; esac\n`,
      'npm.cmd': `@if "%3"=="time" (echo ${time}) else (echo 6.0.1)\r\n`,
    });
    chmodSync(join(bin, 'npm'), 0o755);
    const pathKey = Object.keys(process.env).find(key => key.toUpperCase() === 'PATH') ?? 'PATH';
    const {status, stdout, stderr} = spawnSync(process.execPath, [BIN, 'drift', 'src'], {
      cwd: write(appTree()),
      encoding: 'utf8',
      env: {
        ...process.env,
        LIFEKIT_LATEST: '',
        [pathKey]: `${bin}${delimiter}${process.env[pathKey]}`,
      },
    });
    assert.equal(status, 0, stderr);
    assert.match(stdout, /no design drift/);
  });

  it('exits 0 on a compliant app', () => {
    const {status, stdout} = run(appTree(), '--latest', '5.9.1', 'src');
    assert.equal(status, 0);
    assert.match(stdout, /no design drift/);
  });

  it('exits 1 and lists app findings next to the style ones', () => {
    const tree = appTree(
      {
        'src/app/page.ts':
          "import {ThemeService} from '@lifekit-hq/ui';\nexport const t = ThemeService;\n",
        'src/app/a.css': 'a {\n  font-size: 11px;\n}\n',
      },
      '5.7.0'
    );
    const {status, stderr} = run(tree, '--latest', '5.9.1', 'src');
    assert.equal(status, 1);
    assert.match(stderr, /src\/app\/a\.css:2 \[text-size\]/);
    assert.match(stderr, /src\/app\/page\.ts:1 \[theme-service\]/);
    assert.match(stderr, /package\.json:\d+ \[version-lag\]/);
  });

  it('prints a warning, and exits 0 when nothing fails', () => {
    const tree = appTree({
      'src/index.html': INDEX.replace(
        '<title>App</title>',
        '<title>App</title>\n<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />'
      ),
    });
    const {status, stdout, stderr} = run(tree, '--latest', '5.9.1', 'src');
    assert.equal(status, 0);
    assert.match(stderr, /1 warning\(s\), which fail from the next major/);
    assert.match(
      stderr,
      /⚠ src\/index\.html:4 \[status-bar-style\] asks iOS for a black-translucent/
    );
    assert.match(stdout, /no design drift/);
  });

  it('prints what a waiver covers, and exits 0', () => {
    const expires = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    const tree = appTree({
      'src/app/page.ts':
        "import {ThemeService} from '@lifekit-hq/ui';\nexport const t = ThemeService;\n",
      ...waiverFile([waiver('theme-service', {expires})]),
    });
    const {status, stdout} = run(tree, '--latest', '5.9.1', 'src');
    assert.equal(status, 0);
    assert.match(
      stdout,
      new RegExp(`waived until ${expires} src/app/page\\.ts:1 \\[theme-service\\] migrating`)
    );
  });

  it('keeps a finding when its waiver is past the horizon', () => {
    const tree = appTree({
      'src/app/page.ts':
        "import {ThemeService} from '@lifekit-hq/ui';\nexport const t = ThemeService;\n",
      ...waiverFile([waiver('theme-service', {expires: '2999-01-01'})]),
    });
    const {status, stderr} = run(tree, '--latest', '5.9.1', 'src');
    assert.equal(status, 1);
    assert.match(stderr, /\[waiver\].*more than 90 days out/);
    assert.match(stderr, /\[theme-service\]/);
  });

  it('exits 2 when the latest release cannot be read', () => {
    const {status, stderr} = run(appTree(), 'src');
    assert.equal(status, 2);
    assert.match(stderr, /latest release|latest @lifekit-hq\/tokens release/);
  });

  it('skips the app rules outside an app', () => {
    const {status} = run({'src/a.css': 'a { color: var(--color-fg); }'}, 'src');
    assert.equal(status, 0);
    assert.equal(isApp(write({'package.json': '{"dependencies": {"left-pad": "1.0.0"}}'})), false);
    assert.equal(
      isApp(write({'package.json': '{"devDependencies": {"@lifekit-hq/config": "5.9.0"}}'})),
      true
    );
    assert.equal(isApp(write({})), false);
  });
});
