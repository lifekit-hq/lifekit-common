import {TestBed} from '@angular/core/testing';
import {provideRouter, Router} from '@angular/router';
import {afterEach, describe, expect, it} from 'vitest';

import {
  CRASH_ELEMENT_ID,
  errorNameOf,
  isHttpFailure,
  MOUNTED_ATTRIBUTE,
  provideMountMarker,
  showCrashScreen,
} from './crash-screen';

// Intent: LIHG-88 shared-errors. The crash screen shows an error's name and nothing else.
describe('errorNameOf', () => {
  it.each<[unknown, string]>([
    [new RangeError('x'), 'RangeError'],
    [{name: 'Bad <name>!'}, 'Bad name'],
    ['a string', 'string'],
    [null, 'object'],
    [{name: '!!!'}, 'Error'],
    [{name: 'N'.repeat(100)}, 'N'.repeat(60)],
  ])('names %o as %s', (error, expected) => {
    expect(errorNameOf(error)).toBe(expected);
  });
});

describe('isHttpFailure', () => {
  it('is true for a numeric status and false otherwise', () => {
    expect(isHttpFailure({status: 500})).toBe(true);
    expect(isHttpFailure({status: '500'})).toBe(false);
    expect(isHttpFailure(null)).toBe(false);
  });
});

describe('showCrashScreen', () => {
  it('draws one alert panel with a Reload button, even when called twice', () => {
    const doc = document.implementation.createHTMLDocument('t');
    showCrashScreen(doc, new Error('x'));
    showCrashScreen(doc, new Error('y'));
    const panels = doc.querySelectorAll(`#${CRASH_ELEMENT_ID}`);
    expect(panels).toHaveLength(1);
    expect(panels[0].getAttribute('role')).toBe('alert');
    const reload = panels[0].querySelector('button');
    expect(reload?.textContent).toBe('Reload');
    reload?.click();
  });
});

describe('provideMountMarker', () => {
  afterEach(() => document.documentElement.removeAttribute(MOUNTED_ATTRIBUTE));

  it('marks <html> after the first navigation ends', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideRouter([{path: '', children: []}]), provideMountMarker()],
    });
    TestBed.inject(Router);
    expect(document.documentElement.hasAttribute(MOUNTED_ATTRIBUTE)).toBe(false);
    await TestBed.inject(Router).navigateByUrl('/');
    expect(document.documentElement.hasAttribute(MOUNTED_ATTRIBUTE)).toBe(true);
  });
});
