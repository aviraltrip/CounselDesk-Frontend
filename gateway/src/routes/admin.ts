import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config.js';
import { GatewayError, okEnvelope } from '../lib/envelope.js';
import { fetchUpstream } from '../lib/http.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';
import { buildRoundSnapshot, loadSnapshotIntoE3 } from '../services/snapshot.js';

const prepareStartSchema = z.object({
  roundId: z.string().min(1),
  academicYear: z.number().int().min(2000).max(2100),
});

function qsFrom(query: Record<string, unknown>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== '') p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

function parseRoundNum(raw: string): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 3) {
    throw new GatewayError({
      status: 400,
      code: 'INVALID_ROUND',
      message: 'Round number must be 1, 2, or 3',
      upstream: 'e4',
    });
  }
  return n;
}

export function createAdminRouter(): Router {
  const router = Router();
  router.use(requireAuth, requireRoles('SUPER_ADMIN', 'COUNSELLING_ADMIN'), requireCsrf);

  // Aggregated 3-engine health
  router.get('/health/engines', async (req, res) => {
    const rid = req.requestId ?? 'health-engines';
    const [e1, e2, e3] = await Promise.allSettled([
      fetchUpstream(`${config.E1_BASE_URL}/health/ready`, { timeoutMs: 5000, requestId: rid, upstream: 'e1' }),
      fetchUpstream(`${config.E2_BASE_URL}/health`, { timeoutMs: 5000, requestId: rid, upstream: 'e2' }),
      fetchUpstream(`${config.E3_BASE_URL}/health`, { timeoutMs: 45000, requestId: rid, upstream: 'e3' }),
    ]);

    const summarize = (r: PromiseSettledResult<unknown>) =>
      r.status === 'fulfilled'
        ? { ok: true, data: r.value, error: null }
        : { ok: false, data: null, error: r.reason instanceof Error ? r.reason.message : 'Unavailable' };

    res.json(
      okEnvelope(
        { e1: summarize(e1), e2: summarize(e2), e3: summarize(e3) },
        rid,
        'e4',
      ),
    );
  });

  // E1 Admin proxy helpers
  const proxyE1 = async (
    method: 'GET' | 'POST' | 'PUT' | 'PATCH',
    path: string,
    token: string,
    rid: string,
    body?: unknown,
  ) =>
    fetchUpstream(`${config.E1_BASE_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}` },
      body,
      requestId: rid,
      upstream: 'e1',
    });

  router.post('/students', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-stu';
      const data = await proxyE1('POST', '/api/v1/admin/students', req.session!.accessToken, rid, req.body);
      res.status(201).json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.patch('/students/:studentId/verification', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-verify';
      const data = await proxyE1(
        'PATCH',
        `/api/v1/admin/students/${encodeURIComponent(req.params.studentId)}/verification`,
        req.session!.accessToken,
        rid,
        req.body,
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.post('/colleges', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-col';
      const data = await proxyE1('POST', '/api/v1/admin/colleges', req.session!.accessToken, rid, req.body);
      res.status(201).json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.post('/branches', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-br';
      const data = await proxyE1('POST', '/api/v1/admin/branches', req.session!.accessToken, rid, req.body);
      res.status(201).json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.post('/rule-sets', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-rs';
      const data = await proxyE1('POST', '/api/v1/admin/rule-sets', req.session!.accessToken, rid, req.body);
      res.status(201).json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.put('/seat-pools', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-pool';
      const data = await proxyE1('PUT', '/api/v1/admin/seat-pools', req.session!.accessToken, rid, req.body);
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.post('/rounds', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-round';
      const data = await proxyE1('POST', '/api/v1/admin/rounds', req.session!.accessToken, rid, req.body);
      res.status(201).json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.patch('/rounds/:roundId/status', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-round-st';
      const data = await proxyE1(
        'PATCH',
        `/api/v1/admin/rounds/${encodeURIComponent(req.params.roundId)}/status`,
        req.session!.accessToken,
        rid,
        req.body,
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.get('/students/:studentId/rounds/:roundId/result', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-stu-res';
      const data = await proxyE1(
        'GET',
        `/api/v1/admin/students/${encodeURIComponent(req.params.studentId)}/rounds/${encodeURIComponent(req.params.roundId)}/result`,
        req.session!.accessToken,
        rid,
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.get('/students/:studentId/allocations', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-stu-alloc';
      const data = await proxyE1(
        'GET',
        `/api/v1/admin/students/${encodeURIComponent(req.params.studentId)}/allocations${qsFrom(req.query as Record<string, unknown>)}`,
        req.session!.accessToken,
        rid,
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.get('/audit-events', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-audit';
      const data = await proxyE1(
        'GET',
        `/api/v1/admin/audit-events${qsFrom(req.query as Record<string, unknown>)}`,
        req.session!.accessToken,
        rid,
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  router.get('/reconciliation', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'adm-recon';
      const data = await proxyE1(
        'GET',
        `/api/v1/admin/reconciliation${qsFrom(req.query as Record<string, unknown>)}`,
        req.session!.accessToken,
        rid,
      );
      res.json(okEnvelope(data, rid, 'e1'));
    } catch (e) { next(e); }
  });

  // E2 Orchestration
  router.get('/e2/rounds', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'e2-rounds';
      const data = await fetchUpstream(`${config.E2_BASE_URL}/api/v1/rounds`, { requestId: rid, upstream: 'e2' });
      res.json(okEnvelope(data, rid, 'e2'));
    } catch (e) { next(e); }
  });

  router.get('/e2/rounds/:n', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const rid = req.requestId ?? 'e2-round';
      const data = await fetchUpstream(`${config.E2_BASE_URL}/api/v1/rounds/${n}`, { requestId: rid, upstream: 'e2' });
      res.json(okEnvelope(data, rid, 'e2'));
    } catch (e) { next(e); }
  });

  router.post('/e2/rounds/:n/prepare-and-start', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const parsed = prepareStartSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new GatewayError({
          status: 400,
          code: 'VALIDATION_ERROR',
          message: 'roundId and academicYear are required',
          upstream: 'e4',
        });
      }
      const rid = req.requestId ?? 'e2-start';
      const snapshot = await buildRoundSnapshot({
        roundId: parsed.data.roundId,
        roundNumber: n,
        academicYear: parsed.data.academicYear,
        requestId: rid,
      });
      await loadSnapshotIntoE3(n, snapshot, rid);
      const started = await fetchUpstream(`${config.E2_BASE_URL}/api/v1/rounds/${n}/start`, {
        method: 'POST',
        requestId: rid,
        upstream: 'e2',
      });
      res.status(202).json(
        okEnvelope(
          {
            snapshotId: snapshot.snapshotId,
            jobCount: snapshot.students.length,
            roundStatus: started,
          },
          rid,
          'e2',
        ),
      );
    } catch (e) { next(e); }
  });

  router.post('/e2/rounds/:n/cancel', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const rid = req.requestId ?? 'e2-cancel';
      const data = await fetchUpstream(`${config.E2_BASE_URL}/api/v1/rounds/${n}/cancel`, {
        method: 'POST',
        requestId: rid,
        upstream: 'e2',
      });
      res.json(okEnvelope(data, rid, 'e2'));
    } catch (e) { next(e); }
  });

  router.get('/e2/rounds/:n/results', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const rid = req.requestId ?? 'e2-results';
      const page = Math.max(1, Number(req.query.page ?? 1));
      const limit = Math.min(100, Math.max(1, Number(req.query.limit ?? 25)));
      const offset = (page - 1) * limit;
      const items = await fetchUpstream<unknown[]>(
        `${config.E2_BASE_URL}/api/v1/rounds/${n}/results?offset=${offset}&limit=${limit}`,
        { requestId: rid, upstream: 'e2' },
      );
      res.json(okEnvelope({ items, page, limit, hasMore: items.length === limit }, rid, 'e2'));
    } catch (e) { next(e); }
  });

  router.get('/e2/jobs/failed', async (req, res, next) => {
    try {
      const rid = req.requestId ?? 'e2-failed';
      const data = await fetchUpstream(`${config.E2_BASE_URL}/api/v1/jobs/failed`, { requestId: rid, upstream: 'e2' });
      res.json(okEnvelope(data, rid, 'e2'));
    } catch (e) { next(e); }
  });

  // E3 Read-only planner diagnostics with ROUND_NOT_LOADED auto-recovery
  async function withE3Recovery<T>(
    n: number,
    roundId: string | undefined,
    academicYear: string | undefined,
    rid: string,
    fn: () => Promise<T>,
  ): Promise<T> {
    try {
      return await fn();
    } catch (err) {
      if (
        err instanceof GatewayError &&
        err.code === 'ROUND_NOT_LOADED' &&
        roundId &&
        academicYear
      ) {
        const snapshot = await buildRoundSnapshot({
          roundId,
          roundNumber: n,
          academicYear: Number(academicYear),
          requestId: rid,
        });
        await loadSnapshotIntoE3(n, snapshot, rid);
        return await fn();
      }
      throw err;
    }
  }

  router.get('/e3/rounds/:n', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const rid = req.requestId ?? 'e3-plan';
      const data = await withE3Recovery(
        n,
        req.query.roundId as string | undefined,
        req.query.academicYear as string | undefined,
        rid,
        () => fetchUpstream(`${config.E3_BASE_URL}/api/v1/rounds/${n}`, { requestId: rid, upstream: 'e3' }),
      );
      res.json(okEnvelope(data, rid, 'e3'));
    } catch (e) { next(e); }
  });

  router.get('/e3/rounds/:n/jobs', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const rid = req.requestId ?? 'e3-jobs';
      const data = await withE3Recovery(
        n,
        req.query.roundId as string | undefined,
        req.query.academicYear as string | undefined,
        rid,
        () => fetchUpstream(`${config.E3_BASE_URL}/api/v1/rounds/${n}/jobs`, { requestId: rid, upstream: 'e3' }),
      );
      res.json(okEnvelope(data, rid, 'e3'));
    } catch (e) { next(e); }
  });

  router.get('/e3/rounds/:n/proposals/:studentId', async (req, res, next) => {
    try {
      const n = parseRoundNum(req.params.n);
      const rid = req.requestId ?? 'e3-prop';
      const data = await withE3Recovery(
        n,
        req.query.roundId as string | undefined,
        req.query.academicYear as string | undefined,
        rid,
        () =>
          fetchUpstream(
            `${config.E3_BASE_URL}/api/v1/rounds/${n}/proposals/${encodeURIComponent(req.params.studentId)}`,
            { requestId: rid, upstream: 'e3' },
          ),
      );
      res.json(okEnvelope(data, rid, 'e3'));
    } catch (e) { next(e); }
  });

  return router;
}
