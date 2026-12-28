import {
  type EnvironmentProviders,
  ErrorHandler,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import * as Sentry from '@sentry/angular';

import {scrubData, scrubEvent} from './scrub';

export interface ErrorReporterConfig {
  /** Sentry-compatible DSN of the shared tracker. Empty or missing: the reporter does nothing. */
  readonly dsn?: string | null;
  readonly release?: string;
  readonly environment?: string;
  /** `fetch` that delivers events; a test points it at a stand-in ingest. Defaults to the browser's. */
  readonly fetch?: typeof fetch;
}

/**
 * Reports uncaught browser errors to the shared tracker. Errors only: no tracing, no session
 * replay, no user, no IP address; every event is scrubbed by `scrubEvent` before it is sent.
 * With no `dsn` it registers nothing, so an app can pass its optional config straight through.
 *
 * ```ts
 * providers: [provideErrorReporter(environment.errorReporter)]
 * ```
 */
export function provideErrorReporter(
  config: ErrorReporterConfig | null | undefined
): EnvironmentProviders {
  const dsn = config?.dsn?.trim();
  if (!dsn) {
    return makeEnvironmentProviders([]);
  }
  return makeEnvironmentProviders([
    {provide: ErrorHandler, useValue: Sentry.createErrorHandler({logErrors: true})},
    provideAppInitializer(() => {
      Sentry.init({
        dsn,
        release: config?.release,
        ...(config?.fetch
          ? {
              transport: (options: Parameters<typeof Sentry.makeFetchTransport>[0]) =>
                Sentry.makeFetchTransport(options, config.fetch),
            }
          : {}),
        environment: config?.environment,
        dataCollection: {
          userInfo: false,
          cookies: false,
          httpHeaders: false,
          httpBodies: [],
          urlQueryParams: false,
        },
        tracesSampleRate: 0,
        integrations: defaults => defaults.filter(i => i.name !== 'BrowserSession'),
        beforeSend: scrubEvent,
        beforeBreadcrumb: crumb =>
          crumb.category === 'ui.input'
            ? null
            : {...crumb, ...(crumb.data ? {data: scrubData(crumb.data)} : {})},
      });
    }),
  ]);
}
