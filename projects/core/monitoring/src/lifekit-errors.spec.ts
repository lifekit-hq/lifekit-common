import {HttpClient} from '@angular/common/http';
import {HttpContext} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {ErrorHandler, Injectable} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import * as Sentry from '@sentry/angular';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

import {CRASH_ELEMENT_ID, MOUNTED_ATTRIBUTE} from './crash-screen';
import {provideLifekitErrors, SKIP_ERROR_TOAST} from './lifekit-errors';

// Intent: LIHG-88 shared-errors. A thrown error gives the crash screen and one reporter event;
// a 500 problem body gives one toast with its detail and trace id.
const DSN = 'https://publickey@errors.example.test/7';

@Injectable({providedIn: 'root'})
class FakeToast {
  public readonly errors: string[] = [];
  public error(message: string): void {
    this.errors.push(message);
  }
}

describe('provideLifekitErrors', () => {
  let ingest: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    ingest = vi.fn(() => Promise.resolve(new Response('{}', {status: 200})));
    document.getElementById(CRASH_ELEMENT_ID)?.remove();
    document.documentElement.removeAttribute(MOUNTED_ATTRIBUTE);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideLifekitErrors({
          toast: FakeToast,
          reporter: {dsn: DSN, fetch: ingest as unknown as typeof fetch},
        }),
        provideHttpClientTesting(),
      ],
    });
  });

  afterEach(async () => {
    await Sentry.close();
    document.getElementById(CRASH_ELEMENT_ID)?.remove();
  });

  it('draws one crash screen with the error name and sends one event for a thrown error', async () => {
    const handler = TestBed.inject(ErrorHandler);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new TypeError('secret-token-123');
    handler.handleError(error);
    await Sentry.flush(2000);

    const panels = document.querySelectorAll(`#${CRASH_ELEMENT_ID}`);
    expect(panels).toHaveLength(1);
    expect(panels[0].textContent).toContain('Something went wrong');
    expect(panels[0].textContent).toContain('Error: TypeError');
    expect(panels[0].textContent).not.toContain('secret-token-123');
    expect(ingest).toHaveBeenCalledTimes(1);
  });

  it('reports but draws no crash screen once the app has mounted', async () => {
    document.documentElement.setAttribute(MOUNTED_ATTRIBUTE, '');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.inject(ErrorHandler).handleError(new Error('late'));
    await Sentry.flush(2000);
    expect(document.getElementById(CRASH_ELEMENT_ID)).toBeNull();
    expect(ingest).toHaveBeenCalledTimes(1);
  });

  it('shows one toast with the detail and trace id of a 500 problem body', () => {
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);
    const toast = TestBed.inject(FakeToast);
    const failed = vi.fn();
    http.get('/api/accounts').subscribe({error: failed});
    backend.expectOne('/api/accounts').flush(
      {
        type: 'https://errors.lifekit.test/internal',
        title: 'Server error',
        status: 500,
        detail: 'The ledger could not be read.',
        errorCode: 'ledger_unreadable',
        traceId: '00-abc123-def456-01',
      },
      {status: 500, statusText: 'Server Error'}
    );
    expect(toast.errors).toEqual(['The ledger could not be read. (trace 00-abc123-def456-01)']);
    expect(failed).toHaveBeenCalledTimes(1);
    backend.verify();
  });

  it('stays quiet for 401 and for a request that opts out', () => {
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);
    const toast = TestBed.inject(FakeToast);
    http.get('/a').subscribe({error: () => undefined});
    backend.expectOne('/a').flush({detail: 'Sign in.'}, {status: 401, statusText: 'Unauthorized'});
    http
      .get('/b', {context: new HttpContext().set(SKIP_ERROR_TOAST, true)})
      .subscribe({error: () => undefined});
    backend.expectOne('/b').flush({detail: 'Name taken'}, {status: 409, statusText: 'Conflict'});
    expect(toast.errors).toEqual([]);
  });

  it('says offline for a call that got no response', () => {
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);
    http.get('/c').subscribe({error: () => undefined});
    backend.expectOne('/c').error(new ProgressEvent('error'), {status: 0});
    expect(TestBed.inject(FakeToast).errors).toEqual([
      'You are offline or the server cannot be reached.',
    ]);
  });
});
