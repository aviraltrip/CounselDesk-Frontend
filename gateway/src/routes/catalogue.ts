import { Router } from 'express';
import { config } from '../config.js';
import { okEnvelope } from '../lib/envelope.js';
import { fetchUpstream } from '../lib/http.js';

function buildQuery(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== '') {
      params.set(k, String(v));
    }
  }
  const str = params.toString();
  return str ? `?${str}` : '';
}

export function createCatalogueRouter(): Router {
  const router = Router();

  router.get('/colleges', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'cat-colleges';
      const qs = buildQuery(req.query as Record<string, unknown>);
      const data = await fetchUpstream(`${config.E1_BASE_URL}/api/v1/colleges${qs}`, {
        requestId: rid,
        upstream: 'e1',
      });
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/colleges/:collegeId', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'cat-college';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/colleges/${encodeURIComponent(req.params.collegeId)}`,
        { requestId: rid, upstream: 'e1' },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/colleges/:collegeId/branches', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'cat-branches';
      const qs = buildQuery(req.query as Record<string, unknown>);
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/colleges/${encodeURIComponent(req.params.collegeId)}/branches${qs}`,
        { requestId: rid, upstream: 'e1' },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/seat-pools', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'cat-pools';
      const qs = buildQuery(req.query as Record<string, unknown>);
      const data = await fetchUpstream(`${config.E1_BASE_URL}/api/v1/seat-pools${qs}`, {
        requestId: rid,
        upstream: 'e1',
      });
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/rounds', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'cat-rounds';
      const qs = buildQuery(req.query as Record<string, unknown>);
      const data = await fetchUpstream(`${config.E1_BASE_URL}/api/v1/rounds${qs}`, {
        requestId: rid,
        upstream: 'e1',
      });
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  router.get('/rounds/:roundId', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'cat-round';
      const data = await fetchUpstream(
        `${config.E1_BASE_URL}/api/v1/rounds/${encodeURIComponent(req.params.roundId)}`,
        { requestId: rid, upstream: 'e1' },
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
