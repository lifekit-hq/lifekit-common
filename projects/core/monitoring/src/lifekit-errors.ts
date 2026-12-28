import {
  HttpContextToken,
  type HttpErrorResponse,
  type HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  DOCUMENT,
  type EnvironmentProviders,
  ErrorHandler,
  inject,
  InjectionToken,
  makeEnvironmentProviders,
  type ProviderToken,
} from '@angular/core';
import {ErrorMessageService} from '@lifekit-hq/core';
import {detailReader, httpFailureText, statusOf} from '@lifekit-hq/core/errors';
import * as Sentry from '@sentry/angular';
import {catchError, throwError} from 'rxjs';

import {isAppMounted, isHttpFailure, provideMountMarker, showCrashScreen} from './crash-screen';
import {type ErrorReporterConfig, provideErrorReporter} from './error-reporter';
import {readProblemDetails} from './problem-details';

const UNAUTHORIZED_STATUS = 401;
const UNREACHABLE_TEXT = 'You are offline or the server cannot be reached.';
const FALLBACK_TEXT = 'Something went wrong. Try again.';

/** What `provideLifekitErrors` needs from the toast: the shared `ToastService` satisfies it. */
export interface ErrorToast {
  error(message: string): void;
}

export interface LifekitErrorsConfig {
  /** The shared toast, normally `ToastService` from `@lifekit-hq/ui`. It is a token so core does not import ui. */
  readonly toast: ProviderToken<ErrorToast>;
  /** Passed to `provideErrorReporter`; without a `dsn` nothing is sent. */
  readonly reporter?: ErrorReporterConfig | null;
}

const LIFEKIT_ERROR_TOAST = new InjectionToken<ErrorToast>('LIFEKIT_ERROR_TOAST');

/** Set on a request whose caller shows its own failure (a form's field errors): the interceptor stays quiet. */
export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

/** The toast's sentence: the mapped `errorCode` message, else the problem's `detail`, plus the trace id. */
function failureMessage(
  error: HttpErrorResponse,
  resolve: (code: string) => string | null
): string {
  const problem = readProblemDetails(error);
  const sentence =
    (problem?.errorCode ? resolve(problem.errorCode) : null) ??
    httpFailureText(error, {
      unreachable: UNREACHABLE_TEXT,
      fallback: problem?.title ?? FALLBACK_TEXT,
      readers: [detailReader],
    });
  return problem?.traceId ? `${sentence} (trace ${problem.traceId})` : sentence;
}

/** Shows one error toast for each failed call, then rethrows so the caller still sees the failure. */
export const lifekitHttpErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const messages = inject(ErrorMessageService);
  const toast = inject(LIFEKIT_ERROR_TOAST);
  return next(request).pipe(
    catchError((error: unknown) => {
      const status = statusOf(error);
      if (
        status !== null &&
        status !== UNAUTHORIZED_STATUS &&
        !request.context.get(SKIP_ERROR_TOAST)
      ) {
        toast.error(failureMessage(error as HttpErrorResponse, code => messages.resolve(code)));
      }
      return throwError(() => error);
    })
  );
};

/**
 * Reports every error through the shared reporter. A non-HTTP error before the first routed page has
 * rendered also draws the crash screen; later ones only report, so a stray error never blanks a working app.
 */
class LifekitErrorHandler implements ErrorHandler {
  private readonly doc = inject(DOCUMENT);

  constructor(private readonly reporter: ErrorHandler) {}

  public handleError(error: unknown): void {
    this.reporter.handleError(error);
    if (!isHttpFailure(error) && !isAppMounted(this.doc)) {
      showCrashScreen(this.doc, error);
    }
  }
}

/**
 * One error story for every lifekit Angular app: an `ErrorHandler` that reports through the shared
 * reporter and draws one crash screen, and an HTTP interceptor that reads RFC 9457 problem details
 * (`detail`, `errorCode`, `traceId`) and shows the shared error toast, which stays until dismissed.
 *
 * ```ts
 * providers: [provideLifekitErrors({toast: ToastService, reporter: environment.errorReporter})]
 * ```
 */
export function provideLifekitErrors(config: LifekitErrorsConfig): EnvironmentProviders {
  const dsn = config.reporter?.dsn?.trim();
  return makeEnvironmentProviders([
    provideErrorReporter(config.reporter),
    provideMountMarker(),
    {provide: LIFEKIT_ERROR_TOAST, useFactory: () => inject(config.toast)},
    {
      provide: ErrorHandler,
      useFactory: () =>
        new LifekitErrorHandler(
          dsn ? Sentry.createErrorHandler({logErrors: true}) : new ErrorHandler()
        ),
    },
    provideHttpClient(withInterceptors([lifekitHttpErrorInterceptor])),
  ]);
}
