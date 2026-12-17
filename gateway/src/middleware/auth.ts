import { NextFunction, Request, Response } from 'express';
import { GatewayError, getRequestId } from '../lib/envelope.js';
import { AccountRole, SessionRecord, getSession, refreshSessionSingleFlight } from '../lib/session.js';

export const SESSION_COOKIE_NAME = 'cd_sid';
export const CSRF_COOKIE_NAME = 'cd_csrf';

declare global {
  namespace Express {
    interface Request {
      session?: SessionRecord;
      requestId?: string;
    }
  }
}

export function attachRequestId(req: Request, res: Response, next: NextFunction): void {
  const rid = getRequestId(req);
  req.requestId = rid;
  res.setHeader('X-Request-Id', rid);
  next();
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  let session = getSession(sid);

  if (!session) {
    return next(
      new GatewayError({
        status: 401,
        code: 'UNAUTHORIZED',
        message: 'Authentication required',
        upstream: 'e4',
      }),
    );
  }

  const expiresAt = Date.parse(session.accessExpiresAt);
  if (!Number.isNaN(expiresAt) && expiresAt <= Date.now() + 15_000) {
    const refreshed = await refreshSessionSingleFlight(session.sid, req.requestId ?? 'refresh');
    if (!refreshed) {
      return next(
        new GatewayError({
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'Session expired; please log in again',
          upstream: 'e4',
        }),
      );
    }
    session = refreshed;
  }

  req.session = session;
  next();
}

export function requireRoles(...allowed: AccountRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const role = req.session?.account.role;
    if (!role || !allowed.includes(role)) {
      return next(
        new GatewayError({
          status: 403,
          code: 'FORBIDDEN',
          message: 'You do not have permission to access this resource',
          upstream: 'e4',
        }),
      );
    }
    next();
  };
}

export function requireCsrf(req: Request, _res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  const cookieCsrf = req.cookies?.[CSRF_COOKIE_NAME] as string | undefined;
  const headerCsrf = req.header('x-csrf-token');
  if (!cookieCsrf || !headerCsrf || cookieCsrf !== headerCsrf) {
    return next(
      new GatewayError({
        status: 403,
        code: 'CSRF_INVALID',
        message: 'Invalid or missing CSRF token',
        upstream: 'e4',
      }),
    );
  }
  next();
}
