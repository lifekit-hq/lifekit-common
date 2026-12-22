import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {after, before, describe, it} from 'node:test';

import {
  checkDrift,
  DRIFT_RULES,
  RADIUS_SCALE_PX,
  scanSource,
  SPACING_SCALE_PX,
  TEXT_RAMP_PX,
} from '../drift/index.mjs';

const BIN = fileURLToPath(new URL('../bin/lifekit-chrome-check.mjs', import.meta.url));

const scan = (file, text) => scanSource(file, text).map(({rule, line}) => `${rule}:${line}`);
const clean = (file, text) => assert.deepEqual(scanSource(file, text), []);

describe('contract', () => {
  it('reads the ramp and the radius scale from the package', () => {
    assert.deepEqual(TEXT_RAMP_PX, [12, 14, 16, 20, 28, 32, 42]);
    assert.deepEqual(RADIUS_SCALE_PX, [4, 8, 12, 9999]);
    assert.deepEqual(SPACING_SCALE_PX, [0, 1, 2, 4, 8, 12, 16, 20, 24, 28, 32, 40, 48, 64]);
  });
});

describe('font-family', () => {
  it('flags a literal stack in CSS, a Lit css template, a TS key and a chart font', () => {
    assert.deepEqual(scan('a.css', 'a {\n  font-family: Inter, sans-serif;\n}'), ['font-family:2']);
    assert.deepEqual(scan('a.scss', ".a { font-family: 'Segoe UI', sans-serif; }"), [
      'font-family:1',
    ]);
    assert.deepEqual(scan('a.ts', 'const s = css`\n  :host {\n    font-family: Inter;\n  }\n`;'), [
      'font-family:3',
    ]);
    assert.deepEqual(scan('a.ts', "const o = {fontFamily: 'Roboto'};"), ['font-family:1']);
    assert.deepEqual(scan('a.ts', "const o = {font: {family: 'Arial', size: 12}};"), [
      'font-family:1',
    ]);
    assert.deepEqual(scan('a.html', `<p class="font-['Inter']">x</p>`), ['font-family:1']);
  });

  it('reads the font shorthand: its family and its size', () => {
    assert.deepEqual(scan('a.css', 'a { font: 14px Arial, sans-serif; }'), ['font-family:1']);
    assert.deepEqual(scan('a.css', 'a { font: italic 700 14px/1.5 "Inter", serif; }'), [
      'font-family:1',
    ]);
    assert.deepEqual(scan('a.css', 'a { font: 10px var(--font-sans); }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font: 10px Arial; }'), ['font-family:1', 'text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font: small Arial; }'), ['font-family:1', 'text-size:1']);
    assert.deepEqual(scan('a.css', 'html { font: 14px var(--font-sans); }'), ['root-font-size:1']);
    assert.deepEqual(scan('a.html', '<p style="font: 10px Arial">x</p>'), [
      'font-family:1',
      'text-size:1',
    ]);
    clean(
      'a.css',
      'a { font: 14px/1.5 var(--font-sans); } b { font: bold 12px var(--font-mono), monospace; }'
    );
    clean('a.css', 'a { font: caption; } b { font: inherit; } c { font: var(--font-body); }');
    clean('a.css', 'a { font: 0.875rem var(--font-sans); }');
  });

  it('accepts tokens, inherit, interpolations and @font-face', () => {
    clean('a.css', 'a { font-family: var(--font-sans); }');
    clean('a.css', 'a { font-family: var(--font-mono), monospace; }');
    clean('a.css', 'a { font-family: inherit; font: inherit; }');
    clean('a.css', '@font-face { font-family: "IBM Plex Sans Variable"; src: url(a.woff2); }');
    clean('a.ts', 'const s = css`a { font-family: ${family}; }`;');
    clean('a.ts', 'const o = {fontFamily: `${family}`, font: {family: fontFamily(tokens)}};');
    clean('a.html', '<p class="font-sans font-mono font-[600]">x</p>');
  });
});

describe('color', () => {
  it('flags hex and colour functions that match no token', () => {
    assert.deepEqual(scan('a.css', 'a {\n  color: #123456;\n}'), ['color:2']);
    assert.deepEqual(scan('a.css', 'a { background: rgb(0 0 0 / 0.5); }'), ['color:1']);
    assert.deepEqual(scan('a.css', 'a { color: var(--color-text-primary, #5e5d59); }'), [
      'color:1',
    ]);
    assert.deepEqual(scan('a.css', 'a { color: var(--color-nope, #a64c2b); }'), ['color:1']);
    assert.deepEqual(
      scan('a.css', 'a { background: linear-gradient(#abcdef, hsl(10 20% 30%)); }'),
      ['color:1', 'color:1']
    );
    assert.deepEqual(scan('a.ts', "const c = ['#0a1b2c', `rgba(1, 2, 3, 0.4)`];"), [
      'color:1',
      'color:1',
    ]);
    assert.deepEqual(scan('a.ts', 'const s = css`\n  a {\n    color: #112233;\n  }\n`;'), [
      'color:3',
    ]);
  });

  it('flags a token value used bare, and a fallback that mirrors another token', () => {
    assert.deepEqual(scan('a.css', 'a { color: #a64c2b; background: #FFF; }'), [
      'color:1',
      'color:1',
    ]);
    assert.deepEqual(scan('a.css', 'a { color: var(--color-text-primary, #5e5d59); }'), [
      'color:1',
    ]);
    assert.deepEqual(scan('a.ts', "const o = {color: '#a64c2b'};"), ['color:1']);
    assert.deepEqual(scan('a.ts', "const c = cssVar('--color-text-primary', '#a64c2b');"), [
      'color:1',
    ]);
    assert.deepEqual(scan('a.ts', "const c = [cssVar('--color-accent-default'), '#a64c2b'];"), [
      'color:1',
    ]);
  });

  it('accepts a fallback that mirrors its own token, tokens, definitions and non-colours', () => {
    clean(
      'a.css',
      'a { color: var(--color-accent-default, #a64c2b); border-color: var(--color-border-default); }'
    );
    clean('a.css', 'a { background: var(--color-surface-card, #FFFFFF); }');
    clean('a.css', 'a { color: var(--color-accent-default, #a64c2b); }');
    clean('a.css', 'a { border: 1px solid var( --color-border-default , #e8e6dc ); }');
    clean('a.ts', 'const s = css`a { color: var(--color-accent-default, #a64c2b); }`;');
    clean('a.ts', "const c = cssVar('--color-chart-series-2', '#0095bb');");
    clean('a.ts', 'const c = this.readToken(\n  "--color-surface-bg",\n  "#faf9f5"\n);');
    clean(
      'a.css',
      'a { color: rgb(var(--rgb) / 0.5); box-shadow: 0 0 0 1px var(--color-border-focus); }'
    );
    clean('a.css', ':root { --brand: #123456; --shadow: 0 1px rgba(0, 0, 0, 0.2); }');
    clean('a.css', 'a { background: url("data:image/svg+xml,%3Csvg fill=\'%23abcdef\'/%3E"); }');
    clean('a.css', 'a { color: currentColor; background: transparent; }');
    clean('a.ts', "const s = css`:host { --accent: #123456; }`; const u = 'a#bad';");
    clean('a.ts', "const g = `url(#fade)`; const html = '&#8212;'; const n = this.#abcd;");
    clean('a.ts', 'const v = color(); const w = `[style.color]="color()"`;');
    clean('a.ts', 'const t = `color(${x})`;');
  });

  it('leaves templates alone', () => {
    clean('a.html', '<p style="color: #123456">x</p><i class="bg-[#123456]"></i>');
    clean('a.css', '/* #123456 */ a { color: var(--c); } // rgb(0 0 0)');
  });

  it('leaves colour in an Angular inline template alone, and flags it in any other TS string', () => {
    clean('a.ts', '@Component({template: `<i class="bg-[#123456]" style="color: #123456"></i>`})');
    clean('a.ts', "@Component({selector: 'a', template: '<i style=\"color: #123456\"></i>'})");
    assert.deepEqual(scan('a.ts', 'const t = `<i class="bg-[#123456]"></i>`;'), ['color:1']);
    assert.deepEqual(
      scan('a.ts', '@Component({template: `<i></i>`, styles: `a { color: #123456 }`})'),
      ['color:1']
    );
  });

  it('still reads the other rules in an inline template', () => {
    assert.deepEqual(scan('a.ts', '@Component({template: `<p style="font-size: 10px">x</p>`})'), [
      'text-size:1',
    ]);
  });
});

describe('text-size', () => {
  it('flags a size below 12px, and a size off the ramp', () => {
    assert.deepEqual(scan('a.css', 'a { font-size: 11px; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font-size: 0.6875rem; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font-size: 15px; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font-size: 0.9rem; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font-size: 1.3em; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'a { font-size: large; }'), ['text-size:1']);
    assert.deepEqual(scan('a.html', '<p class="text-[10px] md:text-[13px]">x</p>'), [
      'text-size:1',
      'text-size:1',
    ]);
    assert.deepEqual(scan('a.html', '<p style="font-size: 10px">x</p>'), ['text-size:1']);
    assert.deepEqual(scan('a.html', '<p\n  style="color: var(--c);\n font-size: 10px">x</p>'), [
      'text-size:3',
    ]);
    assert.deepEqual(scan('a.ts', 'const t = `\n<p style="font-size: 10px">x</p>`;'), [
      'text-size:2',
    ]);
    assert.deepEqual(scan('a.ts', 'const o = {fontSize: 11, bubble: {fontSize: "0.9rem"}};'), [
      'text-size:1',
      'text-size:1',
    ]);
    assert.deepEqual(scan('a.ts', 'const o = {font: {family: f, size: 11}};'), ['text-size:1']);
  });

  it('accepts ramp sizes, tokens and relative resets', () => {
    clean('a.css', 'a { font-size: 12px; } b { font-size: 0.875rem; } c { font-size: 1.25rem; }');
    clean(
      'a.css',
      'a { font-size: var(--text-sm); } b { font-size: inherit; } c { font-size: 100%; }'
    );
    clean('a.css', 'a { font-size: clamp(1rem, var(--fluid), 2rem); }');
    clean(
      'a.html',
      '<p class="text-cmn-xs text-[14px] text-[color:var(--x)] text-[#123456] text-[length:var(--s)]">x</p>'
    );
    clean('a.ts', 'const o = {fontSize: 14, other: {fontSize: `${n}px`}, font: {size: 12}};');
    clean('a.ts', 'const label = "font size 11"; const o = {size: 11};');
  });
});

describe('radius', () => {
  it('flags a radius off the scale', () => {
    assert.deepEqual(scan('a.css', 'a { border-radius: 10px; }'), ['radius:1']);
    assert.deepEqual(scan('a.css', 'a { border-top-left-radius: 0.375rem 5px; }'), ['radius:1']);
    assert.deepEqual(scan('a.css', 'a { border-start-end-radius: 14px; }'), ['radius:1']);
    assert.deepEqual(scan('a.html', '<i class="rounded-[10px] rounded-t-[5px]"></i>'), [
      'radius:1',
      'radius:1',
    ]);
    assert.deepEqual(scan('a.ts', "const o = {borderRadius: '10px'};"), ['radius:1']);
  });

  it('flags the old 3 and 6px radii: the steps are 4, 8 and 12px', () => {
    assert.deepEqual(scan('a.css', 'a { border-radius: 3px; } b { border-radius: 6px 8px; }'), [
      'radius:1',
      'radius:1',
    ]);
    assert.deepEqual(scan('a.html', '<i class="rounded-[6px]"></i>'), ['radius:1']);
  });

  it('accepts the scale, pills, circles, none and tokens', () => {
    clean(
      'a.css',
      'a { border-radius: 0 0px 0 0; } c { border-radius: 9999px; } d { border-radius: 8px; }'
    );
    clean('a.css', 'a { border-radius: 50%; } b { border-radius: 100%; } c { border-radius: 0; }');
    clean(
      'a.css',
      'a { border-radius: var(--radius-md); } b { border-radius: calc(var(--radius-lg) - 2px); }'
    );
    clean(
      'a.html',
      '<i class="rounded-cmn-md rounded-full rounded-[var(--radius-lg)] rounded-[0]"></i>'
    );
    clean('a.ts', "const o = {borderRadius: 'var(--radius-lg)', other: {borderRadius: '0'}};");
  });
});

describe('root-font-size', () => {
  it('flags a font-size on html and :root', () => {
    assert.deepEqual(scan('a.scss', 'html {\n  font-size: 14px;\n}'), ['root-font-size:2']);
    assert.deepEqual(scan('a.css', ':root { font-size: 87.5%; }'), ['root-font-size:1']);
    assert.deepEqual(scan('a.css', 'html[data-density="compact"], body { font-size: 0.875rem; }'), [
      'root-font-size:1',
    ]);
    assert.deepEqual(scan('a.css', '@media (min-width: 40rem) { html { font-size: 18px; } }'), [
      'root-font-size:1',
    ]);
    assert.deepEqual(scan('a.ts', 'document.documentElement.style.fontSize = "14px";'), [
      'root-font-size:1',
    ]);
  });

  it('reads a descendant of html as an ordinary text size, not as a pass', () => {
    assert.deepEqual(scan('a.css', 'html body { font-size: 10px; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'html .x { font-size: 15px; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', 'html body { font-size: 62.5%; }'), ['text-size:1']);
    assert.deepEqual(scan('a.css', ':root > body { font-size: 0.5rem; }'), ['text-size:1']);
  });

  it('accepts the 16px contract and other selectors', () => {
    clean(
      'a.css',
      'html { font-size: 100%; } :root { font-size: 16px; } html { font-size: 1rem; }'
    );
    clean(
      'a.css',
      'body { font-size: 14px; } html body { font-size: 14px; } .html { font-size: 14px; }'
    );
    clean('a.css', 'html { font-size: 100%; } html .x { font-size: 1rem; }');
    clean('a.css', 'html { color: var(--c); background: var(--b); }');
  });
});

describe('layout-transition', () => {
  it('flags a transition on width or height', () => {
    assert.deepEqual(scan('a.css', 'a { transition: width 200ms ease; }'), ['layout-transition:1']);
    assert.deepEqual(scan('a.css', 'a { transition: opacity 1s, max-height 1s; }'), [
      'layout-transition:1',
    ]);
    assert.deepEqual(scan('a.css', 'a { transition: all 1s, width 1s; }'), ['layout-transition:1']);
    assert.deepEqual(scan('a.css', 'a { transition-property: min-width; }'), [
      'layout-transition:1',
    ]);
    assert.deepEqual(
      scan('a.html', '<i class="transition-[width] md:transition-[height,opacity]"></i>'),
      ['layout-transition:1', 'layout-transition:1']
    );
    assert.deepEqual(scan('a.ts', "const o = {transition: 'height 1s'};"), ['layout-transition:1']);
    assert.deepEqual(scan('a.ts', "const c = 'transition-[width] duration-200';"), [
      'layout-transition:1',
    ]);
  });

  it('accepts transform, opacity, colours, all and lookalikes', () => {
    clean('a.css', 'a { transition: transform 200ms, opacity 200ms; } b { transition: all 1s; }');
    clean(
      'a.css',
      'a { transition: border-width 1s, stroke-width 1s, line-height 1s, outline-width 1s; }'
    );
    clean('a.css', 'a { width: 4rem; height: 2rem; }');
    clean(
      'a.html',
      '<i class="transition-colors transition-[opacity] transition-transform w-[4rem]"></i>'
    );
  });
});

describe('classes the preset replaced', () => {
  it('flags Tailwind default spacing and text classes in a template and a TS string', () => {
    assert.deepEqual(
      scan('a.html', '<div class="p-4 md:gap-2 -mt-1 hover:!px-3 text-sm">x</div>'),
      ['spacing:1', 'spacing:1', 'spacing:1', 'spacing:1', 'text-size:1']
    );
    assert.deepEqual(scan('a.ts', "const C = 'flex gap-1.5 text-lg';"), [
      'spacing:1',
      'text-size:1',
    ]);
  });

  it('flags the same classes in [class.*] bindings', () => {
    assert.deepEqual(
      scan('a.html', '<div [class.mt-1]="a()" [class.text-sm]="b()" [class.mt-cmn-1]="c()"></div>'),
      ['spacing:1', 'text-size:1']
    );
  });

  it('passes the cmn-* steps, zero, sizing and arbitrary values', () => {
    assert.deepEqual(
      scan(
        'a.html',
        '<div class="p-cmn-4 gap-cmn-0.5 -mt-cmn-1 p-0 top-0 w-8 h-2 size-3 left-1/2 text-cmn-sm text-center text-text-primary"></div>'
      ),
      []
    );
  });
});

describe('spacing', () => {
  it('flags padding, margin, gap and inset lengths off the scale', () => {
    assert.deepEqual(scan('a.css', 'a {\n  padding: 13px;\n}'), ['spacing:2']);
    assert.deepEqual(scan('a.css', 'a { margin: 0 10px; }'), ['spacing:1']);
    assert.deepEqual(scan('a.css', 'a { gap: 0.4rem; } b { inset-inline-start: 6px; }'), [
      'spacing:1',
      'spacing:1',
    ]);
    assert.deepEqual(scan('a.ts', "const o = {padding: '5px'};"), ['spacing:1']);
    assert.deepEqual(scan('a.html', '<p class="p-[13px] -mt-[3px] gap-x-[0.3rem]">x</p>'), [
      'spacing:1',
      'spacing:1',
      'spacing:1',
    ]);
    assert.deepEqual(scan('a.html', '<p style="padding-top: 7px">x</p>'), ['spacing:1']);
  });

  it('accepts the scale, the hairline, tokens, calc, auto and percentages', () => {
    clean(
      'a.css',
      'a { padding: 8px 16px; margin: -1px auto; gap: 1.5rem; inset: 0; } b { padding: var(--x); margin: calc(100% - 3px); padding-left: 10%; }'
    );
    clean('a.html', '<p class="p-[12px] gap-[2px] m-[var(--x)] w-[13px]">x</p>');
  });
});

describe('error-copy', () => {
  it('flags please, sorry, oops, valid and invalid in prose literals', () => {
    assert.deepEqual(scan('a.ts', "const e = 'Something went wrong. Please try again.';"), [
      'error-copy:1',
    ]);
    assert.deepEqual(scan('a.ts', "const e = {\n  email: () => 'Enter a valid email.',\n};"), [
      'error-copy:2',
    ]);
    assert.deepEqual(scan('a.ts', 'const e = `Format is invalid for ${x}.`;'), ['error-copy:1']);
    assert.deepEqual(scan('a.ts', "const e = 'Sorry, that failed.';"), ['error-copy:1']);
  });

  it('accepts fixed copy, identifiers, attribute names and inline templates', () => {
    clean(
      'a.ts',
      "const e = 'Enter an email address in the correct format.'; const k = 'invalid'; const a = 'aria-invalid';"
    );
    clean('a.ts', "const c = 'ng-invalid is-valid';");
    clean('a.ts', "@Component({template: '<p>Please wait</p>'})\nclass A {}");
  });
});

describe('scanning', () => {
  it('reports each problem once, in line order, with the file', () => {
    const text = 'a {\n  border-radius: 10px;\n  font-size: 11px;\n}\n';
    assert.deepEqual(
      scanSource('x/a.css', text).map(({file, line, rule}) => [file, line, rule]),
      [
        ['x/a.css', 2, 'radius'],
        ['x/a.css', 3, 'text-size'],
      ]
    );
  });

  it('survives comments, strings with braces and unterminated quotes', () => {
    clean(
      'a.scss',
      '// font-size: 11px\n/* border-radius: 10px */\na { content: "}{;"; color: var(--c); }'
    );
    clean('a.ts', "const re = /['\"]/g;\n// font-size: 11px\nconst s = 'it\\'s';");
  });

  it('names every rule', () => {
    assert.deepEqual(DRIFT_RULES, [
      'font-family',
      'color',
      'text-size',
      'radius',
      'root-font-size',
      'layout-transition',
      'spacing',
      'error-copy',
    ]);
  });
});

describe('lifekit-chrome-check drift', () => {
  let dir;
  const run = (...args) =>
    spawnSync(process.execPath, [BIN, 'drift', ...args], {cwd: dir, encoding: 'utf8'});

  before(() => {
    dir = mkdtempSync(join(tmpdir(), 'lifekit-drift-'));
    mkdirSync(join(dir, 'src'));
    mkdirSync(join(dir, 'src', 'node_modules'));
    mkdirSync(join(dir, 'ok'));
    writeFileSync(join(dir, 'src', 'a.css'), 'a {\n  font-size: 11px;\n}\n');
    writeFileSync(join(dir, 'src', 'a.spec.ts'), "const x = '#123456';");
    writeFileSync(join(dir, 'src', 'a.stories.ts'), "const x = '#123456';");
    writeFileSync(join(dir, 'src', 'a.d.ts'), "declare const x: '#123456';");
    writeFileSync(join(dir, 'src', 'node_modules', 'b.css'), 'a { font-size: 11px; }');
    writeFileSync(join(dir, 'ok', 'a.css'), 'a { font-size: var(--text-sm); }');
    writeFileSync(join(dir, 'ok', 'readme.md'), 'font-size: 11px');
  });
  after(() => rmSync(dir, {recursive: true, force: true}));

  it('exits 1 and lists file, line and rule', () => {
    const {status, stderr} = run('src');
    assert.equal(status, 1);
    assert.match(stderr, /1 finding\(s\) in 1 file\(s\)/);
    assert.match(stderr, /src\/a\.css:2 \[text-size\] font-size 11px is below the 12px floor/);
  });

  it('exits 0 on a clean tree, scanning the current directory by default', () => {
    const {status, stdout} = run('ok');
    assert.equal(status, 0);
    assert.match(stdout, /1 file\(s\), no design drift/);
    assert.equal(run().status, 1);
  });

  it('accepts a single file', () => {
    assert.equal(run('src/a.css').status, 1);
    assert.equal(run('ok/a.css').status, 0);
  });

  it('exits 2 on an unknown option or a missing path', () => {
    assert.equal(run('--json').status, 2);
    const missing = run('nope');
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /no such file/);
  });

  it('prints usage', () => {
    const {status, stdout} = run('--help');
    assert.equal(status, 0);
    assert.match(stdout, /usage: lifekit-chrome-check drift/);
  });

  it('is checkDrift underneath', () => {
    const {files, findings} = checkDrift([join(dir, 'src')], {cwd: dir});
    assert.equal(files, 1);
    assert.deepEqual(
      findings.map(({file, line}) => [file, line]),
      [['src/a.css', 2]]
    );
  });
});
