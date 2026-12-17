import { expect, test } from '@playwright/test';

const API = 'http://localhost:4000';

function ok(data: unknown, upstream: 'e1' | 'e2' | 'e3' | 'e4' = 'e1') {
  return JSON.stringify({
    success: true,
    data,
    error: null,
    meta: { requestId: 'adm-e2e', upstream },
  });
}

test('full admin journey: login, health, round transitions, live monitor, results & publish', async ({
  page,
}) => {
  let signedIn = false;
  let roundState: 'DRAFT' | 'OPEN' | 'LOCKED' | 'PROCESSING' | 'COMPLETED' | 'PUBLISHED' = 'PROCESSING';
  let e2State: 'RUNNING' | 'COMPLETED' | 'CANCELLED' = 'RUNNING';
  let monitorPolls = 0;

  const adminAccount = {
    id: 'adm-1',
    role: 'COUNSELLING_ADMIN',
    email: 'admin@example.edu',
    name: 'Demo Admin',
  };

  await page.route(`${API}/api/auth/me`, (route) => {
    if (!signedIn) {
      return route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          data: null,
          error: { code: 'UNAUTHORIZED', message: 'Login required', status: 401, requestId: 'r1' },
          meta: { requestId: 'r1', upstream: 'e4' },
        }),
      });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: ok(adminAccount) });
  });

  await page.route(`${API}/api/auth/admins/login`, (route) => {
    signedIn = true;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({ account: adminAccount, csrfToken: 'csrf-adm' }),
    });
  });

  await page.route(`${API}/api/admin/health/engines`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        e1: { ok: true, data: { status: 'ready' }, error: null },
        e2: { ok: true, data: { engine: 'e2', status: 'ok' }, error: null },
        e3: { ok: true, data: { engine: 'e3', status: 'ok' }, error: null },
      }, 'e4'),
    }),
  );

  await page.route(`${API}/api/catalogue/rounds*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        items: [
          {
            _id: 'r1',
            academicYear: 2026,
            roundNumber: 1,
            name: 'Round 1',
            status: roundState,
            startDate: '2026-12-01T00:00:00.000Z',
            preferenceDeadline: '2026-12-30T00:00:00.000Z',
            endDate: '2026-12-31T00:00:00.000Z',
          },
        ],
        page: 1,
        limit: 25,
        hasMore: false,
      }),
    }),
  );

  await page.route(`${API}/api/admin/e2/rounds`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok([{ round: 1, state: e2State, total: 10, processed: 10, allotted: 8, unallocated: 2, failed: 0, queueDepth: 0 }], 'e2'),
    }),
  );

  await page.route(`${API}/api/admin/e2/rounds/1/prepare-and-start`, (route) =>
    route.fulfill({
      status: 202,
      contentType: 'application/json',
      body: ok({
        snapshotId: 'snap-1',
        jobCount: 10,
        roundStatus: { round: 1, state: 'RUNNING', total: 10, processed: 2, allotted: 2, unallocated: 0, failed: 0, queueDepth: 8 },
      }, 'e2'),
    }),
  );

  await page.route(`${API}/api/admin/e2/rounds/1`, (route) => {
    monitorPolls += 1;
    if (monitorPolls >= 2 && e2State === 'RUNNING') {
      e2State = 'COMPLETED';
      roundState = 'COMPLETED';
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        round: 1,
        state: e2State,
        total: 10,
        processed: e2State === 'COMPLETED' ? 10 : 4,
        allotted: e2State === 'COMPLETED' ? 8 : 4,
        unallocated: e2State === 'COMPLETED' ? 2 : 0,
        failed: 0,
        queueDepth: e2State === 'COMPLETED' ? 0 : 6,
      }, 'e2'),
    });
  });

  await page.route(`${API}/api/admin/e2/jobs/failed`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: ok([], 'e2') }),
  );

  await page.route(`${API}/api/admin/e2/rounds/1/results*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        items: [{ studentId: 'S00001', outcome: 'ALLOTTED', poolId: 'NITK:CSE:OPEN' }],
        page: 1,
        limit: 25,
        hasMore: false,
      }, 'e2'),
    }),
  );

  await page.route(`${API}/api/admin/e3/rounds/1/proposals/S00001`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({ poolId: 'NITK:CSE:OPEN', outcome: 'ALLOTTED', reason: 'SEAT_ALLOTTED' }, 'e3'),
    }),
  );

  await page.route(`${API}/api/admin/rounds/r1/status`, (route) => {
    roundState = 'PUBLISHED';
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        _id: 'r1',
        academicYear: 2026,
        roundNumber: 1,
        name: 'Round 1',
        status: 'PUBLISHED',
        startDate: '2026-12-01T00:00:00.000Z',
        preferenceDeadline: '2026-12-30T00:00:00.000Z',
        endDate: '2026-12-31T00:00:00.000Z',
      }),
    });
  });

  // 1. Admin sign in
  await page.goto('/login');
  await page.getByRole('button', { name: 'Administrator' }).click();
  await page.getByLabel('Admin Email').fill('admin@example.edu');
  await page.getByLabel('Password').fill('secret');
  await page.getByRole('button', { name: 'Sign in as Administrator' }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText('Admin Pipeline Dashboard')).toBeVisible();

  // 2. Rounds wizard -> Load E3 Snapshot & Run E2
  await page.getByRole('link', { name: 'Rounds & Run', exact: true }).click();
  await page.getByRole('button', { name: 'Load E3 Snapshot & Run E2' }).click();
  await expect(page).toHaveURL(/\/admin\/monitor\/1/);
  await expect(page.getByText('COMPLETED')).toBeVisible({ timeout: 10_000 });

  // 3. Results, E3 explainability & Publish
  await page.goto('/admin/results/1');
  await page.getByRole('button', { name: 'Inspect E3 proposal' }).click();
  await expect(page.getByText('E3 Proposal for S00001')).toBeVisible();
  await page.getByRole('button', { name: 'Publish Round' }).click();
  await page.getByRole('button', { name: 'Publish now' }).click();
  await expect(page.getByText('PUBLISHED')).toBeVisible();
});
