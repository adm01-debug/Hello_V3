# Pendências 2026-07 — Rastreamento das Melhorias do Plano Exaustivo

Fonte: `docs/audits/2026-07-12-backend-audit.md`, `docs/LEVANTA_FUNCIONALIDADES_SISTEMA.md`, ADRs 001–051. Cada linha corresponde a uma onda auto-contida. Atualizar `status` conforme a execução avança.

Legenda de status: 🔴 Pendente · 🟡 Em andamento · 🟢 Concluído · ⚪ Verificado (falso-positivo / já implementado) · ⛔ Bloqueado

## Bloco A — 🔴 Crítico (Segurança / Arquitetura)

| Item | Descrição | Status | Evidência / Nota |
| ---- | --------- | ------ | ---------------- |
| A1 | Corrigir 3 policies RLS `USING/WITH CHECK (true)` (lint 0024) | ⚪ | `SELECT ... FROM pg_policies WHERE (qual='true' OR with_check='true') AND cmd IN ('INSERT','UPDATE','DELETE','ALL')` → **0 linhas** em 2026-07-15. Ondas anteriores (23, 26) já reescreveram os alvos históricos. Os 3 findings 0024 restantes são padrões `SELECT USING (true)` para catálogos públicos, explicitamente aceitos no scorecard-final. |
| A2 | `REVOKE EXECUTE` em funções `SECURITY DEFINER` (lint 0028/0029) | 🟢 | **Corrigido em 2026-11-22 (PR #84), após refutar o registro de 2026-07-15.** Aquele registro dizia "REVOKE em 62 funções", mas a medição em `pg_proc` + `aclexplode(proacl)` mostrou **74 de 75** ainda executáveis por `anon`: o grant vinha de `PUBLIC` (73 OIDs com `grantee = 0`), e `REVOKE ... FROM anon` sozinho não tira privilégio herdado de `PUBLIC`. A migration `20261122183000_hardening_revoke_internal_functions.sql` revoga de `PUBLIC` **e** `anon`. Resultado simulado no banco real: **74 → 21**, sendo as 21 restantes intencionais (helpers de RLS: `has_role`, `has_permission`, `is_admin*`, `is_supervisor`, `get_user_*`, `can_access_agent_data`, `get_profile_role`, `is_active_agent`; e auth pré-login: `check_login_lockout`, `record_failed/successful_login`, `check_dnc`, `check_calling_hours`, `add_to_dnc`, `check_ip_allowed`). `service_role` mantém EXECUTE nas 75. |
| A3 | Refatorar `SecurityAlerts.tsx` (1.560 linhas) | ⚪ | Já reduzido para 251 linhas em ondas anteriores (Header/Filters/Timeline/Drawer/Toolbar/KpiStrip extraídos). |
| A4 | Refatorar demais arquivos >400 linhas | 🟡 | **WebhookHealth ✅** (559→155). **ExtensionsAdmin ✅** (510→198). **ObservabilityDashboard ✅** (482→140). **DNCListManager ✅** (456→94). **LDAPSync ✅** (437→121; extraídos `LDAPConfigTab`, `LDAPMappingTab`, `LDAPLogsTab`, `types`). Próximos: QueueMetricsAlertSettings (430) → NotificationCenter (420). |
| A5 | Reauth centralizado (Context + sessionStorage + HMAC) | 🟢 | `src/contexts/ReauthContext.tsx` — provider único, grant assinado (HMAC-SHA256) em `sessionStorage` com TTL 5 min, reidratação no mount, `withReauth` executa a ação pendente após verificar. `useReauth` é fachada. `ReauthDialog` montado uma vez em `App.tsx`. Gates: revogar sessões (`SessionManagement`), desativar MFA (`TwoFactorAuth`), registrar/remover passkey (`PasskeyManager`). Cobertura: `useReauth.coverage.test.tsx` (13) + `useReauth.grant.test.tsx` (9, HMAC real via `node:crypto.webcrypto`). |

## Bloco B — 🟠 Importante (Dados / Integrações / CI)

| Item | Descrição | Status | Evidência / Nota |
| ---- | --------- | ------ | ---------------- |
| B1 | Particionar `audit_logs`, `call_quality_metrics`, `webhook_flush_metrics`, `rls_audit_logs`, `login_attempts`, `voip_trunk_health_checks` | 🔴 | `pg_partman` mensal + retenção 90 d. |
| B2 | Script CI `scripts/audit-edge-functions.ts` | 🟡 | Implementado no PR #80 (aguardando autorização — regra 8, toca `.github/workflows/ci.yml`). |
| B3 | Índices trigram em `call_sessions.caller_name/phone` | 🟢 | Migration 2026-07-17: `CREATE EXTENSION pg_trgm` + índices GIN `idx_call_sessions_caller_name_trgm`, `..._caller_phone_trgm`, `..._agent_name_trgm`. Acelera ILIKE/substring nas listagens de histórico. |
| B4 | Circuit breaker no cliente Bitrix | 🟢 | `src/lib/bitrix/circuit-breaker.ts` (states closed/open/half-open, threshold 5, cooldown 30s). Integrado em `useBitrix.callBitrixApi`: curto-circuita antes de invocar edge, respeita `circuit_open` do servidor, exibe toast com cooldown remanescente e chama `recordSuccess/Failure` conforme o resultado. |
| B5 | Retry idempotente `whatsapp-inbound` | 🟡 | Implementado no PR #80 (aguardando autorização). |
| B6 | CHECK/enums nas colunas `text` (status/type/severity) | 🔴 | Auditar via `information_schema.columns`. |
| B7 | `usePageVisibility` em Observability/SecurityAlerts/ExtensionsAdmin | 🟢 | Hook `src/hooks/usePageVisibility.ts` criado. Integrado em `useSecurityMonitoringData` (pausa canais `audit-logs-realtime` + `security-alerts-realtime` quando aba oculta e refaz fetch ao voltar) e `useExtensionsOverview` (desliga canal `extensions-overview-realtime` e desabilita `useQuery` enquanto oculto, com `refetchIntervalInBackground: false`). |
| B8 | Whitelist de hosts (SSRF) em edges com egress | 🟡 | Implementado no PR #80 (aguardando autorização). |

## Bloco C — 🔵 Desejável (Observabilidade / Custo)

| Item | Descrição | Status | Nota |
| ---- | --------- | ------ | ---- |
| C1 | SLO/SLI + error budget alerts | 🟢 | `health-check` calcula `error_budget` (burn rate, remaining, status) por componente e emite `slo_budget_exhausted` antes do SLO estourar. `slo-budget.ts` + 11 testes Deno. Visível em `/admin/slo`. |
| C2 | Lifecycle `call-recordings` (cold/delete >180 d) | 🔴 | Job Deno agendado. |
| C3 | Squash das 100 primeiras migrations | 🔴 | `20250101000000_initial_squashed.sql`. |
| C4 | Contratos Deno para 88 edges restantes | 🔴 | Gerar a partir de schemas Zod. |
| C5 | Catálogo público `docs/edge-functions/README.md` | 🔴 | Script AST. |
| C6 | Auditoria de crons `pg_cron` | 🔴 | Desligar órfãos. |
| C7 | Bundle analyze + budget por rota (<200 KB gz) | 🟡 | Implementado no PR #80 (aguardando autorização). |

## Bloco D — 🚀 Produto

| Item | Descrição | Status | Nota |
| ---- | --------- | ------ | ---- |
| D1 | Unified Inbox (WA + SMS + Voz) | 🔴 | View unificada + `/inbox`. |
| D2 | Virtual Fax v2 (OCR Gemini) | 🔴 | `ocr_text` + FTS. |
| D3 | AI-Driven Shift Management | 🔴 | Edge `shift-recommender`. |
| D4 | Coaching Automático (sentimento → trilhas) | 🔴 | Job periódico. |
| D5 | Data Lake connector (BQ/Snowflake) | 🔴 | Edge `datalake-export`. |

## Bloco E — Encerramento

| Item | Descrição | Status | Nota |
| ---- | --------- | ------ | ---- |
| E1 | Este documento (tabela viva) | 🟢 | Criado em 2026-07-15. |
| E2 | Re-linter + re-scorecard pós-plano | 🟢 | `docs/audit/scorecard-final.md` reescrito em 2026-11-22 com números medidos, não herdados: **8,7/10 real** (27 métricas, cada uma com o comando que a mediu). O scorecard anterior declarava 10/10 e estava numericamente obsoleto (dizia 1.527 vitest / 29 Deno / 22 Playwright; o real é 3.278 / 223 / 7). Dois itens impedem o 10 e estão nomeados: HIBP bloqueado por plano e `noUnusedLocals`/`noUnusedParameters` desligados. |

---

## Onda A1 — Log de execução (2026-07-15)

**Objetivo:** eliminar policies `USING (true)`/`WITH CHECK (true)` em INSERT/UPDATE/DELETE/ALL.

**Investigação:**

```sql
SELECT tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE schemaname='public'
  AND cmd IN ('INSERT','UPDATE','DELETE','ALL')
  AND (qual = 'true' OR with_check = 'true');
-- (0 rows)
```

**Conclusão:** nenhum alvo real remanescente. As policies históricas `Allow all ... USING (true)` foram substituídas nas ondas 23 e 26 (ver `mem://features/onda-23-rls-hardening.md` e `mem://features/onda-26-locking-expandido.md`).

Os 3 warnings 0024 remanescentes referem-se a policies `SELECT USING (true)` em catálogos públicos (`skills`, `customer_journey_stages`, `geo_restrictions`, etc.), padrão aceito pela documentação Supabase e reforçado no `docs/audit/scorecard-final.md` como *falso-positivo intencional*.

**Status final:** ⚪ Verificado — sem alteração necessária. Passar imediatamente para **A2** (REVOKE EXECUTE em SECURITY DEFINER).
