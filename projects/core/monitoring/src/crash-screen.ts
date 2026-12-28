import {
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  provideEnvironmentInitializer,
} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import {filter, take} from 'rxjs';

/** The id of the crash panel, so a second error does not draw a second one. */
export const CRASH_ELEMENT_ID = 'lk-crash';

/** Set on `<html>` after the first routed page has rendered; from then on a stray error is not a crash. */
export const MOUNTED_ATTRIBUTE = 'data-lk-mounted';

const MAX_NAME_LENGTH = 60;

/**
 * The name of whatever was thrown, and nothing else: no message, no stack, no URL, so a screenshot of
 * the crash screen can be shared without leaking a token.
 */
export function errorNameOf(error: unknown): string {
  const raw =
    typeof (error as {name?: unknown} | null)?.name === 'string'
      ? (error as {name: string}).name
      : typeof error;
  return raw.replace(/[^\w .:-]/g, '').slice(0, MAX_NAME_LENGTH) || 'Error';
}

/** Failures with an HTTP status are shown by the HTTP error interceptor; they are not crashes. */
export function isHttpFailure(error: unknown): boolean {
  return typeof (error as {status?: unknown} | null)?.status === 'number';
}

/** Marks the app mounted after the first successful navigation. */
export function provideMountMarker(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    const doc = inject(DOCUMENT);
    inject(Router)
      .events.pipe(
        filter(event => event instanceof NavigationEnd),
        take(1)
      )
      .subscribe(() => doc.documentElement.setAttribute(MOUNTED_ATTRIBUTE, ''));
  });
}

export function isAppMounted(doc: Document): boolean {
  return doc.documentElement.hasAttribute(MOUNTED_ATTRIBUTE);
}

/**
 * Draws "Something went wrong" over the page. Plain DOM, so it works even when Angular itself is
 * broken, and styled with the theme tokens, falling back to system colours when none loaded.
 */
export function showCrashScreen(doc: Document, error: unknown): void {
  if (doc.getElementById(CRASH_ELEMENT_ID)) {
    return;
  }
  const panel = doc.createElement('div');
  panel.id = CRASH_ELEMENT_ID;
  panel.setAttribute('role', 'alert');
  panel.style.cssText =
    'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;' +
    'justify-content:center;gap:12px;padding:24px;text-align:center;' +
    'font:16px/1.4 var(--font-sans,system-ui,sans-serif);' +
    'background:var(--color-bg-page,Canvas);color:var(--color-text-primary,CanvasText)';

  const heading = doc.createElement('h1');
  heading.textContent = 'Something went wrong';
  heading.style.cssText = 'margin:0;font-size:20px';
  const detail = doc.createElement('p');
  detail.textContent = `Error: ${errorNameOf(error)}`;
  detail.style.margin = '0';
  const hint = doc.createElement('p');
  hint.textContent = 'Reload the page. If it keeps happening, tell whoever sent you the link.';
  hint.style.cssText = 'margin:0;max-width:24em';
  const reload = doc.createElement('button');
  reload.type = 'button';
  reload.textContent = 'Reload';
  reload.style.cssText = 'font:inherit;padding:12px 24px;border-radius:9999px';
  reload.addEventListener('click', () => doc.defaultView?.location.reload());

  panel.append(heading, detail, hint, reload);
  doc.body.append(panel);
}
