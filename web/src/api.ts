import {
  clearResponseSchema,
  forceCloseResponseSchema,
  queueResponseSchema,
  recordSchema,
  recordsResponseSchema,
  type ClearResponse,
  type ForceCloseRequest,
  type ForceCloseResponse,
  type QueueResponse,
  type RecordsResponse,
} from "@wicket/shared";
import { API_BASE } from "./base";

const TIME_LIMIT_MS = 10_000;

/**
 * A newer server may send a failure word that this page doesn't know: the record then has none, and the list stays.
 * `app` only lends its plain string, because zod isn't one of the page's own packages.
 */
const unknownReason = recordSchema.shape.app.transform(() => null);
const pageRecordSchema = recordSchema.extend({ reason: recordSchema.shape.reason.or(unknownReason) });
const pageRecordsSchema = recordsResponseSchema.extend({ records: pageRecordSchema.array() });

class Unauthorized extends Error {
  override readonly name = "Unauthorized";
}

const unauthorizedListeners = new Set<() => void>();

export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  parse: (value: unknown) => T,
  signal?: AbortSignal,
  body?: object,
): Promise<T> {
  const headers = { accept: "application/json", ...(body && { "content-type": "application/json" }) };
  const limit = AbortSignal.timeout(TIME_LIMIT_MS);
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body && JSON.stringify(body),
    signal: signal ? AbortSignal.any([signal, limit]) : limit,
  });
  if (res.status === 401) {
    for (const listener of unauthorizedListeners) listener();
    throw new Unauthorized(`${path} needs a session`);
  }
  if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  return parse(await res.json());
}

export function fetchQueue(signal?: AbortSignal): Promise<QueueResponse> {
  return request("GET", "/v1/queue", (v) => queueResponseSchema.parse(v), signal);
}

export function fetchRecords(signal?: AbortSignal): Promise<RecordsResponse> {
  return request("GET", "/v1/records?limit=50", (v) => pageRecordsSchema.parse(v), signal);
}

export function forceClose(id: string): Promise<ForceCloseResponse> {
  const body: ForceCloseRequest = { id };
  const parse = (v: unknown) => forceCloseResponseSchema.parse(v);
  return request("POST", "/v1/queue/running/cancel", parse, undefined, body);
}

export function clearQueue(): Promise<ClearResponse> {
  return request("POST", "/v1/queue/clear", (v) => clearResponseSchema.parse(v));
}
