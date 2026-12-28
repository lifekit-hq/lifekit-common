import {HttpErrorResponse} from '@angular/common/http';

/** An RFC 9457 problem details body, with the `errorCode` and `traceId` extensions every lifekit API adds. */
export interface ProblemDetails {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly errorCode?: string;
  readonly traceId?: string;
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/** The problem details a failed call carried, or `null` when its body is not an object. */
export function readProblemDetails(error: unknown): ProblemDetails | null {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  if (!body || typeof body !== 'object') {
    return null;
  }
  const record = body as Record<string, unknown>;
  return {
    type: text(record['type']),
    title: text(record['title']),
    status: typeof record['status'] === 'number' ? record['status'] : undefined,
    detail: text(record['detail']),
    errorCode: text(record['errorCode']),
    traceId: text(record['traceId']),
  };
}
