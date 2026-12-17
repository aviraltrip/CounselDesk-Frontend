import { expect, test } from '@playwright/test';

const API = 'http://localhost:4000';

function ok(data: unknown) {
  return JSON.stringify({
    success: true,
    data,
    error: null,
    meta: { requestId: 'stu-e2e', upstream: 'e1' },
  });
}

test('full student journey: login, preference conflict & lock, waiting vs published decision, history', async ({
  page,
}) => {
  let signedIn = false;
  let roundStatus: 'OPEN' | 'PUBLISHED' = 'OPEN';
  let saveCalls = 0;
  let locked = false;
  let savedChoices: Array<{ college: string; branch: string }> = [];
  let decision: 'ACCEPT' | 'RELEASE' | 'REQUEST_UPGRADE' | undefined;

  const studentAccount = {
    id: 'stu-1',
    role: 'STUDENT',
    email: 's1@example.edu',
    name: 'Asha Rao',
    academicYear: 2026,
    studentCode: 'S00001',
    verificationStatus: 'VERIFIED',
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
    return route.fulfill({ status: 200, contentType: 'application/json', body: ok(studentAccount) });
  });

  await page.route(`${API}/api/auth/students/login`, (route) => {
    signedIn = true;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({ account: studentAccount, csrfToken: 'csrf-1' }),
    });
  });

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
            status: roundStatus,
            startDate: '2026-01-01T00:00:00.000Z',
            preferenceDeadline: '2027-12-30T00:00:00.000Z',
            endDate: '2027-12-31T00:00:00.000Z',
            decisionWindowOpen: roundStatus === 'PUBLISHED',
            allowUpgrade: true,
          },
        ],
        page: 1,
        limit: 25,
        hasMore: false,
      }),
    }),
  );

  await page.route(`${API}/api/catalogue/seat-pools*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        items: [
          {
            _id: 'pool-1',
            academicYear: 2026,
            college: { _id: 'c1', collegeCode: 'NITK', name: 'NIT Surathkal' },
            branch: { _id: 'b1', programCode: 'CSE', name: 'Computer Science' },
            category: 'OPEN',
            totalSeats: 10,
          },
        ],
        page: 1,
        limit: 100,
        hasMore: false,
      }),
    }),
  );

  await page.route(`${API}/api/student/rounds/r1/preferences`, (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: ok({ __v: saveCalls, locked, choices: savedChoices }),
      });
    }
    saveCalls += 1;
    if (saveCalls === 1) {
      return route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          data: null,
          error: { code: 'VERSION_CONFLICT', message: 'Version mismatch', status: 409, requestId: 'vc1' },
          meta: { requestId: 'vc1', upstream: 'e1' },
        }),
      });
    }
    savedChoices = [{ college: 'c1', branch: 'b1' }];
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({ __v: 2, locked, choices: savedChoices }),
    });
  });

  await page.route(`${API}/api/student/rounds/r1/preferences/lock`, (route) => {
    locked = true;
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({ __v: 2, locked: true, choices: savedChoices }),
    });
  });

  await page.route(`${API}/api/student/rounds/r1/result`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        _id: 'alloc-1',
        roundId: 'r1',
        roundNumber: 1,
        outcome: 'ALLOTTED',
        reason: 'SEAT_ALLOTTED',
        collegeName: 'NIT Surathkal',
        branchName: 'Computer Science',
        category: 'OPEN',
        decision,
      }),
    }),
  );

  await page.route(`${API}/api/student/allocations/alloc-1/decisions`, (route) => {
    decision = 'REQUEST_UPGRADE';
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        _id: 'alloc-1',
        roundId: 'r1',
        roundNumber: 1,
        outcome: 'ALLOTTED',
        reason: 'SEAT_ALLOTTED',
        collegeName: 'NIT Surathkal',
        branchName: 'Computer Science',
        category: 'OPEN',
        decision,
      }),
    });
  });

  await page.route(`${API}/api/student/allocations?*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: ok({
        items: [
          {
            _id: 'alloc-1',
            roundNumber: 1,
            outcome: 'ALLOTTED',
            reason: 'SEAT_ALLOTTED',
            collegeName: 'NIT Surathkal',
            branchName: 'Computer Science',
            decision: 'REQUEST_UPGRADE',
          },
        ],
        page: 1,
        limit: 25,
        hasMore: false,
      }),
    }),
  );

  // 1. Sign in as student
  await page.goto('/login');
  await page.getByLabel('Email').fill('s1@example.edu');
  await page.getByLabel('Password').fill('secret');
  await page.getByRole('button', { name: 'Sign in as Candidate' }).click();
  await expect(page).toHaveURL(/\/candidate$/);
  await expect(page.getByText('VERIFIED', { exact: true })).toBeVisible();

  // 2. Preference builder: add choice, hit VERSION_CONFLICT, reload, save & lock
  await page.getByRole('navigation', { name: 'Portal sections' }).getByRole('link', { name: 'Choice filling' }).click();
  await page.getByLabel('Select college and branch').selectOption('pool-1');
  await page.getByRole('button', { name: 'Add choice' }).click();
  await page.getByRole('button', { name: 'Save order' }).click();
  await expect(page.getByText('Version conflict detected')).toBeVisible();
  await page.getByRole('button', { name: 'Reload latest' }).click();
  await expect(page.getByText('Version conflict detected')).toBeHidden();

  await page.getByLabel('Select college and branch').selectOption('pool-1');
  await page.getByRole('button', { name: 'Add choice' }).click();
  await expect(page.getByText('NIT Surathkal — Computer Science', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save order' }).click();
  await page.getByRole('button', { name: 'Lock preferences' }).click();
  await page.getByRole('button', { name: 'Lock now' }).click();
  await expect(page.getByText('LOCKED')).toBeVisible();

  // 3. Waiting state before PUBLISHED
  await page.getByRole('link', { name: 'Allotment & decision' }).click();
  await expect(page.getByText('Waiting for result publication')).toBeVisible();

  // 4. Published result & REQUEST_UPGRADE decision
  roundStatus = 'PUBLISHED';
  await page.reload();
  await expect(page.getByText('NIT Surathkal')).toBeVisible();
  await page.getByRole('button', { name: 'Request Upgrade' }).click();
  await page.getByRole('button', { name: 'Submit decision' }).click();
  await expect(page.getByText('Submitted decision: REQUEST_UPGRADE')).toBeVisible();

  // 5. History
  await page.getByRole('link', { name: 'History' }).click();
  await expect(page.getByText('Allocation History')).toBeVisible();
  await expect(page.getByText('NIT Surathkal')).toBeVisible();
});
