/**
 * The screen-composition check (screen/): every rule fires on a page built to break it and stays
 * quiet on the same list composed as the list template composes it, at the phone and the desktop
 * size. The check runs in a real Chromium, as an app's e2e runs it.
 */
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {after, before, describe, it} from 'node:test';

import {parseScreenArgs} from '../screen/cli.mjs';
import {
  checkScreen,
  formatScreen,
  inspectScreen,
  SCREEN_RULES,
  SCREEN_VIEWPORTS,
} from '../screen/index.mjs';

const require = createRequire(import.meta.url);
const {chromium} = require('@playwright/test');

const FIXTURES = new URL('./fixtures/screen/', import.meta.url);
const FAILING = readFileSync(new URL('failing.html', FIXTURES), 'utf8');
const PASSING = readFileSync(new URL('passing.html', FIXTURES), 'utf8');
const OVERVIEW = readFileSync(new URL('overview.html', FIXTURES), 'utf8');
const STATUS = readFileSync(new URL('status.html', FIXTURES), 'utf8');
const CHAT = readFileSync(new URL('chat.html', FIXTURES), 'utf8');
const BIN = fileURLToPath(new URL('../bin/lifekit-chrome-check.mjs', import.meta.url));
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const ALL_RULES = SCREEN_RULES.map(rule => rule.id);
const SKELETON_MS = 300;

let browser;

async function open(html, size = 'desktop') {
  const context = await browser.newContext(SCREEN_VIEWPORTS[size]);
  const page = await context.newPage();
  await page.setContent(html);
  return {page, close: () => context.close()};
}

async function inspect(html, size, options) {
  const {page, close} = await open(html, size);
  try {
    return await checkScreen(page, options);
  } finally {
    await close();
  }
}

const rulesOf = result => [...new Set(result.findings.map(finding => finding.rule))].sort();
const sorted = ids => [...ids].sort();

before(async () => {
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
});

describe('screen rules', () => {
  it('ties every rule to a sentence it enforces, under a unique id and name', () => {
    assert.equal(new Set(ALL_RULES).size, SCREEN_RULES.length);
    assert.equal(new Set(SCREEN_RULES.map(rule => rule.name)).size, SCREEN_RULES.length);
    for (const rule of SCREEN_RULES) assert.match(rule.says, /^(DESIGN\.md|HIG) /, rule.id);
  });

  it('reports every rule on the failing page at 1280', async () => {
    const result = await inspect(FAILING, 'desktop');
    assert.deepEqual(rulesOf(result), sorted(ALL_RULES), formatScreen(result));
    assert.equal(result.template, false);
  });

  it('measures what the owner saw: the 0px title gap, the 16px edge, the 44/40 pair, the 900px input', async () => {
    const {findings} = await inspect(FAILING, 'desktop');
    const message = rule => findings.filter(finding => finding.rule === rule).map(f => f.message);
    assert.ok(
      message('C2').some(text => /: 0px$/.test(text)),
      message('C2').join()
    );
    assert.ok(
      message('C1').some(text => text.includes('16px vs title 32px')),
      message('C1').join()
    );
    assert.ok(
      message('C4').some(text => /44px next to .* 40px/.test(text)),
      message('C4').join()
    );
    assert.ok(
      message('C5').some(text => text.startsWith('input 900px')),
      message('C5').join()
    );
    assert.ok(
      message('C9').some(text => text.startsWith('3 bordered text buttons')),
      message('C9').join()
    );
    assert.ok(
      message('C7').some(text => text.includes('To buy · 6')),
      message('C7').join()
    );
  });

  for (const size of ['phone', 'desktop']) {
    it(`passes the list composed as the list template composes it, at ${size}`, async () => {
      const result = await inspect(PASSING, size);
      assert.deepEqual(result.findings, [], formatScreen(result));
      assert.equal(result.template, true);
      assert.equal(result.kind, 'list');
    });
  }

  it('skips the rules an app ignores', async () => {
    const result = await inspect(FAILING, 'desktop', {ignore: ['C0', 'C6']});
    assert.ok(!rulesOf(result).includes('C0'));
    assert.ok(!rulesOf(result).includes('C6'));
    assert.ok(rulesOf(result).includes('C1'));
  });
});

describe('template-aware one left edge (C1)', () => {
  const template = (column, extra = '') =>
    PASSING.replace('<div data-cmn-page-column>', `<div data-cmn-page-column>${column}`).replace(
      '</main>',
      `${extra}</main>`
    );

  it('reports a block that starts off its column', async () => {
    const html = template('<p style="margin-left: 24px">Indented on its own</p>');
    const {findings} = await inspect(html, 'desktop');
    assert.deepEqual(
      findings.map(finding => finding.rule),
      ['C1']
    );
    assert.match(findings[0].message, /vs its column/);
  });

  it('reports a notice off the page edge', async () => {
    const html = PASSING.replace(
      '<div class="notice">',
      '<div class="notice" style="margin-left: -32px">'
    );
    const {findings} = await inspect(html, 'desktop');
    assert.deepEqual(
      findings.map(finding => finding.rule),
      ['C1']
    );
    assert.match(findings[0].message, /off the page's columns/);
  });

  it('holds a list page to its one column', async () => {
    const html = PASSING.replace(
      '</h1>',
      '</h1><div data-cmn-page-column style="max-width: 200px"><p>A second column</p></div>'
    );
    const {findings} = await inspect(html, 'desktop');
    assert.ok(
      findings.some(finding =>
        /a list page has 1 column\(s\); this one has 2/.test(finding.message)
      )
    );
  });

  for (const kind of ['detail', 'form', 'settings']) {
    it(`holds a ${kind} page to its one column`, async () => {
      const page = PASSING.replace('data-cmn-page="list"', `data-cmn-page="${kind}"`);
      const clean = await inspect(page, 'desktop');
      assert.equal(clean.kind, kind);
      assert.deepEqual(clean.findings, [], formatScreen(clean));
      const html = page.replace(
        '</h1>',
        '</h1><div data-cmn-page-column style="max-width: 200px"><p>A second column</p></div>'
      );
      const {findings} = await inspect(html, 'desktop');
      assert.ok(
        findings.some(finding =>
          new RegExp(`a ${kind} page has 1 column\\(s\\); this one has 2`).test(finding.message)
        ),
        findings.map(finding => finding.message).join()
      );
    });
  }

  it('accepts a declared second column for a kind that is not held to a count', async () => {
    const html = PASSING.replace('data-cmn-page="list"', 'data-cmn-page="board"').replace(
      '</h1>',
      '</h1><div data-cmn-page-column style="max-width: 200px"><p>A second column</p></div>'
    );
    const result = await inspect(html, 'desktop');
    assert.equal(result.kind, 'board');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });

  it('reads the kind passed in over the one the page declares', async () => {
    const result = await inspect(PASSING, 'desktop', {kind: 'list'});
    assert.equal(result.kind, 'list');
  });

  it('runs as a plain function inside the page', async () => {
    const {page, close} = await open(PASSING);
    try {
      const result = await page.evaluate(inspectScreen, {});
      assert.deepEqual(result.findings, []);
    } finally {
      await close();
    }
  });
});

describe('heading rhythm (C8) on a side-by-side heading column', () => {
  // The settings template: from md up the heading sits in a 280px left column beside its controls.
  const section = (heading, controls) => `
    <section class="setting" aria-label="${heading}">
      <div class="heading-column"><h2>${heading}</h2></div>
      <div class="controls">${controls}</div>
    </section>`;
  const TALL = Array.from({length: 6}, (_, i) => `<div class="control">Control ${i}</div>`).join(
    ''
  );
  const SHORT = '<div class="control">One control</div>';
  const STYLE = `<style>
    .setting { display: grid; grid-template-columns: 280px 1fr; gap: 40px; padding-bottom: 24px; }
    .control { height: 48px; border-bottom: 1px solid #7d8c93; }
  </style>`;
  const settings = (...sections) =>
    PASSING.replace('data-cmn-page="list"', 'data-cmn-page="settings"')
      .replace(
        /<form>[\s\S]*<\/section>\s*(?=<\/div>\s*<\/div>\s*<\/div>\s*<\/main>)/,
        sections.join('')
      )
      .replace('</head>', `${STYLE}</head>`);

  it('reads a settings page whose controls are taller than their heading column as composed', async () => {
    const html = settings(section('Appearance', TALL), section('About', SHORT));
    const result = await inspect(html, 'desktop');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });

  it('still holds a heading to the content it heads', async () => {
    // The same heading with its content stacked right under it: 24px above, 40px below.
    const html = settings(section('Appearance', TALL))
      .replace('.setting { display: grid;', '.setting { display: block;')
      .replace('.control {', 'h2 { margin-bottom: 40px; } .control {');
    const result = await inspect(html, 'desktop');
    assert.ok(
      result.findings.some(finding => finding.rule === 'C8'),
      formatScreen(result)
    );
  });
});

describe('visibility (vis) ignores the hidden content of a closed <details>', () => {
  // A closed details lays its rows out (a real rect) but hides them with content-visibility. With
  // the heading 44px under the summary, the hidden rows end a few px above it, so measuring them
  // reports a false C8 finding ("5px above < 40px below"); the real gap above is 44px.
  const ROWS = Array.from({length: 4}, (_, i) => `<li>Row ${i}</li>`).join('');
  const page = (open, gap) =>
    PASSING.replace(
      /<section>\s*<h2>Ticked[\s\S]*?<\/section>/,
      `<details${open ? ' open' : ''}><summary>More</summary><ul>${ROWS}</ul></details>
       <section><h2>Needs you</h2><div class="card"><div class="row"><span>Pick one</span></div></div></section>`
    ).replace(
      '</head>',
      `<style>details { margin: 0 0 ${gap}px; } ul { margin: 0; } h2 { margin: 0 0 40px; }</style></head>`
    );
  const c8 = result =>
    result.findings.filter(finding => finding.rule === 'C8' && /Needs you/.test(finding.message));

  it('does not measure a closed details as the element above a heading', async () => {
    const result = await inspect(page(false, 44), 'desktop');
    assert.deepEqual(c8(result), [], formatScreen(result));
  });

  it('still measures an open details', async () => {
    const result = await inspect(page(true, 4), 'desktop');
    assert.equal(c8(result).length, 1, formatScreen(result));
  });
});

describe('row actions (C9) count rows, not ancestors', () => {
  const card = buttons =>
    PASSING.replace(
      /<section>\s*<h2>Ticked[\s\S]*?<\/section>/,
      `<section><h2>Needs you</h2><div class="card"><div class="row"><span>Pick one</span></div>
        <div class="row">${buttons}</div></div></section>`
    );
  const BORDERED = ['Decide', 'Skip', 'Cancel goal']
    .map(
      label =>
        `<button style="border: 1px solid #7d8c93; padding: 8px 12px" type="button">${label}</button>`
    )
    .join('');

  it('does not read the actions of one card as an action repeated per row', async () => {
    const result = await inspect(card(BORDERED), 'desktop');
    assert.ok(!rulesOf(result).includes('C9'), formatScreen(result));
  });

  it('does not read three actions in one list item as three rows', async () => {
    const html = PASSING.replace(
      /<section>\s*<h2>Ticked[\s\S]*?<\/section>/,
      `<section><h2>Needs you</h2><ul style="margin: 0; padding: 0; list-style: none"><li>${BORDERED}</li></ul></section>`
    );
    const result = await inspect(html, 'desktop');
    assert.ok(!rulesOf(result).includes('C9'), formatScreen(result));
  });

  it('still reads a bordered text button on three list rows', async () => {
    const rows = Array.from(
      {length: 3},
      (_, i) =>
        `<li>Row ${i} <button style="border: 1px solid #7d8c93; padding: 8px 12px" type="button">Open</button></li>`
    ).join('');
    const html = PASSING.replace(
      /<section>\s*<h2>Ticked[\s\S]*?<\/section>/,
      `<section><h2>Rows</h2><ul style="margin: 0; padding: 0; list-style: none">${rows}</ul></section>`
    );
    const result = await inspect(html, 'desktop');
    assert.ok(
      result.findings.some(
        finding => finding.rule === 'C9' && finding.message.startsWith('3 bordered text buttons')
      ),
      formatScreen(result)
    );
  });

  it('counts a cmn-list-item-row as a row', async () => {
    const rows = Array.from(
      {length: 3},
      (_, i) =>
        `<cmn-list-item-row style="display: block">Row ${i} <button style="border: 1px solid #7d8c93; padding: 8px 12px" type="button">Open</button></cmn-list-item-row>`
    ).join('');
    const html = PASSING.replace(
      /<section>\s*<h2>Ticked[\s\S]*?<\/section>/,
      `<section><h2>Rows</h2><cmn-list-section>${rows}</cmn-list-section></section>`
    );
    const result = await inspect(html, 'desktop');
    assert.ok(rulesOf(result).includes('C9'), formatScreen(result));
  });
});

describe('the status kind, whose page is main itself', () => {
  for (const size of ['phone', 'desktop']) {
    it(`reads main as the status page and passes it, at ${size}`, async () => {
      const result = await inspect(STATUS, size);
      assert.equal(result.kind, 'status');
      assert.equal(result.template, true);
      assert.deepEqual(result.findings, [], formatScreen(result));
    });
  }

  it('refuses a second column on a status page', async () => {
    const html = STATUS.replace(
      '</main>',
      '<div data-cmn-page-column="rail"><p>Aside</p></div></main>'
    );
    const result = await inspect(html, 'desktop');
    assert.ok(
      result.findings.some(finding => finding.rule === 'C1'),
      formatScreen(result)
    );
  });

  it('still reports a main without the attribute as not built on a template', async () => {
    const result = await inspect(STATUS.replace(' data-cmn-page="status"', ''), 'desktop');
    assert.equal(result.template, false);
    assert.ok(result.findings.some(finding => finding.rule === 'C0'));
  });
});

describe('the chat kind, one conversation in a single main column (C1)', () => {
  const messages = result => result.findings.map(finding => `${finding.rule} ${finding.message}`);

  for (const size of ['phone', 'desktop']) {
    it(`accepts one main column holding the conversation, at ${size}`, async () => {
      const result = await inspect(CHAT, size);
      assert.equal(result.kind, 'chat');
      assert.equal(result.template, true);
      assert.deepEqual(result.findings, [], formatScreen(result));
    });
  }

  it('refuses a rail beside the conversation', async () => {
    const html = CHAT.replace(
      '</div>\n    </main>',
      '<div data-cmn-page-column="rail"><p>Sessions</p></div></div>\n    </main>'
    );
    assert.ok(html.includes('data-cmn-page-column="rail"'));
    const result = await inspect(html, 'desktop');
    assert.ok(
      messages(result).includes('C1 a chat page has 1 column(s); this one has 2'),
      messages(result).join('\n')
    );
  });

  it('refuses a second main column', async () => {
    const html = CHAT.replace(
      '</div>\n    </main>',
      '<div data-cmn-page-column><p>Sessions</p></div></div>\n    </main>'
    );
    const result = await inspect(html, 'desktop');
    assert.ok(
      messages(result).includes('C1 a chat page has 1 column(s); this one has 2'),
      messages(result).join('\n')
    );
  });
});

describe('the split kind and its pane (C1)', () => {
  const SPLIT = OVERVIEW.replace('data-cmn-page="overview"', 'data-cmn-page="split"').replace(
    'data-cmn-page-column="rail"',
    'data-cmn-page-column="pane"'
  );

  it('accepts the pane as the second column of a split page', async () => {
    const result = await inspect(SPLIT, 'desktop');
    assert.equal(result.kind, 'split');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });

  it('names a second column that is not the pane', async () => {
    const html = SPLIT.replace('data-cmn-page-column="pane"', 'data-cmn-page-column="aside"');
    const result = await inspect(html, 'desktop');
    assert.ok(
      result.findings
        .map(finding => `${finding.rule} ${finding.message}`)
        .includes('C1 a split page has the columns main, pane; this one has main, aside'),
      formatScreen(result)
    );
  });

  const PANE_OPEN = 'data-cmn-page-column="pane"';
  const CLOSE = '<button type="button" aria-label="Close details">Close</button>';

  it('accepts the close button in a full-width row at the head of the pane', async () => {
    const html = SPLIT.replace(
      PANE_OPEN + '>',
      `${PANE_OPEN} style="display:flex;flex-direction:column"><div style="display:flex;justify-content:flex-end">${CLOSE}</div>`
    );
    assert.ok(html.includes('justify-content:flex-end'));
    const result = await inspect(html, 'desktop');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });

  it('names a close button that sits off the pane column as its own child', async () => {
    const html = SPLIT.replace(
      PANE_OPEN + '>',
      `${PANE_OPEN} style="display:flex;flex-direction:column">${CLOSE.replace('<button ', '<button style="align-self:flex-end" ')}`
    );
    const result = await inspect(html, 'desktop');
    assert.ok(
      result.findings.some(
        finding => finding.rule === 'C1' && finding.message.includes('vs its column')
      ),
      formatScreen(result)
    );
  });

  it('accepts a split page with no pane, as below 1280px', async () => {
    const html = SPLIT.replace(
      /<div data-cmn-page-column="pane">[\s\S]*?<\/section>\s*<\/div>/,
      ''
    );
    assert.ok(!html.includes('data-cmn-page-column="pane"'));
    const result = await inspect(html, 'phone');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });
});

describe('the overview kind and its rail (C1)', () => {
  const messages = result => result.findings.map(finding => `${finding.rule} ${finding.message}`);

  for (const size of ['phone', 'desktop']) {
    it(`accepts the rail beside the main column as the overview's second column, at ${size}`, async () => {
      const result = await inspect(OVERVIEW, size);
      assert.equal(result.kind, 'overview');
      assert.deepEqual(result.findings, [], formatScreen(result));
    });
  }

  it('lays the rail beside the main column at 1280 and under it on the phone', async () => {
    for (const [size, beside] of [
      ['desktop', true],
      ['phone', false],
    ]) {
      const {page, close} = await open(OVERVIEW, size);
      try {
        const [main, rail] = await page
          .locator('[data-cmn-page-column]')
          .evaluateAll(columns => columns.map(column => column.getBoundingClientRect().toJSON()));
        assert.equal(rail.left > main.right, beside, size);
        assert.equal(rail.left === main.left, !beside, size);
      } finally {
        await close();
      }
    }
  });

  it('reads the same rail as a stray second column on a single-column kind', async () => {
    const html = OVERVIEW.replace('data-cmn-page="overview"', 'data-cmn-page="detail"');
    const result = await inspect(html, 'desktop');
    assert.ok(
      messages(result).includes('C1 a detail page has 1 column(s); this one has 2'),
      messages(result).join('\n')
    );
  });

  it('accepts an overview without a rail, its main column the frame wide', async () => {
    const html = OVERVIEW.replace(
      /<div data-cmn-page-column="rail">[\s\S]*?<\/section>\s*<\/div>/,
      ''
    );
    assert.ok(!html.includes('data-cmn-page-column="rail"'));
    const result = await inspect(html, 'desktop');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });

  for (const [where, column] of [
    ['rail', '<div data-cmn-page-column="rail">'],
    ['main column', '<div data-cmn-page-column>'],
  ]) {
    it(`refuses a block in the ${where} that starts off its column`, async () => {
      const html = OVERVIEW.replace(
        column,
        `${column}<p style="margin-left: 24px">Indented on its own</p>`
      );
      const result = await inspect(html, 'desktop');
      assert.deepEqual(
        result.findings.map(finding => finding.rule),
        ['C1'],
        formatScreen(result)
      );
      assert.match(result.findings[0].message, /vs its column/);
    });
  }

  it('refuses a third column', async () => {
    const html = OVERVIEW.replace(
      '<div class="columns">',
      '<div class="columns"><div data-cmn-page-column="aside"><p>A third column</p></div>'
    );
    const result = await inspect(html, 'desktop');
    assert.ok(
      messages(result).includes('C1 an overview page has 2 column(s); this one has 3'),
      messages(result).join('\n')
    );
  });

  it('refuses a second column the kind does not name', async () => {
    const html = OVERVIEW.replace('data-cmn-page-column="rail"', 'data-cmn-page-column="aside"');
    const result = await inspect(html, 'desktop');
    assert.ok(
      messages(result).includes(
        'C1 an overview page has the columns main, rail; this one has main, aside'
      ),
      messages(result).join('\n')
    );
  });

  it('refuses a rail with no main column', async () => {
    const html = OVERVIEW.replace(
      '<div data-cmn-page-column>',
      '<div data-cmn-page-column="rail">'
    );
    const result = await inspect(html, 'desktop');
    assert.ok(
      messages(result).includes(
        'C1 an overview page has the columns main, rail; this one has rail, rail'
      ),
      messages(result).join('\n')
    );
  });

  it('measures stacked surfaces within a column, past a rail surface that sits between them', async () => {
    // The main column's list card 2px under the stat grid, with no heading between them; sorted
    // by top, the rail's first card falls between the two.
    const html = OVERVIEW.replace('<h2>Due today · 2</h2>', '').replace(
      '<div data-cmn-page-column>',
      '<div data-cmn-page-column style="gap: 2px">'
    );
    const result = await inspect(html, 'desktop');
    assert.deepEqual(
      result.findings.map(finding => finding.rule),
      ['C3'],
      formatScreen(result)
    );
    assert.match(result.findings[0].message, /^2px between div\.stat .* and div\.card/);
  });
});

describe('checkScreen settling', () => {
  it('judges the page after its skeleton is gone, not the loading state', async () => {
    const loading = PASSING.replace(
      '<main>',
      `<main><div class="cmn-skel" style="height:40px;border:1px solid #7d8c93"></div>`
    ).replace(
      '</body>',
      `<script>
          const skel = document.querySelector('.cmn-skel');
          skel.setAttribute('aria-busy', 'true');
          setTimeout(() => skel.remove(), ${SKELETON_MS});
        </script></body>`
    );
    const result = await inspect(loading, 'desktop');
    assert.deepEqual(result.findings, [], formatScreen(result));
  });

  it('formats one line per finding under a header naming the screen', async () => {
    const result = await inspect(FAILING, 'desktop', {ignore: ALL_RULES.filter(id => id !== 'C5')});
    const lines = formatScreen(result).split('\n');
    assert.match(lines[0], /\[no template\]: 1 composition finding\(s\)$/);
    assert.match(lines[1], /^ {2}C5 stretched-input: input 900px wide/);
  });
});

describe('lifekit-chrome-check screen', () => {
  const run = (...args) =>
    spawnSync(process.execPath, [BIN, 'screen', ...args], {cwd: ROOT, encoding: 'utf8'});
  const url = name => new URL(name, FIXTURES).href;

  it('exits 1 and lists the findings for a failing screen', () => {
    const result = run('--viewport', 'desktop', url('failing.html'));
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, /\[desktop\] \[no template\]: \d+ composition finding\(s\)/);
    assert.match(result.stderr, /C2 title-clearance/);
  });

  it('exits 0 for a clean screen at both sizes', () => {
    const result = run(url('passing.html'));
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[phone\] \[list template\]: 0 composition finding/);
    assert.match(result.stdout, /\[desktop\] \[list template\]: 0 composition finding/);
  });

  it('exits 2 on misuse', () => {
    assert.equal(run().status, 2);
    assert.equal(run('--ignore', 'C99', url('passing.html')).status, 2);
  });

  it('parses sizes, the colour scheme and the rules to skip', () => {
    const options = parseScreenArgs([
      '--viewport',
      'phone',
      '--color-scheme',
      'dark',
      '--ignore',
      'C6, C9',
      '--settle-timeout',
      '5000',
      'http://a',
    ]);
    assert.deepEqual(options.viewports, ['phone']);
    assert.equal(options.colorScheme, 'dark');
    assert.deepEqual(options.ignore, ['C6', 'C9']);
    assert.equal(options.timeout, 5000);
    assert.throws(() => parseScreenArgs(['--color-scheme', 'sepia', 'http://a']), /light or dark/);
    assert.throws(() => parseScreenArgs(['--settle-timeout', '0', 'http://a']), /positive/);
    assert.throws(() => parseScreenArgs([]), /at least one URL/);
    assert.deepEqual(parseScreenArgs(['-h']), {help: true});
  });
});
