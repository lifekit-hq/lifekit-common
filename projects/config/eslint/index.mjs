import {createRequire} from 'node:module';
import eslint from '@eslint/js';
import tsEslint from 'typescript-eslint';
import angular from 'angular-eslint';
import {defineConfig} from 'eslint/config';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginPrettier from 'eslint-plugin-prettier/recommended';

import simpleImportSort from 'eslint-plugin-simple-import-sort';
import importX from 'eslint-plugin-import-x';
import unusedImports from 'eslint-plugin-unused-imports';

import rxjs from '@smarttools/eslint-plugin-rxjs';

import prettier from 'eslint-plugin-prettier';

import lifekit from './lifekit-plugin.mjs';

const require = createRequire(import.meta.url);
const noUnsanitized = require('eslint-plugin-no-unsanitized');

const DEFAULT_IGNORES = ['.angular/**', 'coverage/**', 'dist/**', 'codegen.ts'];

// import-x resolves only the extensions it is told about, and its default is JavaScript. Without
// these, `./x` in a `.ts` file does not resolve, so `import-x/no-cycle` silently checks nothing.
const TS_IMPORT_EXTENSIONS = ['.ts', '.js', '.mjs', '.cjs'];

// `no-inline-styles` accepts `'dynamic'` (allow a style bound to a run-time value, report a constant
// one) from angular-eslint 22.4. An older angular-eslint rejects the value and `ng lint` does not
// start, so there the preset allows every binding and reports only the `style="..."` attribute.
const inlineStyleSchema =
  angular.templatePlugin.rules['no-inline-styles'].meta.schema[0].properties.allowNgStyle;
const INLINE_STYLE_BINDINGS = inlineStyleSchema.oneOf?.some(option =>
  option.enum?.includes('dynamic')
)
  ? 'dynamic'
  : true;

// The guardrail rules point apps at the library; the library is where the raw controls and the
// money formatter live, so it lints itself with `consumerGuardrails: false`.
const LIFEKIT_RULES_OFF = {
  files: ['**/*.ts', '**/*.html'],
  rules: {
    'lifekit/no-raw-controls': 'off',
    'lifekit/no-local-currency-format': 'off',
    'lifekit/require-disable-reason': 'off',
    'lifekit/page-root': 'off',
    'lifekit/no-restricted-classes': 'off',
    '@angular-eslint/template/no-inline-styles': 'off',
  },
};

// A lint rule sees one file, not the route table, so a routed page is recognised by where it lives:
// `*.page.ts` (basket) or a `pages/` folder (finance-sentry, dashboard). Inline templates reach the
// template rules as virtual `<file>.ts/<n>_inline-template-<n>.component.html` files.
// `*-page.component.*` is the third naming (lifekit-dashboard, devclaw, backstage).
const PAGE_ROOT_TEMPLATES = [
  '**/*.page.html',
  '**/*.page.ts/*.html',
  '**/*-page.component.html',
  '**/*-page.component.ts/*.html',
  '**/pages/**/*.html',
];
const PAGE_ROOT_SCRIPTS = ['**/*.page.ts', '**/*-page.component.ts', '**/pages/**/*.ts'];
const PAGE_ROOT_IGNORES = [
  '**/*.spec.ts',
  '**/*.spec.ts/*.html',
  '**/*.stories.ts',
  '**/*.stories.ts/*.html',
];

export function createEslintConfig({
  selectorPrefix,
  componentSelectorStyle = 'kebab-case',
  directiveSelectorStyle = 'camelCase',
  ignores = [],
  extraConfigs = [],
  tsconfigRootDir = process.cwd(),
  consumerGuardrails = true,
} = {}) {
  if (!selectorPrefix) {
    throw new Error('createEslintConfig: `selectorPrefix` is required');
  }

  return defineConfig(
    {
      ignores: [...DEFAULT_IGNORES, ...ignores],
    },
    {
      // A disable that no longer suppresses anything hides the next real finding; remove it.
      linterOptions: {reportUnusedDisableDirectives: 'error'},
    },
    {
      files: ['**/*.ts'],
      languageOptions: {
        parserOptions: {
          projectService: true,
          // Pin the root so the multi-project `ng lint` run doesn't hit
          // "multiple candidate TSConfigRootDirs" and fail to parse.
          tsconfigRootDir,
        },
      },
      extends: [
        eslint.configs.recommended,
        eslintConfigPrettier,
        ...tsEslint.configs.recommendedTypeChecked,
        ...tsEslint.configs.stylistic,
        ...angular.configs.tsRecommended,
        eslintPluginPrettier,
      ],
      processor: angular.processInlineTemplates,
      settings: {
        'import-x/extensions': TS_IMPORT_EXTENSIONS,
        'import-x/resolver': {node: {extensions: TS_IMPORT_EXTENSIONS}},
      },
      plugins: {
        'import-x': importX,
        rxjs,
        'unused-imports': unusedImports,
        'simple-import-sort': simpleImportSort,
        'no-unsanitized': noUnsanitized,
        lifekit,
      },
      rules: {
        // Guardrails $1: money goes through @lifekit-hq/core/format. Every disable says why.
        'lifekit/no-local-currency-format': 'error',
        'lifekit/require-disable-reason': 'error',

        'import-x/no-cycle': [
          'error',
          {
            ignoreExternal: true,
            maxDepth: 20,
          },
        ],

        '@typescript-eslint/consistent-type-imports': [
          'error',
          {
            fixStyle: 'inline-type-imports',
          },
        ],
        '@typescript-eslint/consistent-type-exports': [
          'error',
          {
            fixMixedExportsWithInlineTypeSpecifier: true,
          },
        ],

        'simple-import-sort/imports': 'error',
        'simple-import-sort/exports': 'error',

        'comma-dangle': [
          'error',
          {
            arrays: 'always-multiline',
            objects: 'always-multiline',
            imports: 'always-multiline',
            exports: 'always-multiline',
            functions: 'never',
          },
        ],

        'max-lines': [
          'error',
          {
            max: 1000,
            skipBlankLines: true,
            skipComments: true,
          },
        ],

        '@angular-eslint/component-selector': [
          'error',
          {
            type: 'element',
            prefix: selectorPrefix,
            style: componentSelectorStyle,
          },
        ],

        '@angular-eslint/directive-selector': [
          'error',
          {
            type: 'attribute',
            prefix: selectorPrefix,
            style: directiveSelectorStyle,
          },
        ],

        '@angular-eslint/component-class-suffix': [
          'error',
          {
            suffixes: ['Component', 'Container', 'Page', 'Modal'],
          },
        ],
        '@angular-eslint/use-lifecycle-interface': 'error',
        '@angular-eslint/no-host-metadata-property': 'off',

        '@angular-eslint/prefer-on-push-component-change-detection': 'error',

        '@angular-eslint/prefer-signals': 'error',

        '@typescript-eslint/explicit-module-boundary-types': 'error',

        '@angular-eslint/no-duplicates-in-metadata-arrays': ['error'],
        '@typescript-eslint/explicit-member-accessibility': [
          'error',
          {
            accessibility: 'explicit',

            overrides: {
              methods: 'explicit',
              constructors: 'no-public',
              properties: 'explicit',
            },
          },
        ],

        '@typescript-eslint/array-type': [
          'error',
          {
            default: 'array',
          },
        ],

        '@typescript-eslint/consistent-type-assertions': [
          'error',
          {
            assertionStyle: 'as',
            objectLiteralTypeAssertions: 'allow-as-parameter',
          },
        ],
        'dot-notation': 'off',
        '@typescript-eslint/dot-notation': [
          'error',
          {
            allowIndexSignaturePropertyAccess: true,
          },
        ],
        '@typescript-eslint/no-duplicate-enum-values': 'off',
        '@typescript-eslint/no-unsafe-assignment': 'off',
        '@typescript-eslint/member-ordering': [
          'error',
          {
            default: [
              'signature',
              'private-decorated-field',
              'private-field',
              'public-decorated-field',
              'public-field',
              'protected-decorated-field',
              'protected-field',
              'constructor',
              'decorated-method',
              'static-method',
              'instance-method',
              'abstract-method',
              'method',
            ],
          },
        ],
        'no-magic-numbers': 'off',
        '@typescript-eslint/no-magic-numbers': [
          'error',
          {
            ignore: [0, 1, -1],
            ignoreArrayIndexes: true,
            enforceConst: true,
            detectObjects: false,
            ignoreEnums: true,
            ignoreNumericLiteralTypes: true,
            ignoreDefaultValues: true,
            ignoreReadonlyClassProperties: true,
          },
        ],
        '@typescript-eslint/naming-convention': [
          'error',
          {
            // Quoted keys are binding syntax, not identifiers — e.g. Angular
            // `host: { '(window:keydown)': ... }`, `'[class.x]'`, HTTP headers.
            selector: 'objectLiteralProperty',
            modifiers: ['requiresQuotes'],
            format: null,
          },
          {
            // snake_case and PascalCase are API field names (`access_token`, `PushManager`).
            selector: 'objectLiteralProperty',
            format: ['UPPER_CASE', 'camelCase', 'snake_case', 'PascalCase'],
          },
          {
            selector: 'classProperty',
            format: ['camelCase'],
          },
          {
            // camelCase covers framework statics such as Lit's `styles` and `properties`.
            selector: 'classProperty',
            modifiers: ['static'],
            format: ['UPPER_CASE', 'camelCase'],
          },
          {
            selector: 'classProperty',
            modifiers: ['readonly'],
            format: ['UPPER_CASE', 'PascalCase', 'camelCase'],
          },
          {
            selector: 'classProperty',
            modifiers: ['readonly'],
            format: ['UPPER_CASE', 'PascalCase'],
          },
          {
            selector: 'variable',
            format: ['UPPER_CASE', 'camelCase', 'PascalCase'],
          },
          {
            selector: ['enum', 'interface', 'class', 'typeAlias'],
            format: ['PascalCase'],
          },
          {
            selector: ['enumMember'],
            format: ['UPPER_CASE', 'camelCase', 'PascalCase'],
          },
        ],

        '@typescript-eslint/no-unused-vars': 'off',

        'unused-imports/no-unused-imports': 'error',
        'unused-imports/no-unused-vars': [
          'error',
          {
            argsIgnorePattern: '^_$',
            varsIgnorePattern: '^_$',
            caughtErrorsIgnorePattern: '^_$',
          },
        ],

        '@typescript-eslint/no-namespace': 'off',
        '@typescript-eslint/no-non-null-assertion': 'error',
        '@typescript-eslint/no-parameter-properties': 'off',
        '@typescript-eslint/no-redundant-type-constituents': 'off',
        '@typescript-eslint/no-shadow': 'error',
        '@typescript-eslint/no-use-before-define': 'error',
        '@typescript-eslint/no-floating-promises': 'warn',
        '@typescript-eslint/only-throw-error': 'warn',
        '@typescript-eslint/prefer-function-type': 'error',
        'no-case-declarations': 'off',

        '@typescript-eslint/unbound-method': [
          'error',
          {
            ignoreStatic: true,
          },
        ],

        quotes: [
          'error',
          'single',
          {
            avoidEscape: true,
          },
        ],

        semi: ['error', 'always'],

        curly: ['error', 'all'],
        '@typescript-eslint/triple-slash-reference': [
          'error',
          {
            path: 'always',
            types: 'prefer-import',
            lib: 'always',
          },
        ],

        'arrow-body-style': ['error', 'as-needed'],
        'no-console': [
          'error',
          {
            allow: ['warn', 'error'],
          },
        ],
        'no-param-reassign': [
          'error',
          {
            props: true,
            ignorePropertyModificationsFor: ['acc'],
          },
        ],

        'rxjs/no-unsafe-takeuntil': [
          'error',
          {
            alias: ['untilDestroyed'],
          },
        ],
        'rxjs/no-implicit-any-catch': 'off',
        'rxjs/no-nested-subscribe': 'error',
        'rxjs/finnish': [
          'error',
          {
            properties: true,
            variables: true,

            functions: false,
            methods: false,
            names: {
              '^(canActivate|canActivateChild|canDeactivate|canLoad|intercept|resolve|validate|store)$': false,
            },
            parameters: false,
            strict: false,
            types: {
              '^EventEmitter$': false,
            },
          },
        ],

        'no-restricted-syntax': [
          'error',
          {
            message: 'Usage of alert() is disalowed',
            selector: "CallExpression > Identifier[name='alert']",
          },
          {
            message: 'Methods decorated with @Output() should be readonly',
            selector:
              "PropertyDefinition[readonly!=true][decorators.0.expression.callee.name='Output']",
          },
          {
            message:
              "Properties 'currentValue | firstChange | previousValue | isFirstChange' should be optional",
            selector:
              "MethodDefinition[key.name='ngOnChanges'] MemberExpression[object.object.name='changes'][optional=false][property.name=/.*!/]",
          },
          {
            message: "ngOnChanges should have 'changes' as an argument",
            selector:
              "MethodDefinition[key.name='ngOnChanges'] > FunctionExpression > Identifier[name!='changes']",
          },
        ],

        'no-unsanitized/method': 'error',
        'no-unsanitized/property': 'error',
      },
    },
    {
      files: [
        '**/*.component.ts',
        '**/*.service.ts',
        '**/*.directive.ts',
        '**/*.pipe.ts',
        '**/*.guard.ts',
        '**/*.resolver.ts',
        '**/*.interceptor.ts',
        '**/*.effects.ts',
        '**/*.module.ts',
      ],
      rules: {
        '@typescript-eslint/consistent-type-imports': 'off',
      },
    },
    {
      files: ['**/store/**/*.ts'],
      rules: {
        '@typescript-eslint/explicit-module-boundary-types': 'off',
      },
    },
    {
      // Test doubles and story args are intentionally loosely typed; the
      // type-aware `no-unsafe-*` family is noise here, not a real defect.
      files: ['**/*.spec.ts', '**/*.stories.ts'],
      rules: {
        'rxjs/finnish': 'off',
        'no-param-reassign': 'off',
        '@typescript-eslint/no-magic-numbers': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-unsafe-member-access': 'off',
        '@typescript-eslint/no-unsafe-call': 'off',
        '@typescript-eslint/no-unsafe-return': 'off',
        '@typescript-eslint/no-unsafe-argument': 'off',
        '@typescript-eslint/no-unsafe-assignment': 'off',
      },
    },
    {
      // Storybook stories are excluded from the lib tsconfigs, so the type-aware
      // project service can't resolve them. They don't need type-checked linting;
      // parse them program-free and drop the type-aware rules.
      files: ['**/*.stories.ts'],
      extends: [tsEslint.configs.disableTypeChecked],
      languageOptions: {
        parserOptions: {
          projectService: false,
        },
      },
      rules: {
        // rxjs type-aware rules also need the program that stories don't have.
        'rxjs/no-unsafe-takeuntil': 'off',
        'rxjs/no-nested-subscribe': 'off',
      },
    },
    {
      files: ['**/*.html'],
      plugins: {
        prettier,
        lifekit,
      },
      extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
      rules: {
        'prettier/prettier': [
          'error',
          {
            parser: 'angular',
          },
        ],
        '@angular-eslint/template/prefer-control-flow': ['error'],
        '@angular-eslint/template/prefer-self-closing-tags': ['error'],
        '@angular-eslint/template/prefer-ngsrc': ['error'],
        '@angular-eslint/template/click-events-have-key-events': 'error',
        '@angular-eslint/template/interactive-supports-focus': 'error',
        // Guardrails X1, $1: errors since 6.0 (warnings through 5.x).
        'lifekit/no-raw-controls': 'error',
        'lifekit/no-local-currency-format': 'error',
        'lifekit/require-disable-reason': 'error',
        // A constant style (`style="..."`, `[style.color]="'red'"`) is a class; a value that is
        // only known at run time (`[style.width.px]="column.width"`) stays allowed. Below
        // angular-eslint 22.4 only `style="..."` is reported (see INLINE_STYLE_BINDINGS).
        '@angular-eslint/template/no-inline-styles': [
          'error',
          {allowNgStyle: INLINE_STYLE_BINDINGS, allowBindToStyle: INLINE_STYLE_BINDINGS},
        ],
        'lifekit/no-restricted-classes': 'error',
        '@angular-eslint/template/attributes-order': [
          'error',
          {
            order: [
              'STRUCTURAL_DIRECTIVE',
              'TEMPLATE_REFERENCE',
              'INPUT_BINDING',
              'TWO_WAY_BINDING',
              'OUTPUT_BINDING',
              'ATTRIBUTE_BINDING',
            ],
          },
        ],
      },
    },
    {
      // Guardrails: a routed page is rooted on `cmn-page` and sets no spacing of its own. An
      // error since 5.0 (a warning through 4.x); a surface that is not a shell page opts out with a
      // scoped `'lifekit/page-root': 'off'` override and a comment saying why.
      files: [...PAGE_ROOT_TEMPLATES, ...PAGE_ROOT_SCRIPTS],
      ignores: PAGE_ROOT_IGNORES,
      rules: {'lifekit/page-root': 'error'},
    },
    ...(consumerGuardrails ? [] : [LIFEKIT_RULES_OFF]),
    ...extraConfigs
  );
}
