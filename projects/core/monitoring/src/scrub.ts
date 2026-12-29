import type {ErrorEvent} from '@sentry/angular';

export const REDACTED = '[redacted]';

// Order matters: the longer, more specific shapes run before the generic amount and digit-run rules.
const SENSITIVE_PATTERNS: readonly RegExp[] = [
  // Email addresses, also percent-encoded (%40) in a URL path, with non-Latin letters allowed. First,
  // so a later rule cannot redact part of the address and leave the rest. The lookbehind starts a
  // match only at the start of a run, which keeps a long run with no address linear, not quadratic.
  /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+(?:@|%40)[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/giu,
  // IBAN: 2 letters, 2 check digits, 11–30 alphanumerics, optionally in groups of four.
  /\b[A-Z]{2}\d{2}(?:[ ]?[A-Z0-9]{4}){2,7}(?:[ ]?[A-Z0-9]{1,4})?\b/g,
  // JWT and `Bearer …` tokens.
  /\beyJ[\w-]{5,}\.[\w-]{5,}\.[\w-]*/g,
  /\bBearer\s+[\w.~+/=-]{8,}/gi,
  // key=value or key: value secrets.
  /\b(?:token|api[_-]?key|secret|password|passwd|authorization|access[_-]?token|refresh[_-]?token)\b["']?\s*[:=]\s*["']?[^\s"',;&]+/gi,
  // Long opaque tokens: 32+ characters of base64/hex alphabet with at least one digit.
  /\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{32,}\b/g,
  // Card or account numbers: 8–19 digits, optionally spaced or dashed. A trailing decimal part goes
  // with them, so an amount of eight or more digits such as 12345678.90 leaves no cents behind.
  /\b\d(?:[ -]?\d){7,18}(?:[.,]\d{2}(?![\w.]))?\b/g,
  // Amounts with a currency symbol or code, either side.
  /(?:[$€£¥]\s?\d[\d.,' ]*\d|\b\d[\d.,' ]*\d?\s?(?:[$€£¥]|EUR|USD|GBP|CHF|PLN|UAH|BTC|ETH|USDT)\b|\b(?:EUR|USD|GBP|CHF|PLN|UAH|BTC|ETH|USDT)\s?\d[\d.,' ]*)/g,
  // Decimal amounts, grouped (1,234.56, 1.234,56, 1 234,56) or not (12.50, 1234.56). The bound on
  // groups keeps the rule linear: a start after every separator in a long run of groups would
  // otherwise scan to the end of the run each time.
  /(?<![\w.])-?(?:\d{1,3}(?:[,.' ]\d{3}){1,6}|\d+)[.,]\d{2}(?![\w.])/g,
];

const SENSITIVE_KEYS =
  /token|secret|password|passwd|authorization|cookie|api[_-]?key|iban|card|account|amount|balance/i;

export function scrubText(text: string): string {
  return SENSITIVE_PATTERNS.reduce((out, re) => out.replace(re, REDACTED), text);
}

/** Drops the query string and fragment; keeps origin and path (ids in paths are scrubbed as text). */
export function scrubUrl(url: string): string {
  const cut = url.search(/[?#]/);
  return scrubText(cut === -1 ? url : url.slice(0, cut));
}

function omit<T extends object>(source: T, keys: readonly string[]): T {
  return Object.fromEntries(Object.entries(source).filter(([k]) => !keys.includes(k))) as T;
}

const URL_KEYS = ['url', 'from', 'to'];

function scrubValue(value: unknown, key = ''): unknown {
  if (SENSITIVE_KEYS.test(key)) {
    return REDACTED;
  }
  if (typeof value === 'string') {
    return scrubText(value);
  }
  if (Array.isArray(value)) {
    return value.map(v => scrubValue(v));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, scrubValue(v, k)]));
  }
  return value;
}

/** Scrubs breadcrumb data: values by key and shape, URL-like fields down to origin and path. */
export function scrubData(data: Record<string, unknown>): Record<string, unknown> {
  const scrubbed = scrubValue(data) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(scrubbed).map(([k, v]) => {
      const original = data[k];
      return URL_KEYS.includes(k) && typeof original === 'string'
        ? [k, scrubUrl(original)]
        : [k, v];
    })
  );
}

/**
 * Sentry `beforeSend`: runs on every event just before it leaves the browser. Removes the user, IP
 * address, request body, cookies, headers and query strings, and redacts anything shaped like an
 * email address, amount, account or card number, IBAN or token from messages, breadcrumbs and
 * extra data. Returns a new event; the input is not mutated.
 */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const {request} = event;
  const scrubbed: ErrorEvent = omit(event, ['user', 'server_name']);
  if (request) {
    scrubbed.request = {
      ...(request.url ? {url: scrubUrl(request.url)} : {}),
      ...(request.method ? {method: request.method} : {}),
    };
  }
  if (event.message) {
    scrubbed.message = scrubText(event.message);
  }
  if (event.exception?.values) {
    scrubbed.exception = {
      ...event.exception,
      values: event.exception.values.map(ex => ({
        ...ex,
        ...(ex.value ? {value: scrubText(ex.value)} : {}),
        ...(ex.stacktrace
          ? {
              stacktrace: {
                ...ex.stacktrace,
                frames: ex.stacktrace.frames?.map(frame => ({
                  ...omit(frame, ['vars']),
                  ...(frame.filename ? {filename: scrubUrl(frame.filename)} : {}),
                })),
              },
            }
          : {}),
      })),
    };
  }
  if (event.breadcrumbs) {
    scrubbed.breadcrumbs = event.breadcrumbs.map(crumb => ({
      ...crumb,
      ...(crumb.message ? {message: scrubText(crumb.message)} : {}),
      ...(crumb.data ? {data: scrubData(crumb.data)} : {}),
    }));
  }
  if (event.extra) {
    scrubbed.extra = scrubValue(event.extra) as ErrorEvent['extra'];
  }
  if (event.contexts) {
    scrubbed.contexts = scrubValue(event.contexts) as ErrorEvent['contexts'];
  }
  if (event.tags) {
    scrubbed.tags = scrubValue(event.tags) as ErrorEvent['tags'];
  }
  return scrubbed;
}
