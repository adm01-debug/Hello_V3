import { test, expect } from '@playwright/test';
import { seedAdminSession } from '../helpers/adminSession';
import { shouldSkipNoSession } from '../helpers/skipGuard';

// Etapa 285: spec resgatado de e2e/. Rota admin (protectedRoutes.tsx:196),
// titulo em src/pages/ObservabilityDashboard.tsx:78.
test.describe('Observabilidade', () => {
  test.beforeEach(async ({ page, context }) => {
    const seeded = await seedAdminSession(context, page);
    await page.goto('/observability');
    if (await shouldSkipNoSession(page, seeded)) {
      test.skip(true, 'configure E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD para rodar logado como admin');
    }
  });

  test('exibe o titulo Observabilidade', async ({ page }) => {
    await expect(page.getByRole('heading', { name: /Observabilidade/i })).toBeVisible();
  });

  test('aba de Web Vitals existe', async ({ page }) => {
    await expect(page.getByRole('tab', { name: /Web Vitals/i })).toBeVisible();
  });
});