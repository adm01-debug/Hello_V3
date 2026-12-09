# 07 — Auditoria exaustiva das 3.263 branches remotas (2026-12-09)

> Pergunta: **sobrou trabalho de algum agente de IA fora da `main`?** Esta rodada refez o inventário do zero,
> porque o documento anterior (07/12) olhava 78 branches e o remoto tem **3.263**.
> Método: comparação de **conteúdo**, nunca de histórico. Para cada linha de cada blob de cada branch foi
> verificado se ela existe em **qualquer** arquivo da `main` (índice com as 134.858 linhas distintas de todos
> os 2.160 blobs da `main`, 13 MB). Linha ausente = candidata a trabalho perdido, e só ela é investigada.

## Inventário

| Métrica | Valor |
|---|---:|
| Branches remotas | 3.263 |
| Com commits não incorporados à `main` | 80 |
| Com alguma linha ausente da `main` | 69 |
| Com linha ausente **em arquivo de código** (`.ts/.tsx/.sql/.mjs/.sh/.yml`) | 53 |
| Arquivos distintos com linha ausente | 56 |
| Arquivos que **não existem** hoje na `main` (renomeados/resgatados com outro nome) | 4 |

## Resultado por arquivo (os 56)

Cada versão distinta de cada arquivo foi comparada com a `main` (`git diff <blob da branch> <blob da main>`).
O número entre parênteses é **linhas que a branch tem e a `main` não tem** / linhas que a `main` tem a mais.

### Arquivos cujo conteúdo da branch é uma versão **anterior** — a `main` evoluiu depois

| Arquivo | Versão na branch | O que a `main` tem a mais | Evidência |
|---|---|---|---|
| `supabase/tests/etapa_238_agregacoes_admin_rls_test.sql` | 3 versões, até `b8c7840b` | 35 linhas: `\gset` com `coalesce`, guarda `agente_id`, `alerts_per_agent` comparado com `agent_quality_ranking` em vez de `2` fixo | `b8c7840b → main` = `-35 +85` (a main corrige o falso vermelho) |
| `src/hooks/useSLA.ts` | 5 versões | A `main` faz a agregação no banco (`get_sla_compliance` com filtro da etapa 112 **dentro da RPC**) e pagina as violações | RPC conferida em produção: `status IN ('open','pending','snoozed','closed') AND sla_resolution_due_at < now()` |
| `supabase/functions/enforce-sla/index.ts` | `01f0abaa` (etapa 151) | Validação do cron agora é `tokenCronValido` + `public.token_cron_valido()` contra o Vault; a branch só comparava o bearer | `main:5-27` |
| `src/hooks/useSecurityAlertNotifications.ts` | `965c5afd` | A `main` troca a paginação de 20.000 linhas pela RPC `security_alert_sources` (DISTINCT no banco) | `main` no `availableSourcesQuery` |
| `src/pages/Status.tsx` + `__tests__/Status.test.tsx` | `30ccc0c3`, `d7eb6206` | A `main` usa `status_trunk_daily` / `status_webhook_daily` (agregação por dia no banco, etapas 240/A-102) | `main` no `load()` |
| `src/components/network/AgentQualityRanking.tsx` | `68613a27` | `alertsPerAgent` calculado no navegador virou `alerts_count` vindo de `agent_quality_ranking()` | SQL da RPC já devolve a coluna |
| `supabase/functions/compute-best-time/index.ts` | `ab30c8ad` (etapa 116) | A `main` usa `patternFromRows` de `_shared/call-patterns.ts` com fuso de operação | import presente na `main` |
| `supabase/functions/_shared/scorecard.ts` | `4e6873e4` | Rubrica única `computeScore` (a branch tinha `computeScorecard`) | renomeação dentro da própria etapa 107 |
| `scripts/ci/apply-migrations.sh` | `a38243f5`, `0ea32cc2` | A `main` tem 918 linhas contra 663/485, com `psql_super`, shims de `pg_cron`/`pg_net` e a remoção do `create extension vector` (que a `postgres:17` do CI não tem) | `main:200-260, 880-919` |
| `.github/workflows/ci.yml` | 4 versões | A `main` tem o job `banco-descartavel` inteiro, que nenhuma dessas versões tem | `jobs:` da main = `quality, security, banco-descartavel` |
| `.github/workflows/inventario-estado-semanal.yml` | `2aa404f0` | A `main` fixa `setup-node@8fccf151` (v7.2.0); a branch tem o pin anterior `949feb2413` (v7.1.0) | `uses:` comparação direta |
| `supabase/functions/validate-geo/index.ts` | `348f68c5` | A `main` corrige a etapa 142: `not_configured` passa a **recusar** | `main:129-166` |
| `scripts/inventario/gerar-catalogo-edges.mjs` | `6e29ab2f` | A branch chama `rg` por `spawnSync` (quebra no runner: `ENOENT`); a `main` faz a busca em Node | `main:29-30` |
| `supabase/migrations/20261205171000_notifications_source_type_voip_quality.sql` | `653987a1` | A `main` mediu a produção e **remove** `geral`, `login_suspeito`, `promo`, `antiga` da lista (o banco recusa os quatro com 23514); produção hoje usa `helpers.notification_source_type_valido()` | `pg_get_constraintdef` em produção |
| `supabase/migrations/20261205000000_abandono_formula_unica.sql`, `supabase/tests/etapa_104_abandono_unico_test.sql` | `0dfb65b3`, `8eb43012` | A `main` passou a contar `missed` como abandono (#739) e o gate da etapa 104 foi reescrito | `src/lib/metrics/queue.ts:30` |
| `supabase/migrations/20261204260000_audit_logs_resource_type_check.sql` | `a9fb3262`, `9672a0fc` | A `main` reduz a lista ao vocabulário realmente usado | `main` do arquivo |
| `supabase/migrations/20250103000000_triggers.sql`, `20261125120000_indices_auditoria_e_busca_contatos.sql`, `20261129150000_queue_metrics_cron.sql` | 2 a 4 versões | Todos os DDL dessas versões estão na `main` via migration com carimbo diferente (resgate do dia 07) | `manifest.json` |
| `scripts/ci/check-csp.mjs`, `seed-rls-fixtures.sh`, `run-rls-tests.sh`, `retencao_logs_rls_test.sql`, `storage_objects_policies_rls_test.sql`, `geo_tables_retroativo_rls_test.sql`, `queue_metrics_service_level_threshold_rls_test.sql`, `check_colunas_tipo_restantes_rls_test.sql`, `call_scorecards_status_rls_test.sql`, `hold_events_orfaos_rls_test.sql` | 1 a 3 versões | Os nomes que a branch usa sem "`_`" (ex.: `throw_ok`, `has_constraint`, `v_sem_fim`) são reescritas da `main`, que reusa helpers do `apply-migrations.sh` | comparação de conteúdo, sem símbolo exclusivo |
| `src/hooks/useContactInsights.ts`, `__tests__/useContactInsights.coverage.test.tsx`, `useScorecards.ts`, `useSupervisorPanel.ts`, `src/routes/protectedRoutes.tsx`, `src/hooks/useContacts.ts` | 1 a 3 versões | Todos migraram para RPC/agregação no banco (etapas 238/239) ou já estão na `main` com a mesma chamada | grep dos símbolos: `INTERACTION_METRICS_WINDOW_DAYS` virou `contact_insights_metrics` |
| `supabase/migrations/20261204220000_check_colunas_governadas.sql`, `20261205161000_policies_to_authenticated_faltantes.sql`, `src/lib/metrics/queue.ts`, `_shared/queue-metrics.ts`, `check-queue-metrics/index.ts`, `pages/OutboundCompliance.tsx` | 1 a 3 versões | Diferença de comentário/literal; a versão da `main` é a decisão vigente | diff de 1 a 4 linhas |

### Arquivos que **não existem** na `main` hoje

| Arquivo (na branch) | Onde o conteúdo vive na `main` | Prova |
|---|---|---|
| `supabase/migrations/20261205090000_hold_events_orfaos.sql` | `20261205010000_hold_events_orfaos.sql` + `20261205091000_hold_events_orfaos_ledger.sql` + `20261208130000_resgatar_funcoes_hold_events_e_exec_sql.sql` | funções e CHECK conferidos **em produção** |
| `supabase/migrations/20261204130000_call_scorecards_status_check.sql` | `20261204310000_call_scorecards_status_check.sql` | `call_scorecards_status_check` existe em produção |
| `supabase/migrations/20261205170000_notifications_source_type_voip_quality.sql` | `20261205171000_notifications_source_type_voip_quality.sql` | mesmo cabeçalho, versão corrigida |
| `supabase/migrations/20261205160000_policies_to_authenticated_faltantes.sql` | as 6 policies do arquivo estão `{authenticated}` em produção | `pg_policies` consultado em 09/12 |

## Só um item ficou pendente — e é DDL de produção

`hold_events_exige_chamada` (o `CHECK (call_session_id IS NOT NULL)` da etapa 068) existe **validado** em
produção, mas **não existe migration nenhuma na `main`** que o crie: `git grep hold_events_exige_chamada
origin/main` só acha a própria auditoria. Em produção convivem duas constraints com o mesmo predicado —
`hold_events_sem_dono_check` (`NOT VALID`, criada pela `20261205010000`) e `hold_events_exige_chamada`
(`VALID`, criada por fora). Um banco criado do zero fica só com a `NOT VALID`, ou seja, **o CI aceita
`hold_event` sem chamada e a produção não** — divergência entre ambientes.

Correção em `supabase/migrations/20261209200000_hold_events_exige_chamada.sql` (idempotente, aborta com
contagem se houver órfão, remove a duplicata `NOT VALID` só depois de garantir a validada; entrada nova no
`supabase/migrations/manifest.json`).

## Arquivamento do que esta auditoria provou obsoleto (2026-12-09)

Esta auditoria **não apagou nada**; o arquivamento veio depois, com a prova por branch já no papel.
Foram **80 branches** para tag remota `arquivo/20261209/orfa-<nome>` e só então removidas do remoto:

| Grupo | Branches | Prova |
|---|---:|---|
| Divergentes catalogadas acima (69 com linha ausente, todas versão anterior ou reescrita) | 76 | tabela de arquivos desta auditoria |
| `claude/fix-aderencia-escala-261209-1400` | 1 | `_shared/adherence.ts`, `adherence_test.ts`, `compute-adherence/index.ts`, `AdherencePanel.tsx`, `useAdherence.ts`, `20261207190000_agent_status_history.sql` têm **blob idêntico** na `main`; `manifest.json`/docs da `main` são superset |
| `claude/feat-espelho-colaboradores-resgate-261208-0330` | 1 | 11 dos 14 arquivos idênticos; `protectedRoutes.tsx` da `main` tem as `roles` que a branch não tem, `types.ts` da `main` tem mais tabelas, `README` regenerado |
| `claude/fix-storage-delete-so-admin-261209-1900` e `claude/fix-storage-delete-admin-261207-0240` | 2 | `20261207030000_storage_delete_so_admin.sql` idêntico; a sonda da `main` tem o passo 7 que a branch não tem |

Mantidas de propósito, por terem PR aberta: `claude/feat-vigia-schema-producao-261209-1330` (#742) e
`claude/docs-vercel-equipe-pro-261209-1315` (#741).

Estado do remoto depois: **5 refs** — `main`, `computador_local`, `contexto` e as duas branches com PR.
Antes eram 3.263. Os commits e arquivos de toda branch removida continuam recuperáveis pelas tags
`arquivo/` (104 do dia 07 + 80 do dia 09).

## Garantia de não perda

- O resgate do dia 07 deixou tag remota `arquivo/20261207/orfa-<nome>` em cada branch absorvida — o registro
  permanente existe. O arquivamento do dia 09 fez o mesmo com `arquivo/20261209/orfa-<nome>`.
- As 4 stashes continuam no disco e seguem o veredito do documento de 07/12 (nenhuma carrega trabalho único).

## Regra que fica

Antes de apagar qualquer branch: `git rev-parse origin/main:<f>` contra `origin/<branch>:<f>` para **cada**
arquivo. Sem isso, "está na main" é suposição. Branch removida sem tag = trabalho perdido.