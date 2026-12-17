import { Router, Response } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { GatewayError, okEnvelope } from '../lib/envelope.js';
import { fetchUpstream } from '../lib/http.js';
import {
  LoginUpstreamResponse,
  createSession,
  deleteSession,
  refreshSessionSingleFlight,
} from '../lib/session.js';
import {
  CSRF_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  requireAuth,
  requireCsrf,
} from '../middleware/auth.js';

const studentLoginSchema = z.object({
  academicYear: z.number().int().min(2000).max(2100),
  email: z.string().email(),
  password: z.string().min(1),
});

const adminLoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function setSessionCookies(res: Response, sid: string, csrfToken: string): void {
  const isProd = config.NODE_ENV === 'production';
  res.cookie(SESSION_COOKIE_NAME, sid, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  res.cookie(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

function clearSessionCookies(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
  res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });
}

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/students/login', async (req, res, next) => {
    try {
      const parsed = studentLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new GatewayError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Invalid student login payload',
          upstream: 'e4',
        });
      }
      const rid = req.requestId ?? 'login';
      const data = await fetchUpstream<LoginUpstreamResponse>(
        `${config.E1_BASE_URL}/api/v1/auth/students/login`,
        { method: 'POST', body: parsed.data, requestId: rid, upstream: 'e1' },
      );
      const session = createSession(data);
      setSessionCookies(res, session.sid, session.csrfToken);
      res.status(200).json(okEnvelope({ account: session.account, csrfToken: session.csrfToken }, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.post('/admins/login', async (req, res, next) => {
    try {
      const parsed = adminLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new GatewayError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Invalid admin login payload',
          upstream: 'e4',
        });
      }
      const rid = req.requestId ?? 'admin-login';
      const data = await fetchUpstream<LoginUpstreamResponse>(
        `${config.E1_BASE_URL}/api/v1/auth/admins/login`,
        { method: 'POST', body: parsed.data, requestId: rid, upstream: 'e1' },
      );
      const session = createSession(data);
      setSessionCookies(res, session.sid, session.csrfToken);
      res.status(200).json(okEnvelope({ account: session.account, csrfToken: session.csrfToken }, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.post('/refresh', requireAuth, requireCsrf, async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'refresh';
      const updated = await refreshSessionSingleFlight(req.session!.sid, rid);
      if (!updated) {
        clearSessionCookies(res);
        throw new GatewayError({
          status: 401,
          code: 'UNAUTHORIZED',
          message: 'Session expired or revoked',
          upstream: 'e1',
        });
      }
      setSessionCookies(res, updated.sid, updated.csrfToken);
      res.status(200).json(okEnvelope({ account: updated.account }, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', requireAuth, requireCsrf, async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'logout';
      try {
        await fetchUpstream<void>(`${config.E1_BASE_URL}/api/v1/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          requestId: rid,
          upstream: 'e1',
        });
      } catch {
        // Always revoke local cookie session even if upstream already expired
      }
      deleteSession(req.session!.sid);
      clearSessionCookies(res);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', requireAuth, async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'me';
      const data = await fetchUpstream<Record<string, unknown>>(
        `${config.E1_BASE_URL}/api/v1/auth/me`,
        {
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          requestId: rid,
          upstream: 'e1',
        },
      );
      res.status(200).json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
