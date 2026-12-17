import { z } from 'zod';
import { gatewayEnvelopeSchema } from './contracts/common';
import { mapErrorMessage } from '../lib/error-codes';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000';

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;
  readonly requestId?: string;

  constructor(opts: { code: string; message: string; status: number; requestId?: string }) {
    super(opts.message);
    this.code = opts.code;
    this.status = opts.status;
    this.requestId = opts.requestId;
  }
}

function getCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : undefined;
}

export async function apiFetch<T extends z.ZodTypeAny>(
  path: string,
  schema: T,
  init?: RequestInit & { bodyJson?: unknown },
): Promise<z.infer<T>> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const csrf = getCookie('cd_csrf');
  const headers: Record<string, string> = {
    ...(init?.bodyJson !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(method !== 'GET' && method !== 'HEAD' && csrf ? { 'X-CSRF-Token': csrf } : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    credentials: 'include',
    headers,
    body: init?.bodyJson !== undefined ? JSON.stringify(init.bodyJson) : init?.body,
  });

  if (res.status === 204) {
    return undefined as z.infer<T>;
  }

  const raw: unknown = await res.json();
  const envelope = gatewayEnvelopeSchema(schema).safeParse(raw);

  if (!envelope.success) {
    if (import.meta.env.DEV) {
      throw new ApiClientError({
        code: 'SCHEMA_MISMATCH',
        message: `Response schema mismatch on ${path}: ${envelope.error.message}`,
        status: res.status,
      });
    }
    throw new ApiClientError({
      code: 'UNEXPECTED_RESPONSE',
      message: 'Unexpected response from server.',
      status: res.status,
    });
  }

  if (!envelope.data.success || envelope.data.error) {
    const err = envelope.data.error;
    const code = err?.code ?? `HTTP_${res.status}`;
    throw new ApiClientError({
      code,
      message: mapErrorMessage(code, err?.message),
      status: err?.status ?? res.status,
      requestId: err?.requestId ?? envelope.data.meta.requestId,
    });
  }

  return envelope.data.data as z.infer<T>;
}
