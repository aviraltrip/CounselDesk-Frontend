import { GatewayError, UpstreamEngine } from './envelope.js';

export interface FetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
  timeoutMs?: number;
  requestId: string;
  upstream: UpstreamEngine;
}

export async function fetchUpstream<T>(url: string, opts: FetchOptions): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15_000);

  try {
    const res = await fetch(url, {
      method: opts.method ?? 'GET',
      headers: {
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        'X-Request-Id': opts.requestId,
        ...opts.headers,
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });

    if (res.status === 204) {
      return undefined as T;
    }

    const text = await res.text();
    let json: Record<string, unknown> | null = null;
    try {
      json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      json = null;
    }

    if (!res.ok) {
      throw normalizeUpstreamError(res.status, json, opts.upstream);
    }

    if (opts.upstream === 'e2' || opts.upstream === 'e3') {
      if (json && typeof json === 'object' && 'success' in json) {
        if (!json.success) {
          throw normalizeUpstreamError(res.status, json, opts.upstream);
        }
        return json.data as T;
      }
    }

    return json as T;
  } catch (err) {
    if (err instanceof GatewayError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      throw new GatewayError({
        status: 504,
        code: 'UPSTREAM_TIMEOUT',
        message: `${opts.upstream.toUpperCase()} request timed out`,
        upstream: opts.upstream,
      });
    }
    throw new GatewayError({
      status: 503,
      code: 'STORE_UNAVAILABLE',
      message: `${opts.upstream.toUpperCase()} service unavailable`,
      upstream: opts.upstream,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeUpstreamError(
  status: number,
  body: Record<string, unknown> | null,
  upstream: UpstreamEngine,
): GatewayError {
  const errObj =
    body && typeof body.error === 'object' && body.error !== null
      ? (body.error as Record<string, unknown>)
      : null;

  const code = typeof errObj?.code === 'string' ? errObj.code : `HTTP_${status}`;
  const message =
    typeof errObj?.message === 'string'
      ? errObj.message
      : `Upstream ${upstream.toUpperCase()} error (${status})`;

  return new GatewayError({
    status,
    code,
    message,
    upstream,
    upstreamCode: code,
  });
}
