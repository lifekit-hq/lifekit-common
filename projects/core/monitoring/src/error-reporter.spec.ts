import {ErrorHandler} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import * as Sentry from '@sentry/angular';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {provideErrorReporter} from './error-reporter';
import {scrubEvent, scrubText, scrubUrl} from './scrub';

// Intent: LIS-295 browser-reporter. One scrubbed event reaches an ingest stand-in; nothing without a DSN.
const DSN = 'https://publickey@errors.example.test/7';

interface EnvelopeItem {
  readonly type?: string;
  readonly release?: string;
  readonly environment?: string;
  readonly user?: unknown;
  readonly exception?: {readonly values: readonly {readonly value: string}[]};
  readonly breadcrumbs?: readonly {readonly category?: string; readonly message?: string}[];
  readonly tags?: Record<string, unknown>;
  readonly extra?: Record<string, unknown>;
}

function envelopeItems(body: string): EnvelopeItem[] {
  return body
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line) as EnvelopeItem);
}

describe('provideErrorReporter', () => {
  let ingest: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    ingest = vi.fn(() => Promise.resolve(new Response('{}', {status: 200})));
  });

  afterEach(async () => {
    await Sentry.close();
  });

  function boot(config: Parameters<typeof provideErrorReporter>[0]): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({providers: [provideErrorReporter(config)]});
    TestBed.inject(ErrorHandler).handleError(new Error('boom'));
  }

  it('sends nothing without a DSN', async () => {
    boot({dsn: '', fetch: ingest as unknown as typeof fetch});
    boot(undefined);
    boot({fetch: ingest as unknown as typeof fetch});
    await Sentry.flush(500);
    expect(ingest).not.toHaveBeenCalled();
  });

  it('sends one scrubbed error event, with no user and no replay or tracing items, to the ingest', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideErrorReporter({
          dsn: DSN,
          release: '1.2.3',
          environment: 'test',
          fetch: ingest as unknown as typeof fetch,
        }),
      ],
    });
    TestBed.inject(ErrorHandler).handleError(
      new Error(
        'Transfer of €1,250.00 from DE89 3704 0044 0532 0130 00 failed at /pay?card=4111111111111111'
      )
    );
    await Sentry.flush(2000);

    expect(ingest).toHaveBeenCalledTimes(1);
    const [url, init] = ingest.mock.calls[0];
    expect(String(url)).toMatch(
      /^https:\/\/errors\.example\.test\/api\/7\/envelope\/\?.*sentry_key=publickey/
    );
    const items = envelopeItems(String(init.body));
    const types = items.map(i => i.type).filter(Boolean);
    expect(types).toEqual(['event']);
    const event = items.find(i => i.exception) ?? {};
    expect(event.release).toBe('1.2.3');
    expect(event.environment).toBe('test');
    expect(event.user).toBeUndefined();
    const text = JSON.stringify(event);
    expect(text).not.toContain('1,250.00');
    expect(text).not.toContain('DE89');
    expect(text).not.toContain('4111111111111111');
    expect(event.exception?.values[0]?.value).toBe(
      'Transfer of [redacted] from [redacted] failed at /pay?card=[redacted]'
    );
  });

  // Intent: bug fix. The reporter sent email addresses as written; none may leave the browser.
  it('sends no email address from the message, breadcrumbs, tags or extra data', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideErrorReporter({dsn: DSN, fetch: ingest as unknown as typeof fetch})],
    });
    const handler = TestBed.inject(ErrorHandler);
    Sentry.addBreadcrumb({
      category: 'auth',
      message: 'Signed in as m.shevchenko+lists@example.org',
    });
    Sentry.setTag('invitee', 'olena.kovalenko@example.com');
    Sentry.setExtra('recipients', [
      'olena.kovalenko@example.com',
      'Taras.Bondar@mail.example.co.uk',
    ]);
    handler.handleError(new Error('Invite for olena.kovalenko@example.com failed: 409 Conflict'));
    await Sentry.flush(2000);

    expect(ingest).toHaveBeenCalledTimes(1);
    const event = envelopeItems(String(ingest.mock.calls[0][1].body)).find(i => i.exception) ?? {};
    const text = JSON.stringify(event);
    for (const localPart of ['olena.kovalenko', 'm.shevchenko', 'Taras.Bondar']) {
      expect(text).not.toContain(localPart);
    }
    expect(event.exception?.values[0]?.value).toBe('Invite for [redacted] failed: 409 Conflict');
    expect(event.breadcrumbs?.find(c => c.category === 'auth')?.message).toBe(
      'Signed in as [redacted]'
    );
    expect(event.tags?.['invitee']).toBe('[redacted]');
    expect(event.extra?.['recipients']).toEqual(['[redacted]', '[redacted]']);
  });

  // Intent: bug fix. An amount with four or more integer digits and no thousands separator, such as
  // 1234.56, reached the tracker as written while 1,234.56 was redacted; none may leave the browser.
  it('sends no ungrouped amount from the message, breadcrumbs, tags or extra data', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideErrorReporter({dsn: DSN, fetch: ingest as unknown as typeof fetch})],
    });
    const handler = TestBed.inject(ErrorHandler);
    Sentry.addBreadcrumb({category: 'console', message: 'Sync done, new balance 99999.99'});
    Sentry.setTag('order.total', '4520.00');
    Sentry.setExtra('lines', ['refund -1234.56', 'fee 1050,75']);
    handler.handleError(
      new Error('Deliberate test error: balance 1234.56 for GB82 WEST 1234 5698 7654 32')
    );
    await Sentry.flush(2000);

    expect(ingest).toHaveBeenCalledTimes(1);
    const event = envelopeItems(String(ingest.mock.calls[0][1].body)).find(i => i.exception) ?? {};
    const text = JSON.stringify(event);
    for (const amount of ['1234.56', '99999.99', '4520.00', '1050,75']) {
      expect(text).not.toContain(amount);
    }
    expect(event.exception?.values[0]?.value).toBe(
      'Deliberate test error: balance [redacted] for [redacted]'
    );
    expect(event.breadcrumbs?.find(c => c.category === 'console')?.message).toBe(
      'Sync done, new balance [redacted]'
    );
    expect(event.tags?.['order.total']).toBe('[redacted]');
    expect(event.extra?.['lines']).toEqual(['refund [redacted]', 'fee [redacted]']);
  });
});

describe('scrubText', () => {
  it.each([
    ['paid 1,234.56 today', 'paid [redacted] today'],
    ['paid €12 today', 'paid [redacted] today'],
    ['paid 12 EUR today', 'paid [redacted] today'],
    ['card 4111 1111 1111 1111', 'card [redacted]'],
    ['account 12345678901', 'account [redacted]'],
    ['iban GB82WEST12345698765432 ok', 'iban [redacted] ok'],
    ['Authorization: Bearer abcdefgh12345678', '[redacted]'],
    ['token=abc123def', '[redacted]'],
    ['jwt eyJhbGciOi.eyJzdWIiOiIx.sig_nature end', 'jwt [redacted] end'],
    ['key a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0 end', 'key [redacted] end'],
    ['invite olena.kovalenko@example.com failed', 'invite [redacted] failed'],
    ['from m.shevchenko+lists@mail.example.org.', 'from [redacted].'],
    ['user Taras.Bondar@Example.CO.UK not found', 'user [redacted] not found'],
    ['GET /api/users/olena.kovalenko%40example.com/lists', 'GET /api/users/[redacted]/lists'],
    ['invite олена@приклад.укр failed', 'invite [redacted] failed'],
    ['balance 1234.56 for x', 'balance [redacted] for x'],
    ['total 99999.99 due', 'total [redacted] due'],
    ['paid 1234,56 today', 'paid [redacted] today'],
    ['refund -1234.56 sent', 'refund [redacted] sent'],
    ['balance 12345678.90 today', 'balance [redacted] today'],
    ['paid 1.234,56 today', 'paid [redacted] today'],
    ['paid 1 234 567,89 today', 'paid [redacted] today'],
  ])('redacts %s', (input, expected) => {
    expect(scrubText(input)).toBe(expected);
  });

  it.each([
    'Cannot read properties of undefined (reading name) at line 42',
    'Failed to fetch dynamically imported module: https://cdn.jsdelivr.net/npm/@sentry/angular@10.2.0/build/index.js',
    'Unsupported browser: Chrome/131.0.6778.85',
  ])('keeps %s', message => {
    expect(scrubText(message)).toBe(message);
  });
});

describe('scrubUrl', () => {
  it('drops the query string and fragment', () => {
    expect(scrubUrl('https://app.example.test/accounts?iban=X&page=2#top')).toBe(
      'https://app.example.test/accounts'
    );
  });
});

describe('scrubEvent', () => {
  it('drops user, IP, request body, cookies and headers and strips query strings', () => {
    const out = scrubEvent({
      user: {id: '1', ip_address: '1.2.3.4'},
      request: {
        url: 'https://a.test/x?q=1',
        query_string: 'q=1',
        data: {a: 1},
        cookies: {s: 'v'},
        headers: {Authorization: 'x'},
        method: 'POST',
      },
      breadcrumbs: [{category: 'fetch', data: {url: '/api/a?x=1', amount: 5}}],
    } as never);
    expect(out.user).toBeUndefined();
    expect(out.request).toEqual({url: 'https://a.test/x', method: 'POST'});
    expect(out.breadcrumbs?.[0].data).toEqual({url: '/api/a', amount: '[redacted]'});
  });
});

describe('scrubEvent on the rest of the event', () => {
  it('scrubs message, exception values, stack filenames, breadcrumb messages, extra, contexts and tags', () => {
    const out = scrubEvent({
      server_name: 'host',
      message: 'paid 12.50 today',
      exception: {
        values: [
          {
            value: 'iban GB82WEST12345698765432 ok',
            stacktrace: {
              frames: [{filename: 'https://a.test/app.js?v=1', vars: {a: 1}}, {function: 'f'}],
            },
          },
          {type: 'Error'},
        ],
      },
      breadcrumbs: [{message: 'card 4111 1111 1111 1111'}],
      extra: {note: 'EUR 5', list: ['token=abc123def', 3]},
      contexts: {app: {name: 'x'}},
      tags: {accountId: '1'},
    } as never);
    expect(out).toEqual({
      message: 'paid [redacted] today',
      exception: {
        values: [
          {
            value: 'iban [redacted] ok',
            stacktrace: {frames: [{filename: 'https://a.test/app.js'}, {function: 'f'}]},
          },
          {type: 'Error'},
        ],
      },
      breadcrumbs: [{message: 'card [redacted]'}],
      extra: {note: '[redacted]', list: ['[redacted]', 3]},
      contexts: {app: {name: 'x'}},
      tags: {accountId: '[redacted]'},
    });
  });

  it('keeps a request without url or method empty', () => {
    expect(scrubEvent({request: {data: 'x'}} as never).request).toEqual({});
  });
});

describe('provideErrorReporter breadcrumbs', () => {
  afterEach(async () => {
    await Sentry.close();
  });

  it('drops input breadcrumbs and strips query strings from navigation breadcrumbs', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideErrorReporter({dsn: DSN, fetch: () => Promise.resolve(new Response('{}'))}),
      ],
    });
    TestBed.inject(ErrorHandler);
    const before = Sentry.getClient()?.getOptions().beforeBreadcrumb;
    expect(before?.({category: 'ui.input', message: 'typed 4111111111111111'})).toBeNull();
    expect(before?.({category: 'navigation', data: {from: '/a?x=1', to: '/b?y=2'}})).toEqual({
      category: 'navigation',
      data: {from: '/a', to: '/b'},
    });
    expect(before?.({category: 'console', message: 'hi'})).toEqual({
      category: 'console',
      message: 'hi',
    });
  });
});
