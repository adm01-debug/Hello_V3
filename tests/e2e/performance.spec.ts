import { test, expect } from '@playwright/test';
import { seedAdminSession } from './helpers/adminSession';
import { hasAdminCredentials, shouldSkipNoSession } from './helpers/skipGuard';

test.describe('Dashboard Performance and Lists', () => {
  test('should render call lists efficiently', async ({ page, context }) => {
    const seeded = await seedAdminSession(context, page);
    // Navigating to a page with large lists
    await page.goto('/dashboard');

    if (await shouldSkipNoSession(page, seeded)) {
          test.skip(true, 'Rota protegida — configure E2E_ADMIN_EMAIL/PASSWORD/SESSION_JSON para executar.');
      return;
    }

    // Check if virtualized list is present (if applicable)
    const list = page.locator('main[aria-label="Dashboard principal"]');
    await expect(list).toBeVisible();
    
    // Measure time to first meaningful paint or similar
    const startTime = Date.now();
    await page.waitForSelector('text=Chamadas Recentes', { timeout: 5000 }).catch(() => {});
    const endTime = Date.now();
    
    expect(endTime - startTime).toBeLessThan(2000);
  });
});

test.describe('Edge Function Resilience', () => {
  // Sem login de proposito: com login, cada execucao do CI pagava dez analises de IA na conta de producao.
  test('should refuse rapid requests to analyze-call without session', async ({ request }) => {
    const supabaseUrl = process.env.VITE_SUPABASE_URL ?? process.env.E2E_SUPABASE_URL;
    const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? process.env.E2E_SUPABASE_ANON_KEY;
    // A edge function so existe em um Supabase real; sem o endereco dele, pula.
    if (!hasAdminCredentials() || !supabaseUrl || !anonKey) {
      test.skip(true, 'Sem Supabase real configurado — não há edge function para validar.');
      return;
    }

    const responses = await Promise.all(Array.from({ length: 10 }, () =>
      request.post(`${supabaseUrl}/functions/v1/analyze-call`, {
        headers: { apikey: anonKey },
        data: { transcript: 'Test transcript', callInfo: { phone: '123' } },
      }),
    ));

    expect(responses.map((r) => r.status())).toEqual(Array(10).fill(401));
  });
});
