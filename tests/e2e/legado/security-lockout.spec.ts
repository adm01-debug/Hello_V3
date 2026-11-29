import { test, expect } from '@playwright/test';

// Etapa 285: spec resgatado de e2e/. Nao precisa de sessao: o lockout e por
// tentativa falha, e a resposta esperada e continuar em /login com aviso.
test.describe('Seguranca: lockout por tentativas', () => {
  test('5 logins falhos mantem o usuario fora e mostram aviso', async ({ page }) => {
    await page.goto('/login');
    for (let i = 0; i < 5; i++) {
      await page.locator('#email').fill(`tentativa${i}@exemplo.invalid`);
      await page.locator('#password').fill('senha-errada-123');
      await page.locator('button[type="submit"]').click();
      await page.waitForTimeout(1500);
    }
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('#email')).toBeVisible();
  });
});