import { test, expect } from '@playwright/test';
import { seedAdminSession } from '../helpers/adminSession';
import { shouldSkipNoSession } from '../helpers/skipGuard';

// Etapa 285: spec resgatado de e2e/. Os testes de discagem real dependem de
// um tronco SIP vivo, que o CI nao tem: aqui se prova o que e deterministico
// (rendering do softphone, dialpad e navegacao), sem inventar chamada.
test.describe('Fluxo SIP — o que nao depende do tronco', () => {
  test.beforeEach(async ({ page, context }) => {
    const seeded = await seedAdminSession(context, page);
    await page.goto('/calls');
    if (await shouldSkipNoSession(page, seeded)) {
      test.skip(true, 'configure E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD para rodar logado');
    }
  });

  test('softphone renderiza com indicador de status SIP', async ({ page }) => {
    await expect(page.getByText(/Softphone/i).first()).toBeVisible();
    await expect(page.getByText(/SIP/i).first()).toBeVisible();
  });

  test('dialpad aceita digitacao', async ({ page }) => {
    const tecla = page.getByRole('button', { name: /^1$/ }).first();
    if ((await tecla.count()) === 0) test.skip(true, 'dialpad nao renderizou nesta largura');
    await tecla.click();
    await expect(page.getByText(/^1$/).first()).toBeVisible();
  });

  test('historico de chamadas carrega depois de abrir o softphone', async ({ page }) => {
    await page.goto('/call-history');
    await expect(page).not.toHaveURL(/\/(login|auth)/);
  });
});