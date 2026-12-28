import { test, expect, type Response } from '@playwright/test';
import { seedAdminSession } from './helpers/adminSession';
import { hasAdminCredentials, shouldSkipNoSession } from './helpers/skipGuard';

/**
 * Prova, com SESSÃO REAL e contra o banco real, o que
 * `ramais-badge-colaborador.spec.ts` não consegue provar: que o papel
 * `authenticated` realmente enxerga `rh_colaboradores_espelho`.
 *
 * Por que isto é a prova de RLS: a migration
 * `20261206210000_espelho_colaboradores_dp.sql:47-58` faz
 * `ENABLE ROW LEVEL SECURITY`, cria a policy "Equipe ve o espelho de colaboradores"
 * (`FOR SELECT TO authenticated USING (true)`), revoga tudo de `anon` e concede
 * `SELECT` a `authenticated`. Como anônimo, o PostgREST responde
 * `401 / 42501 permission denied for table` — medido em 2026-12-17. Se o SELECT que
 * a tela dispara com uma sessão autenticada voltar **200**, a policy e o grant estão
 * ativos no banco; se a RLS estivesse barrando `authenticated`, a mesma requisição
 * voltaria 401/403 e a asserção falha.
 *
 * Somente leitura: a tela só faz SELECT ao abrir. Nenhuma escrita, nenhum DDL —
 * `AGENTS.md`: "Diagnóstico = produção só leitura".
 *
 * Só roda à mão, com `E2E_BANCO_REAL=1` e credencial de quem está testando. O CI não entra mais em produção: lá, a
 * mesma regra é conferida no banco por `supabase/tests/etapa_espelho_colaboradores_dp_rls_test.sql`.
 */

/** Rótulos do enum `status` em `public.colaboradores` no DP, medidos em 2026-12-17. */
const VALORES_CRUS_DO_ENUM = ['ativo', 'ferias', 'afastado', 'desligado', 'pendente'];

test.describe('Ramais — espelho do DP com sessão real', () => {
  test('o papel authenticated lê rh_colaboradores_espelho e a tela não mostra enum cru', async ({
    page,
    context,
  }) => {
    test.skip(process.env.E2E_BANCO_REAL !== '1', 'prova de RLS só vale no banco real: rode à mão com E2E_BANCO_REAL=1');
    test.skip(!hasAdminCredentials(), 'sem E2E_ADMIN_EMAIL/E2E_ADMIN_PASSWORD nem E2E_SUPABASE_SESSION_JSON');

    const respostasDoEspelho: Response[] = [];
    page.on('response', (res) => {
      if (res.url().includes('/rest/v1/rh_colaboradores_espelho')) respostasDoEspelho.push(res);
    });

    const semeada = await seedAdminSession(context, page);
    await page.goto('/admin/extensions');
    test.skip(await shouldSkipNoSession(page, semeada), 'sessão não sobreviveu ao boot da SPA');

    // A tela precisa ter montado: coluna de ExtensionsTable.tsx:53.
    await expect(page.getByRole('columnheader', { name: 'Colaborador (DP)' })).toBeVisible({
      timeout: 30000,
    });
    await expect(page.getByLabel('Colaborador do DP').first()).toBeVisible({ timeout: 30000 });

    // A prova de RLS: a requisição ao espelho saiu e NÃO foi negada.
    await expect
      .poll(() => respostasDoEspelho.length, {
        timeout: 30000,
        message: 'a tela não chegou a consultar rh_colaboradores_espelho',
      })
      .toBeGreaterThan(0);

    const statuses = respostasDoEspelho.map((r) => r.status());
    expect(
      statuses.every((s) => s === 200 || s === 206),
      `SELECT em rh_colaboradores_espelho devolveu ${statuses.join(', ')} com sessão autenticada; ` +
        'como anônimo devolve 401/42501, qualquer coisa fora de 200/206 aqui significa que a policy ' +
        'ou o GRANT para authenticated não estão ativos no banco',
    ).toBe(true);

    // Nenhum valor cru do enum pode vazar como rótulo na tela (regressão da #896).
    for (const cru of VALORES_CRUS_DO_ENUM) {
      await expect(
        page.getByText(cru, { exact: true }),
        `o valor cru "${cru}" do enum apareceu na tela em vez do rótulo em PT-BR`,
      ).toHaveCount(0);
    }
  });
});
