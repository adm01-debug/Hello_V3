import { test, expect } from '@playwright/test';
import { seedAdminSession } from '../helpers/adminSession';
import { shouldSkipNoSession } from '../helpers/skipGuard';

// Etapa 285: spec resgatado de e2e/ (nunca rodava). Rotas conferidas em
// src/routes/protectedRoutes.tsx (:113 /calls, :119 /call-history, :120 /analytics, :126 /recordings).
test.describe('Fluxo de chamadas', () => {
  test.beforeEach(async ({ page, context }) => {
    const seeded = await seedAdminSession(context, page);
    await page.goto('/calls');
    if (await shouldSkipNoSession(page, seeded)) {
      test.skip(true, 'configure E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD para rodar logado');
    }
  });

  test('/calls carrega o softphone unificado', async ({ page }) => {
    await expect(page.getByText(/Softphone/i).first()).toBeVisible();
  });

  test('/call-history carrega', async ({ page }) => {
    await page.goto('/call-history');
    await expect(page).not.toHaveURL(/\/(login|auth)/);
  });

  test('/analytics carrega', async ({ page }) => {
    await page.goto('/analytics');
    await expect(page).not.toHaveURL(/\/(login|auth)/);
  });

  test('/recordings carrega', async ({ page }) => {
    await page.goto('/recordings');
    await expect(page).not.toHaveURL(/\/(login|auth)/);
  });
});