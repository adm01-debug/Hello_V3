// Regressao (item 023 do catalogo de pendencias, auditoria-pendencias-2026-12-05.md):
// o fallback legado por `service_role` bearer em voip-failover-notifier/index.ts
// comparava `authHeader !== expected` com `!==`, uma comparacao de string comum
// que sai no primeiro byte diferente e vaza o prefixo do segredo por timing.
// Espelha a decisao real de index.ts:24-25 (expected = `Bearer ${supabaseKey}`).

import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { mesmaString } from '../../_shared/constant-time.ts';

const aceitaServiceRole = (authHeader: string, serviceRoleKey: string): boolean =>
  mesmaString(authHeader, `Bearer ${serviceRoleKey}`);

const SERVICE_ROLE = 'sb_service_role_37c9d2e546e841d1a7935b53dce7542c23548c1bc5ce432b';

Deno.test('voip-failover-notifier: aceita o bearer exato do service_role', () => {
  assertEquals(aceitaServiceRole(`Bearer ${SERVICE_ROLE}`, SERVICE_ROLE), true);
});

Deno.test('voip-failover-notifier: rejeita chave errada de mesmo tamanho', () => {
  const trocada = SERVICE_ROLE.slice(0, -1) + (SERVICE_ROLE.at(-1) === 'e' ? 'f' : 'e');
  assertEquals(aceitaServiceRole(`Bearer ${trocada}`, SERVICE_ROLE), false);
});

Deno.test('voip-failover-notifier: rejeita chave com tamanho diferente', () => {
  assertEquals(aceitaServiceRole(`Bearer ${SERVICE_ROLE}extra`, SERVICE_ROLE), false);
});

Deno.test('voip-failover-notifier: rejeita header sem o prefixo Bearer', () => {
  assertEquals(aceitaServiceRole(SERVICE_ROLE, SERVICE_ROLE), false);
});

Deno.test('voip-failover-notifier: rejeita header vazio', () => {
  assertEquals(aceitaServiceRole('', SERVICE_ROLE), false);
});
