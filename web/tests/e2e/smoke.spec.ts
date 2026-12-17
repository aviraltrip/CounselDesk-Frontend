import { expect, test } from '@playwright/test';

const API = 'http://localhost:4000';

function envelope(data: unknown, upstream: 'e1' | 'e2' | 'e3' | 'e4' = 'e1') {
  return JSON.stringify({
    success: true,
    data,
    error: null,
    meta: { requestId: 'e2e-req', upstream },
  });
}

test('public routes render catalogue and unauthenticated users redirect to login', async ({ page }) => {
  await page.route(`${API}/api/auth/me`, (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({
        success: false,
        data: null,
        error: { code: 'UNAUTHORIZED', message: 'Authentication required', status: 401, requestId: 'r1' },
        meta: { requestId: 'r1', upstream: 'e4' },
      }),
    }),
  );

  await page.route(`${API}/api/catalogue/rounds*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: envelope({
        items: [
          {
            _id: 'r1',
            academicYear: 2026,
            roundNumber: 1,
            name: 'Round 1',
            status: 'OPEN',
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

  await page.route(`${API}/api/catalogue/colleges?*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: envelope({
        items: [{ _id: 'c1', collegeCode: 'NITK', name: 'NIT Surathkal', type: 'GOVERNMENT', location: 'Surathkal' }],
        page: 1,
        limit: 25,
        hasMore: false,
      }),
    }),
  );

  await page.route(`${API}/api/catalogue/colleges/c1`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: envelope({ _id: 'c1', collegeCode: 'NITK', name: 'NIT Surathkal', type: 'GOVERNMENT', location: 'Surathkal' }),
    }),
  );

  await page.route(`${API}/api/catalogue/colleges/c1/branches*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: envelope({
        items: [{ _id: 'b1', programCode: 'CSE', name: 'Computer Science' }],
        page: 1,
        limit: 50,
        hasMore: false,
      }),
    }),
  );

  await page.route(`${API}/api/catalogue/seat-pools*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: envelope({ items: [], page: 1, limit: 25, hasMore: false }),
    }),
  );

  await page.goto('/gallery');
  await expect(page.getByRole('heading', { name: 'CounselDesk Design System' })).toBeVisible();

  await page.goto('/colleges');
  await page.getByRole('link', { name: 'NIT Surathkal' }).click();
  await expect(page).toHaveURL(/\/colleges\/c1/);
  await expect(page.getByText('Computer Science')).toBeVisible();

  await page.goto('/candidate');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Sign in to CounselDesk' })).toBeVisible();

  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login/);
});
