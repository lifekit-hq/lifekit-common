import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, relative, sep} from 'node:path';
import {test} from 'node:test';

import templateParser from '@angular-eslint/template-parser';
import {Linter, RuleTester} from 'eslint';
import tsEslint from 'typescript-eslint';

import lifekit from '../eslint/lifekit-plugin.mjs';

/** A linted file's name under `dir`, with forward slashes on Windows too. */
const nameIn = (dir, file) => relative(dir, file).split(sep).join('/');

const template = new RuleTester({languageOptions: {parser: templateParser}});
const script = new RuleTester();
const component = new RuleTester({languageOptions: {parser: tsEslint.parser}});

test('no-raw-controls flags raw controls where a cmn-* exists (guardrails X1)', () => {
  template.run('no-raw-controls', lifekit.rules['no-raw-controls'], {
    valid: [
      {code: '<cmn-button>Save</cmn-button>', filename: 'a.html'},
      {code: '<cmn-input formControlName="email" />', filename: 'a.html'},
      {code: '<input type="hidden" name="csrf" />', filename: 'a.html'},
      {code: '<input type="file" />', filename: 'a.html'},
      {code: '<input type="date" />', filename: 'a.html'},
    ],
    invalid: [
      {
        code: '<button type="button">Save</button>',
        filename: 'a.html',
        errors: [{messageId: 'raw'}],
      },
      {code: '<input />', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {code: '<input [type]="kind" />', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {code: '<input type="checkbox" />', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {code: '<input type="search" />', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {code: '<select></select>', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {code: '<textarea></textarea>', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {code: '<table></table>', filename: 'a.html', errors: [{messageId: 'raw'}]},
      {
        code: '@if (open) { <BUTTON type="button">Go</BUTTON> }',
        filename: 'a.html',
        errors: [{messageId: 'raw'}],
      },
    ],
  });
});

test('no-local-currency-format flags local currency formatting (guardrails $1)', () => {
  script.run('no-local-currency-format', lifekit.rules['no-local-currency-format'], {
    valid: [
      "new Intl.NumberFormat('en-IE').format(5);",
      "new Intl.NumberFormat('en-IE', {style: 'percent'}).format(0.5);",
      "formatMoney(5, 'EUR');",
      "(5).toLocaleString('en-IE');",
    ],
    invalid: [
      {
        code: "new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(5);",
        errors: [{messageId: 'local'}],
      },
      {
        code: "Intl.NumberFormat(locale, {'style': 'currency', currency}).format(5);",
        errors: [{messageId: 'local'}],
      },
      {
        code: "amount.toLocaleString('en-IE', {style: 'currency', currency: 'EUR'});",
        errors: [{messageId: 'local'}],
      },
    ],
  });
  template.run('no-local-currency-format', lifekit.rules['no-local-currency-format'], {
    valid: [{code: "{{ amount | cmnMoney: 'EUR' }}", filename: 'a.html'}],
    invalid: [
      {code: "{{ amount | currency: 'EUR' }}", filename: 'a.html', errors: [{messageId: 'local'}]},
    ],
  });
});

/** Lints with the whole plugin on, as a consumer would, so disable directives resolve. */
function lint(code, filename, extraRules = {}) {
  const rules = {
    ...extraRules,
    'lifekit/no-raw-controls': 'warn',
    'lifekit/no-local-currency-format': 'warn',
    'lifekit/require-disable-reason': 'warn',
  };
  const config = [
    {linterOptions: {reportUnusedDisableDirectives: 'off'}},
    {files: ['**/*.ts'], plugins: {lifekit}, rules},
    {files: ['**/*.html'], plugins: {lifekit}, languageOptions: {parser: templateParser}, rules},
  ];
  return new Linter().verify(code, config, filename).map(message => message.ruleId);
}

test('require-disable-reason asks for a reason when a lifekit rule is disabled', () => {
  assert.deepEqual(
    lint(
      '<!-- eslint-disable-next-line lifekit/no-raw-controls -- a third-party widget needs it -->\n<input />',
      'a.html'
    ),
    []
  );
  assert.deepEqual(
    lint('<!-- eslint-disable-next-line lifekit/no-raw-controls -->\n<input />', 'a.html'),
    ['lifekit/require-disable-reason']
  );
  assert.deepEqual(
    lint(
      "// eslint-disable-next-line lifekit/no-local-currency-format -- a CSV export, not display\nnew Intl.NumberFormat('en', {style: 'currency', currency: 'EUR'});",
      'a.ts'
    ),
    []
  );
  assert.deepEqual(
    lint(
      "/* eslint-disable lifekit/no-local-currency-format */\nnew Intl.NumberFormat('en', {style: 'currency', currency: 'EUR'});",
      'a.ts'
    ),
    ['lifekit/require-disable-reason']
  );
  // Every disable needs a reason, not only a lifekit rule's.
  assert.deepEqual(lint('<!-- eslint-disable-next-line no-console -->\n<p></p>', 'a.html'), [
    'lifekit/require-disable-reason',
  ]);
  assert.deepEqual(
    lint('<!-- eslint-disable-next-line no-console -- logs a debug line -->\n<p></p>', 'a.html'),
    []
  );
  assert.deepEqual(lint('// eslint-disable-next-line no-debugger\ndebugger;', 'a.ts'), [
    'lifekit/require-disable-reason',
  ]);
});

test('the preset sets the lifekit rules to error for apps and turns them off for the library', async () => {
  const {createEslintConfig} = await import('../eslint/index.mjs');
  const severity = (configs, rule) =>
    configs.reduce((level, config) => config.rules?.[rule] ?? level, undefined);
  const rules = {
    'lifekit/no-raw-controls': 'error',
    'lifekit/no-local-currency-format': 'error',
    'lifekit/require-disable-reason': 'error',
    'lifekit/no-restricted-classes': 'error',
    'lifekit/page-root': 'error',
  };

  const app = createEslintConfig({selectorPrefix: 'app'});
  const library = createEslintConfig({selectorPrefix: 'cmn', consumerGuardrails: false});

  for (const [rule, level] of Object.entries(rules)) {
    assert.equal(severity(app, rule), level, rule);
    assert.equal(severity(library, rule), 'off', rule);
  }
  assert.equal(severity(library, '@angular-eslint/template/no-inline-styles'), 'off');
  const options = app.find(config => config.rules?.['@angular-eslint/template/no-inline-styles']);
  assert.deepEqual(options.rules['@angular-eslint/template/no-inline-styles'], [
    'error',
    {allowNgStyle: 'dynamic', allowBindToStyle: 'dynamic'},
  ]);
  for (const config of [app, library]) {
    assert.equal(
      config.find(c => c.linterOptions)?.linterOptions.reportUnusedDisableDirectives,
      'error'
    );
  }
  const custom = createEslintConfig({selectorPrefix: 'app', ignores: ['src/generated/**']});
  const {ESLint} = await import('eslint');
  const eslint = new ESLint({overrideConfigFile: true, overrideConfig: custom});
  for (const file of ['dist/a.ts', 'coverage/a.ts', '.angular/a.ts', 'src/generated/a.ts']) {
    assert.equal(await eslint.isPathIgnored(file), true, file);
  }
  for (const file of ['src/app/a.ts', 'src/app/a.html']) {
    assert.equal(await eslint.isPathIgnored(file), false, file);
  }
});

test('no-restricted-classes flags raw px and important classes in templates', () => {
  template.run('no-restricted-classes', lifekit.rules['no-restricted-classes'], {
    valid: [
      {code: '<div class="flex p-cmn-4 text-cmn-sm md:gap-cmn-2"></div>', filename: 'a.html'},
      {code: '<div class="w-[calc(100%-var(--cmn-gap))] top-px"></div>', filename: 'a.html'},
      {code: '<div class="w-[20rem] grid-cols-[1fr_auto]"></div>', filename: 'a.html'},
      {
        code: '<div [class.flex]="on" [class]="open ? \'block\' : \'hidden\'"></div>',
        filename: 'a.html',
      },
      {code: '<div [ngClass]="{\'p-cmn-2\': dense}"></div>', filename: 'a.html'},
      {
        code: '<div [class]="computed()" [style.width.px]="column.width"></div>',
        filename: 'a.html',
      },
      {code: '<p>w-[12px] !p-2 as text</p>', filename: 'a.html'},
      {code: '<div class="flex {{ extra }} p-cmn-4"></div>', filename: 'a.html'},
    ],
    invalid: [
      {
        code: '<div class="flex w-[12px]"></div>',
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {
        code: '<div class="text-[13.5px]"></div>',
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {
        code: '<div class="md:grid-cols-[1fr_200px]"></div>',
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {code: '<div class="!p-2"></div>', filename: 'a.html', errors: [{messageId: 'important'}]},
      {
        code: '<div class="flex !p-2 {{ extra }}"></div>',
        filename: 'a.html',
        errors: [{messageId: 'important'}],
      },
      {
        code: '<div class="{{ extra }} w-[12px]"></div>',
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {code: '<div class="md:!p-2"></div>', filename: 'a.html', errors: [{messageId: 'important'}]},
      {code: '<div class="p-2!"></div>', filename: 'a.html', errors: [{messageId: 'important'}]},
      {
        code: '<div class="!p-2 w-[3px]"></div>',
        filename: 'a.html',
        errors: [{messageId: 'important'}, {messageId: 'rawPx'}],
      },
      {
        code: '<div [class.!p-2]="on"></div>',
        filename: 'a.html',
        errors: [{messageId: 'important'}],
      },
      {
        code: '<div [class.w-[3px]]="on"></div>',
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {
        code: "<div [class]=\"open ? 'h-[40px]' : 'hidden'\"></div>",
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {
        code: '<div [ngClass]="{\'!m-0\': flat}"></div>',
        filename: 'a.html',
        errors: [{messageId: 'important'}],
      },
      {
        code: '@if (open) { <span class="p-[3px]"></span> }',
        filename: 'a.html',
        errors: [{messageId: 'rawPx'}],
      },
      {
        code: '<div *ngIf="open" class="!p-2"></div>',
        filename: 'a.html',
        errors: [{messageId: 'important'}],
      },
    ],
  });
});

test('the preset fails a reasonless disable, a raw px class and an inline style', async () => {
  const {ESLint} = await import('eslint');
  const {createEslintConfig} = await import('../eslint/index.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'strict-preset-'));
  try {
    writeFileSync(
      join(dir, 'tsconfig.json'),
      '{"compilerOptions":{"experimentalDecorators":true}}'
    );
    const component = template =>
      `@Component({selector: 'app-x', template: \`${template}\`})\nexport class X {}\n`;
    const files = {
      'clean.component.ts': component('<span class="p-cmn-2" [style.width.px]="width"></span>'),
      'disable.component.ts': `// eslint-disable-next-line no-console\nconsole.log(1);\n`,
      'unused.component.ts': `// eslint-disable-next-line no-console -- not needed here\nexport const a = 1;\n`,
      'px.component.ts': component('<span class="w-[12px]"></span>'),
      'inline.component.ts': component('<span style="color: red"></span>'),
      'html.component.html': '<span style="color: red" class="!p-2"></span>\n',
    };
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    const eslint = new ESLint({
      cwd: dir,
      overrideConfigFile: true,
      overrideConfig: createEslintConfig({selectorPrefix: 'app', tsconfigRootDir: dir}),
    });
    const results = await eslint.lintFiles(Object.keys(files));
    const found = Object.fromEntries(
      results.map(result => [
        nameIn(dir, result.filePath),
        result.messages
          .filter(
            m =>
              /^(lifekit\/|@angular-eslint\/template\/no-inline-styles$)/.test(m.ruleId ?? '') ||
              /unused eslint-disable/i.test(m.message)
          )
          .map(m => `${m.ruleId ?? 'unused-disable'}:${m.severity}`),
      ])
    );
    assert.deepEqual(found, {
      'clean.component.ts': [],
      'disable.component.ts': ['lifekit/require-disable-reason:2'],
      'unused.component.ts': ['unused-disable:2'],
      'px.component.ts': ['lifekit/no-restricted-classes:2'],
      'inline.component.ts': ['@angular-eslint/template/no-inline-styles:2'],
      'html.component.html': [
        '@angular-eslint/template/no-inline-styles:2',
        'lifekit/no-restricted-classes:2',
      ],
    });
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

const page = lifekit.rules['page-root'];

test('page-root requires a routed page to be rooted on cmn-page (template)', () => {
  template.run('page-root', page, {
    valid: [
      {code: '<cmn-page kind="list"><cmn-button>Go</cmn-button></cmn-page>', filename: 'a.html'},
      {code: '<cmn-page />', filename: 'a.html'},
      {
        // Whitespace, @let, ng-template declarations and comments render nothing at the root.
        code: '<!-- the page -->\n@let name = user().name;\n<ng-template #row let-r>{{ r }}</ng-template>\n<cmn-page>{{ name }}</cmn-page>\n',
        filename: 'a.html',
      },
      {
        // Control flow and layout belong inside the page, not around it.
        code: '<cmn-page>@if (open) { <div class="flex gap-2 p-4 w-full"></div> }</cmn-page>',
        filename: 'a.html',
      },
      {
        // Spacing on a child of the page is the page's content, not the page.
        code: '<cmn-page><section class="p-4 mx-auto max-w-[640px]"></section></cmn-page>',
        filename: 'a.html',
      },
      {code: '<cmn-page class="block" style="display: block"></cmn-page>', filename: 'a.html'},
      {
        // A library page built on the template is a page root: an app's wrapper component roots on it.
        code: '<cmn-more-page [items]="items" [account]="account()" (itemSelect)="onSelect($event)" />',
        filename: 'a.html',
      },
      {
        // The shell-less status screens are the `status` page kind: signed-out and no-access root on them.
        code: '<cmn-status-page preset="signed-out" (action)="signIn()" (secondaryAction)="home()" />',
        filename: 'a.html',
      },
      {
        code: '<cmn-auth-page title="Sign in"><cmn-button>Continue</cmn-button></cmn-auth-page>',
        filename: 'a.html',
      },
    ],
    invalid: [
      {code: '<div></div>', filename: 'a.html', errors: [{messageId: 'missing'}]},
      {
        code: '<div class="p-4"><cmn-page /></div>',
        filename: 'a.html',
        errors: [{messageId: 'missing'}],
      },
      {
        code: '<div class="p-4"><cmn-more-page /></div>',
        filename: 'a.html',
        errors: [{messageId: 'missing'}],
      },
      {
        code: '<div class="p-4"><cmn-status-page preset="no-access" /></div>',
        filename: 'a.html',
        errors: [{messageId: 'missing'}],
      },
      {
        code: '<cmn-status-page preset="no-access" class="px-4" />',
        filename: 'a.html',
        errors: [{messageId: 'spacing', data: {owner: '<cmn-status-page>', found: 'px-4'}}],
      },
      {
        code: '<cmn-more-page /><cmn-alert />',
        filename: 'a.html',
        errors: [{messageId: 'outside', data: {found: '<cmn-alert>'}}],
      },
      {code: '', filename: 'a.html', errors: [{messageId: 'missing'}]},
      {code: 'Hello {{ name }}', filename: 'a.html', errors: [{messageId: 'missing'}]},
      {
        code: '@if (ready) { <cmn-page /> }',
        filename: 'a.html',
        errors: [{messageId: 'missing'}],
      },
      {
        code: '<cmn-page /><cmn-alert />',
        filename: 'a.html',
        errors: [{messageId: 'outside', data: {found: '<cmn-alert>'}}],
      },
      {
        code: '<cmn-page />\n<p>Footer</p>\nstray',
        filename: 'a.html',
        errors: [{messageId: 'outside'}, {messageId: 'outside'}],
      },
    ],
  });
});

test('page-root flags spacing the page sets on cmn-page (template)', () => {
  const spacing = (code, ...found) => ({
    code,
    filename: 'a.html',
    errors: found.map(token => ({messageId: 'spacing', data: {owner: '<cmn-page>', found: token}})),
  });
  template.run('page-root', page, {
    valid: [],
    invalid: [
      spacing('<cmn-page class="p-4"></cmn-page>', 'p-4'),
      {
        code: '<cmn-more-page class="px-4" />',
        filename: 'a.html',
        errors: [{messageId: 'spacing', data: {owner: '<cmn-more-page>', found: 'px-4'}}],
      },
      spacing('<cmn-page class="block px-cmn-page-gutter"></cmn-page>', 'px-cmn-page-gutter'),
      spacing('<cmn-page class="md:pt-6 -mt-2"></cmn-page>', 'md:pt-6', '-mt-2'),
      spacing('<cmn-page class="!mx-auto max-w-[640px]"></cmn-page>', '!mx-auto', 'max-w-[640px]'),
      spacing(
        '<cmn-page class="has-[cmn-page-scroll]:w-full"></cmn-page>',
        'has-[cmn-page-scroll]:w-full'
      ),
      spacing('<cmn-page class="size-full min-w-0"></cmn-page>', 'size-full', 'min-w-0'),
      spacing('<cmn-page style="padding: 16px; display: block"></cmn-page>', 'padding'),
      spacing(
        '<cmn-page style="margin-inline: auto; max-width: 40rem"></cmn-page>',
        'margin-inline',
        'max-width'
      ),
      spacing('<cmn-page [class.p-4]="dense()"></cmn-page>', 'p-4'),
      spacing('<cmn-page [style.padding.px]="gutter()"></cmn-page>', 'padding'),
      spacing('<cmn-page [style.width]="width()"></cmn-page>', 'width'),
    ],
  });
});

test('page-root flags spacing on the page host (class metadata)', () => {
  const host = (decorator, ...found) => ({
    code: `@Component({selector: 'app-x-page', ${decorator}})\nexport class XPage {}`,
    errors: found.map(name => ({
      messageId: 'spacing',
      data: {owner: 'The page host', found: name},
    })),
  });
  component.run('page-root', page, {
    valid: [
      "@Component({selector: 'app-x-page', template: '<cmn-page />'})\nexport class XPage {}",
      "@Component({selector: 'app-x-page', host: {class: 'block', '[attr.data-x]': 'x()'}})\nexport class XPage {}",
      "@Component({selector: 'app-x-page', host: {class: 'flex gap-2 min-h-0'}})\nexport class XPage {}",
      // Spacing of an inner element or a different selector is the page's content.
      "@Component({selector: 'app-x-page', styles: ['.row { padding: 8px } :host(.x) .row { margin: 1px }']})\nexport class XPage {}",
      "@Component({selector: 'app-x-page', styles: [':host { display: block; color: red }']})\nexport class XPage {}",
      // A host binding that is not spacing is the page's own business.
      "@Component({selector: 'x'})\nexport class XPage { @HostBinding('class.is-open') open = true; }",
    ],
    invalid: [
      host("host: {class: 'block p-4'}", 'p-4'),
      host("host: {class: 'block md:px-6 mx-auto'}", 'md:px-6', 'mx-auto'),
      host("host: {style: 'padding: 16px; display: block'}", 'padding'),
      host("host: {'[class.p-4]': 'dense()'}", 'p-4'),
      host("host: {'[style.padding.px]': 'gutter()'}", 'padding'),
      host("host: {'[style.max-width]': '\"40rem\"'}", 'max-width'),
      host("styles: [':host { display: block; padding: 16px }']", 'padding'),
      host('styles: `:host { margin-block: 8px; width: 100% }`', 'margin-block', 'width'),
      host("styles: ['@media (min-width: 600px) { :host { padding: 24px } }']", 'padding'),
      host("styles: ['cmn-page { padding: 16px }']", 'padding'),
      host("styles: [':host(.dense), .other { padding: 0 }']", 'padding'),
      {
        code: "@Component({selector: 'x'})\nexport class XPage { @HostBinding('class.px-4') pad = true; }",
        errors: [{messageId: 'spacing', data: {owner: 'The page host', found: 'px-4'}}],
      },
      {
        code: "@Component({selector: 'x'})\nexport class XPage { @HostBinding('style.padding') get pad() { return '1rem'; } }",
        errors: [{messageId: 'spacing', data: {owner: 'The page host', found: 'padding'}}],
      },
    ],
  });
});

test('page-root reads the stylesheet a page links', () => {
  const dir = mkdtempSync(join(tmpdir(), 'page-root-'));
  try {
    mkdirSync(join(dir, 'ok'));
    writeFileSync(
      join(dir, 'padded.css'),
      '/* the host */\n:host {\n  display: block;\n  padding: 16px;\n}\n'
    );
    writeFileSync(
      join(dir, 'plain.scss'),
      ':host {\n  display: block;\n}\n// .row { padding: 1px }\n.row { padding: 8px }\n'
    );
    const filename = join(dir, 'x.page.ts');
    const source = urls => `@Component({selector: 'x', ${urls}})\nexport class XPage {}`;
    component.run('page-root', page, {
      valid: [
        {code: source("styleUrl: './plain.scss'"), filename},
        {code: source("styleUrls: ['./plain.scss', './missing.css']"), filename},
      ],
      invalid: [
        {
          code: source("styleUrl: './padded.css'"),
          filename,
          errors: [
            {
              messageId: 'spacing',
              data: {owner: 'The page host', found: 'padding in ./padded.css'},
            },
          ],
        },
        {
          code: source("styleUrls: ['./plain.scss', './padded.css']"),
          filename,
          errors: [{messageId: 'spacing'}],
        },
      ],
    });
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('require-disable-reason covers page-root', () => {
  assert.deepEqual(
    lint(
      '<!-- eslint-disable-next-line lifekit/page-root -- an auth screen has no page frame -->\n<div></div>',
      'a.html',
      {'lifekit/page-root': 'warn'}
    ),
    []
  );
  assert.deepEqual(
    lint('<!-- eslint-disable-next-line lifekit/page-root -->\n<div></div>', 'a.html'),
    ['lifekit/require-disable-reason']
  );
});

test('the preset applies page-root to page files and their inline templates only', async () => {
  const {ESLint} = await import('eslint');
  const {createEslintConfig} = await import('../eslint/index.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'page-root-preset-'));
  try {
    writeFileSync(
      join(dir, 'tsconfig.json'),
      '{"compilerOptions":{"experimentalDecorators":true}}'
    );
    const component = (template, extra = '') =>
      `@Component({selector: 'app-x', template: \`${template}\`${extra}})\nexport class X {}\n`;
    const files = {
      'a/x.page.ts': component('<div></div>', ", host: {class: 'p-4'}"),
      'a/pages/y/y.component.ts': component('<cmn-page class="p-4"></cmn-page>'),
      'a/ok.page.ts': component('<cmn-page></cmn-page>'),
      'a/shell.component.ts': component('<div></div>', ", host: {class: 'p-4'}"),
      'a/x.page.spec.ts': component('<div></div>'),
      'a/accounts/accounts-page.component.ts': component('<div></div>'),
      'a/accounts/accounts-page.component.html': '<div></div>\n',
      'a/accounts/accounts-page.component.spec.ts': component('<div></div>'),
    };
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(join(dir, name, '..'), {recursive: true});
      writeFileSync(join(dir, name), text);
    }
    const eslint = new ESLint({
      cwd: dir,
      overrideConfigFile: true,
      overrideConfig: createEslintConfig({selectorPrefix: 'app', tsconfigRootDir: dir}),
    });
    const results = await eslint.lintFiles(Object.keys(files));
    const pageRules = Object.fromEntries(
      results.map(result => [
        nameIn(dir, result.filePath),
        result.messages.filter(m => m.ruleId === 'lifekit/page-root').map(m => m.messageId),
      ])
    );
    assert.deepEqual(pageRules, {
      'a/x.page.ts': ['spacing', 'missing'],
      'a/pages/y/y.component.ts': ['spacing'],
      'a/ok.page.ts': [],
      'a/shell.component.ts': [],
      'a/x.page.spec.ts': [],
      'a/accounts/accounts-page.component.ts': ['missing'],
      'a/accounts/accounts-page.component.html': ['missing'],
      'a/accounts/accounts-page.component.spec.ts': [],
    });
    assert.ok(
      results.every(result =>
        result.messages.filter(m => m.ruleId === 'lifekit/page-root').every(m => m.severity === 2)
      ),
      'an error since 5.0'
    );
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('naming-convention accepts API field names in object literals and Lit statics', async () => {
  const {ESLint} = await import('eslint');
  const {createEslintConfig} = await import('../eslint/index.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'naming-preset-'));
  try {
    writeFileSync(join(dir, 'tsconfig.json'), '{"compilerOptions":{}}');
    const files = {
      'api.ts': [
        "export const body = {access_token: 'a', PushManager: 1, plainField: 2, MAX_RETRIES: 3};",
        'export class El {',
        '  public static styles = 1;',
        '  public static properties = 2;',
        '}',
        '',
      ].join('\n'),
      'bad.ts': "export const body = {'x-y': 1, mixed_Case: 2};\n",
    };
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    const eslint = new ESLint({
      cwd: dir,
      overrideConfigFile: true,
      overrideConfig: createEslintConfig({selectorPrefix: 'app', tsconfigRootDir: dir}),
    });
    const results = await eslint.lintFiles(Object.keys(files));
    const naming = Object.fromEntries(
      results.map(result => [
        nameIn(dir, result.filePath),
        result.messages
          .filter(m => m.ruleId === '@typescript-eslint/naming-convention')
          .map(m => m.line),
      ])
    );
    assert.deepEqual(naming, {'api.ts': [], 'bad.ts': [1]});
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});
