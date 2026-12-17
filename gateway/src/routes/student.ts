import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { GatewayError, okEnvelope } from '../lib/envelope.js';
import { fetchUpstream } from '../lib/http.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const preferencesBodySchema = z.object({
  choices: z
    .array(
      z.object({
        college: z.string().min(1),
        branch: z.string().min(1),
      }),
    )
    .max(1000),
  expectedVersion: z.number().int().nonnegative().optional(),
});

const decisionBodySchema = z.object({
  roundId: z.string().min(1),
  action: z.enum(['ACCEPT', 'RELEASE', 'REQUEST_UPGRADE']),
});

export function createStudentRouter(): Router {
  const router = Router();
  router.use(requireAuth, requireRoles('STUDENT'), requireCsrf);

  router.get('/rounds/:roundId/preferences', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'stu-prefs-get';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/me/rounds/${encodeURIComponent(req.params.roundId)}/preferences`,
        {
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          requestId: rid,
          upstream: 'e1',
        },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.put('/rounds/:roundId/preferences', async (req, res, next) => {
    try {
      const parsed = preferencesBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new GatewayError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Invalid preferences payload',
          upstream: 'e4',
        });
      }
      const rid = req.requestId ?? 'stu-prefs-put';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/me/rounds/${encodeURIComponent(req.params.roundId)}/preferences`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          body: parsed.data,
          requestId: rid,
          upstream: 'e1',
        },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.post('/rounds/:roundId/preferences/lock', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'stu-prefs-lock';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/me/rounds/${encodeURIComponent(req.params.roundId)}/preferences/lock`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          requestId: rid,
          upstream: 'e1',
        },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/rounds/:roundId/result', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'stu-result';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/me/rounds/${encodeURIComponent(req.params.roundId)}/result`,
        {
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          requestId: rid,
          upstream: 'e1',
        },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/allocations', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'stu-allocs';
      const params = new URLSearchParams();
      if (req.query.page) params.set('page', String(req.query.page));
      if (req.query.limit) params.set('limit', String(req.query.limit));
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await fetchUpstream(`${config.E1_BASE_URL}/api/v1/me/allocations${qs}`, {
        headers: { Authorization: `Bearer ${req.session!.accessToken}` },
        requestId: rid,
        upstream: 'e1',
      });
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.post('/allocations/:allocationId/decisions', async (req, res, next) => {
    try {
      const parsed = decisionBodySchema.safeParse(req.body);
      if (!parsed.success) {
        throw new GatewayError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'Invalid allocation decision payload',
          upstream: 'e4',
        });
      }
      const rid = req.requestId ?? 'stu-decision';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/me/allocations/${encodeURIComponent(req.params.allocationId)}/decisions`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${req.session!.accessToken}` },
          body: parsed.data,
          requestId: rid,
          upstream: 'e1',
        },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
