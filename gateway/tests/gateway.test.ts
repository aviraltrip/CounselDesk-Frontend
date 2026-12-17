import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { clearAllSessions, createSession, getSession, reloadSessionsFromDisk } from '../src/lib/session.js';

describe('E4 Gateway', () => {
  const app = createApp();

  beforeEach(() => {
    clearAllSessions();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns health envelope', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({ engine: 'e4', status: 'ok' });
  });

  it('rejects unauthenticated student and admin requests with 401', async () => {
    const stu = await request(app).get('/api/student/allocations');
    expect(stu.status).toBe(401);
    expect(stu.body.error.code).toBe('UNAUTHORIZED');

    const adm = await request(app).get('/api/admin/e2/rounds');
    expect(adm.status).toBe(401);
    expect(adm.body.error.code).toBe('UNAUTHORIZED');
  });

  it('enforces role boundary: STUDENT cannot access admin routes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: 'e1-stu-access',
          refreshToken: 'e1-stu-refresh',
          tokenType: 'Bearer',
          accessExpiresAt: new Date(Date.now() + 600_000).toISOString(),
          refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          account: { id: 'stu-1', role: 'STUDENT', email: 's1@example.edu', academicYear: 2026 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const loginRes = await request(app)
      .post('/api/auth/students/login')
      .send({ academicYear: 2026, email: 's1@example.edu', password: 'secret' });

    expect(loginRes.status).toBe(200);
    const cookies = loginRes.headers['set-cookie'];
    expect(cookies).toBeDefined();

    const adminRes = await request(app).get('/api/admin/e2/rounds').set('Cookie', cookies);
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe('FORBIDDEN');
  });

  it('enforces CSRF on student mutations', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: 'e1-stu-access',
          refreshToken: 'e1-stu-refresh',
          tokenType: 'Bearer',
          accessExpiresAt: new Date(Date.now() + 600_000).toISOString(),
          refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          account: { id: 'stu-1', role: 'STUDENT', email: 's1@example.edu', academicYear: 2026 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const loginRes = await request(app)
      .post('/api/auth/students/login')
      .send({ academicYear: 2026, email: 's1@example.edu', password: 'secret' });

    const cookies = loginRes.headers['set-cookie'];
    const lockRes = await request(app)
      .post('/api/student/rounds/r1/preferences/lock')
      .set('Cookie', cookies);

    expect(lockRes.status).toBe(403);
    expect(lockRes.body.error.code).toBe('CSRF_INVALID');
  });

  it('prepares E3 snapshot and starts E2 round for COUNSELLING_ADMIN', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          accessToken: 'e1-adm-access',
          refreshToken: 'e1-adm-refresh',
          tokenType: 'Bearer',
          accessExpiresAt: new Date(Date.now() + 600_000).toISOString(),
          refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
          account: { id: 'adm-1', role: 'COUNSELLING_ADMIN', email: 'admin@example.edu' },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const loginRes = await request(app)
      .post('/api/auth/admins/login')
      .send({ email: 'admin@example.edu', password: 'secret' });
    const cookies = loginRes.headers['set-cookie'];
    const csrfToken = loginRes.body.data.csrfToken as string;

    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [{ _id: 'pool-oid-1', college: { code: 'NIT' }, branch: { code: 'CS' }, category: 'GEN', totalSeats: 10, heldSeats: 2 }],
          page: 1,
          limit: 100,
          hasMore: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [{ _id: 'stu-oid-1', studentCode: 'S00001', rank: 1, dateOfBirth: '2007-05-10', verificationStatus: 'VERIFIED', preferencesLocked: true, preferences: [{ poolId: 'NIT:CS:GEN' }] }],
          hasMore: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { loaded: true }, error: null }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ success: true, data: { round: 1, state: 'RUNNING' }, error: null }), {
        status: 202,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const startRes = await request(app)
      .post('/api/admin/e2/rounds/1/prepare-and-start')
      .set('Cookie', cookies)
      .set('X-CSRF-Token', csrfToken)
      .send({ roundId: 'round-oid-1', academicYear: 2026 });

    expect(startRes.status).toBe(202);
    expect(startRes.body.data.jobCount).toBe(1);
    expect(startRes.body.data.roundStatus.state).toBe('RUNNING');
  });

  it('persists and reloads sessions from disk', () => {
    const tmpFile = path.join(os.tmpdir(), `cd-sessions-${Date.now()}.json`);
    const created = createSession({
      accessToken: 'acc-1',
      refreshToken: 'ref-1',
      tokenType: 'Bearer',
      accessExpiresAt: new Date(Date.now() + 600_000).toISOString(),
      refreshExpiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      account: { id: 'adm-9', role: 'COUNSELLING_ADMIN', email: 'a@example.edu' },
    });
    fs.writeFileSync(tmpFile, JSON.stringify({ [created.sid]: created }), 'utf8');
    clearAllSessions();
    expect(getSession(created.sid)).toBeNull();
    reloadSessionsFromDisk(tmpFile);
    expect(getSession(created.sid)?.account.id).toBe('adm-9');
    fs.unlinkSync(tmpFile);
  });
});
