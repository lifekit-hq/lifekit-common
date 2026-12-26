#!/usr/bin/env node
/**
 * Component roster: the library keeps the components it has and stops growing. A new generic
 * control comes from Angular Material in the app that needs it, not from here.
 *
 * docs/component-roster.json names every component, directive and element the library declares.
 * `existing` is the set the library had when growth stopped and only shrinks. `added` is the way in
 * for what is not a new generic control: a shell or page pattern, or a control rebuilt over
 * Angular Material or Angular Aria, each used by at least two apps.
 */
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {dirname, join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ROSTER_FILE = 'docs/component-roster.json';
const SOURCE_DIRS = ['projects/ui/src', 'projects/elements/src', 'projects/core'];
const SKIPPED = /\.(spec|stories)\.ts$|\.d\.ts$/;

export const BASES = ['material', 'aria', 'shell', 'pattern'];
const BASE_PACKAGE = {material: '@angular/material/', aria: '@angular/aria/'};
// The apps that still take releases; devclaw is archived.
export const APPS = ['finance-sentry', 'basket', 'lifekit-dashboard', 'backstage'];
const MIN_APPS = 2;

const DECLARATION =
  /(?:\bselector\s*:|customElements\.define\(|@customElement\()\s*(['"`])(.+?)\1/g;
const COMPONENT = /^@Component\(/gm;
const SELECTORS = /\bselector\s*:/g;
const NAMING = /\bselector\s*:|customElements\.define\(|@customElement\(/g;

function sources(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'node_modules' ? [] : sources(path);
    return entry.name.endsWith('.ts') && !SKIPPED.test(entry.name) ? [path] : [];
  });
}

/** Every selector and tag name the library declares, and the files that declare each. */
export function declarations(root = REPO) {
  const declared = new Map();
  const unnamed = [];
  for (const file of SOURCE_DIRS.flatMap(dir => sources(join(root, dir)))) {
    const text = readFileSync(file, 'utf8');
    // Forward slashes on every platform: the rules below and the roster's messages read them.
    const path = relative(root, file).split(sep).join('/');
    const names = [...text.matchAll(DECLARATION)].map(([, , name]) => name);
    for (const name of names) {
      declared.set(name, [...(declared.get(name) ?? []), path]);
    }
    const components = text.match(COMPONENT)?.length ?? 0;
    const selectors = text.match(SELECTORS)?.length ?? 0;
    // A name held in a constant, or no name at all, would be a way round the roster. Outside the
    // elements package a `define(tag)` only registers an element declared there.
    const naming = path.startsWith('projects/elements/') ? NAMING : SELECTORS;
    const literal = [...text.matchAll(DECLARATION)].filter(([match]) => match.match(naming));
    if (components > selectors || (text.match(naming)?.length ?? 0) > literal.length) {
      unnamed.push(path);
    }
  }
  return {declared, unnamed};
}

function addedErrors(name, entry, files, root) {
  const errors = [];
  if (!BASES.includes(entry.basis)) {
    errors.push(`'${name}': basis must be one of ${BASES.join(', ')}`);
  }
  if (!entry.why?.trim()) {
    errors.push(`'${name}': say in "why" why it is not a new generic control`);
  }
  const apps = new Set(entry.apps?.filter(app => APPS.includes(app)));
  if (apps.size < MIN_APPS) {
    errors.push(
      `'${name}': "apps" must name at least ${MIN_APPS} of ${APPS.join(', ')}; ` +
        'a piece only one app uses lives in that app'
    );
  }
  const base = BASE_PACKAGE[entry.basis];
  if (base && !files.some(file => readFileSync(join(root, file), 'utf8').includes(`'${base}`))) {
    errors.push(`'${name}': basis is ${entry.basis} but its source imports nothing from ${base}`);
  }
  return errors;
}

/** Every way the roster and the source disagree; empty when the check passes. */
export function rosterErrors(roster, root = REPO) {
  const {declared, unnamed} = declarations(root);
  const existing = new Set(roster.existing);
  const added = roster.added ?? {};
  const errors = unnamed.map(
    file => `${file}: a component or element with no literal selector or tag name cannot be checked`
  );
  for (const [name, files] of declared) {
    if (Object.hasOwn(added, name)) {
      errors.push(...addedErrors(name, added[name], files, root));
      if (existing.has(name)) errors.push(`'${name}' is listed under both "existing" and "added"`);
    } else if (!existing.has(name)) {
      errors.push(
        `'${name}' (${files[0]}) is new. The library has stopped growing: take a generic control ` +
          'from Angular Material in the app that needs it, and keep a piece only one app uses in ' +
          `that app. A shared pattern or a rebuild over Material or Aria goes under "added" in ${ROSTER_FILE}.`
      );
    }
  }
  for (const name of [...existing, ...Object.keys(added)]) {
    if (!declared.has(name)) errors.push(`'${name}' is gone from the source: remove its entry`);
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const roster = JSON.parse(readFileSync(join(REPO, ROSTER_FILE), 'utf8'));
  const errors = rosterErrors(roster);
  if (errors.length) {
    console.error(`Component roster check failed:\n  ${errors.join('\n  ')}`);
    process.exit(1);
  }
  console.log(
    `Component roster: ${roster.existing.length} existing, ${Object.keys(roster.added ?? {}).length} added.`
  );
}
