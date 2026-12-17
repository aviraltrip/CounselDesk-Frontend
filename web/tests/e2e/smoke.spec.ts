import { expect, test } from '@playwright/test';

test('public routes render and unauthenticated candidate redirects to login', async ({ page }) => {
  await page.goto('/gallery');
  await expect(page.getByRole('heading', { name: 'CounselDesk Design System' })).toBeVisible();

  await page.goto('/candidate');
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByRole('heading', { name: 'Sign in to CounselDesk' })).toBeVisible();
});
