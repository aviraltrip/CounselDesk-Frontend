import { Request } from 'express';

export type UpstreamEngine = 'e1' | 'e2' | 'e3' | 'e4';

export interface GatewayErrorPayload {
  code: string;
  message: string;
  status: number;
  upstreamCode?: string;
  requestId: string;
}

export interface GatewayEnvelope<T> {
  success: boolean;
  data: T | null;
  error: GatewayErrorPayload | null;
  meta: {
    requestId: string;
    upstream: UpstreamEngine;
  };
}

export class GatewayError extends Error {
  readonly status: number;
  readonly code: string;
  readonly upstream: UpstreamEngine;
  readonly upstreamCode?: string;

  constructor(opts: {
    status: number;
    code: string;
    message: string;
    upstream: UpstreamEngine;
    upstreamCode?: string;
  }) {
    super(opts.message);
    this.status = opts.status;
    this.code = opts.code;
    this.upstream = opts.upstream;
    this.upstreamCode = opts.upstreamCode;
  }
}

export function getRequestId(req: Request): string {
  const header = req.header('x-request-id');
  if (header && /^[A-Za-z0-9._:-]{1,100}$/.test(header)) {
    return header;
  }
  return crypto.randomUUID();
}

export function okEnvelope<T>(
  data: T,
  requestId: string,
  upstream: UpstreamEngine = 'e4',
): GatewayEnvelope<T> {
  return {
    success: true,
    data,
    error: null,
    meta: { requestId, upstream },
  };
}

export function errEnvelope(err: GatewayError, requestId: string): GatewayEnvelope<null> {
  return {
    success: false,
    data: null,
    error: {
      code: err.code,
      message: err.message,
      status: err.status,
      upstreamCode: err.upstreamCode,
      requestId,
    },
    meta: { requestId, upstream: err.upstream },
  };
}
