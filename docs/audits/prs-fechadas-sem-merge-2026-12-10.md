# PRs fechadas sem merge - o trabalho de outro agente sumiu?

> Auditoria de 10/12/2026 sobre a `main` em `57f3209d`. Objetivo: provar, arquivo a arquivo,
> se alguma das PRs fechadas sem merge carregava funcionalidade que nao existe hoje. A regra da
> sessao e nao perder trabalho parcial de outro agente; entao cada PR foi lida pelo conteudo,
> nao pelo titulo nem pelo historico (squash engana).

## 1. Metodo

1. `gh pr list --state closed` -> **110 PRs sem `mergedAt`**.
2. Heads de branch deletada recuperados com `git fetch origin 'refs/pull/*/head:refs/remotes/pr/*'`
   (**720 refs**): o conteudo existe mesmo que a branch tenha sido apagada.
3. Para cada PR: `mb = merge-base(PR, main)` e `git diff --name-only mb PR` -> **so o que a PR mudou**.
   Comparar o blob do arquivo com a branch inteira da falso positivo (a branch aberta ja contem o trabalho).
4. Para cada arquivo alterado: (a) existe na `main`? (b) cada **linha adicionada** pela PR existe na `main`
   (comparacao literal, linha a linha)?
5. Branch sem PR nenhuma: `git for-each-ref refs/remotes/origin` menos `headRefName` de todas as PRs.

## 2. Resultado

**Nenhuma PR fechada sem merge carregava funcionalidade ausente.** 110/110 explicadas:
60 com todas as linhas adicionadas presentes na `main`, 39 com o conteudo entregue por outro caminho
(renomeacao de arquivo, evolucao posterior, PR substituta) e 11 que so mexiam em docs/lock/env.

### 2.1 Branches sem PR nenhuma (6)

| branch | veredito |
|---|---|
| `claude/banco-final-261206-1200` | 22/29 arquivos identicos na `main`; divergentes: `hold_events_orfaos_ledger`, `policies_to_authenticated_faltantes`, `notifications_source_type_voip_quality` - todos os objetos existem na `main`/producao com nome de arquivo diferente. |
| `claude/feat-recuperacao-239-248-238-261205-1100` | mesmo caso; `..170000_notifications_source_type_voip_quality.sql` virou `..171000_...` na `main`, com `voip_quality_alerts` na lista valida (que e o que a PR acrescentava). |
| `claude/feat-nivel-servico-sem-migration-261205-0200` | diff zero contra a `main`: nada a recuperar. |
| `computador_local`, `contexto`, `origin` | snapshots de outra origem (2833 arquivos divergentes), nao sao trabalho de feature. |

### 2.2 PRs com arquivo ausente na `main` - todas renomeadas ou obsoletas

| PR | arquivo que a `main` nao tem | por que nao e perda |
|---|---|---|
| #459 | `supabase/tests/etapa_225_lock_otimista_rls_test.sql` | o teste **esta na #654** (aberta, aguardando o dono por ser DDL), junto da migration `20261129230000_optimistic_lock_requires_version.sql`. |
| #575 | `20261204220000_etapa022_remove_sip_password_xor.sql` | producao ja nao tem coluna `%sip_password%` (`information_schema.columns`), `_shared/sip-secret.ts` na `main` nao tem `xorCifrar`/`xorDecifrar` e os troncos ja leem do Vault. A migration so existiria para o banco virgem nao recriar a coluna. |
| #573 | `20261205160000_policies_to_authenticated_faltantes.sql` | entregue como `..161000_...` na `main`. |
| #389, #388 | `20261123030000_hold_time_from_events.sql` | entregue como `20261128170000_hold_time_from_events.sql`; producao tem 3 triggers em `hold_events`. |
| #586, #562 | `20261204320000_queue_metrics_service_level_threshold.sql` | coluna `queue_metrics_settings.service_level_threshold_seconds` existe em producao e na `main`, com o teste `queue_metrics_service_level_threshold_rls_test.sql`. |
| #507, #505, #471 | `scripts/audit-baseline.json`, `scripts/check-audit-baseline.mjs` | a `main` tem `scripts/audit-edge-baseline.json` + `scripts/audit-edge-functions.ts`, o mesmo guard com outro nome. |
| #480 | `docs/edge-functions/README.md` (contagens velhas) | catalogo e gerado: regenerado na **#723** (`gerar-catalogo-edges.mjs`), e o guard do CI agora passa. |

### 2.3 PRs cujo arquivo existe mas evoluiu (nao e perda, e evolucao)

- #583/#570/#541/#525 - `AgentQualityRanking.tsx` na `main` usa o RPC `agent_quality_ranking(p_since)`; a PR chamava `get_agent_quality_ranking(p_hours)`. A migration `20261204120000_admin_listagens_agregadas.sql` esta na `main`.
- #586/#562 - `useQueueMetrics.ts` e `useSupervisorPanel.ts` ja leem `service_level_threshold_seconds` da configuracao.
- #571 - `20261205130000_call_sessions_created_at_idx.sql` esta na `main` como etapa 241 (derruba o indice e deixa o guard de divergencia `created_at` x `started_at`).
- #564/#449 - `enforce-sla` e `check-queue-metrics` na `main` usam `tokenCronValido`/`tokenDoBearer` (Vault), acima do que a PR fazia.
- #474/#427/#463/#462/#408/#485 - `ci.yml` e `check-migrations.mjs` na `main` tem o guard e o cache do Deno em versao posterior (um `deno cache` com retry).
- #421 - `email-inbound` ja responde `Corpo nao e JSON valido`; #422 - `_shared/validator.ts` presente.
- #558/#542/#543/#540/#530/#518 - `_shared/scorecard.ts` e `compute-best-time` na `main` tem as mesmas funcoes, com diferenca de comentario.
- #584/#513 - `etapa_238_agregacoes_admin_rls_test.sql` na `main` cobre os mesmos casos (20 linhas ausentes sao `RAISE NOTICE` e comentarios).

### 2.4 Tres coisas que **nao** voltaram, de proposito

1. **#467** - `EndpointsToolbar.tsx` na `main` usa `toLocaleTimeString('pt-BR')` sem `{ hour, minute }`. E formato de exibicao, e a troca para locale foi decisao posterior (achado A-306); voltar reverteria a formatacao.
2. **#449** - 4 `RAISE NOTICE` de `HOLD_TIME` no teste de RLS: instrumentacao de diagnostico, nao regra de negocio.
3. **#471/#485/#501** - bumps de `zod`/`picomatch`/`nanoid`/`react-is` e de `@testing-library/jest-dom`: dependencia so sobe com necessidade.

### 2.5 O que foi resgatado nesta sessao

Nenhum codigo de PR fechada precisou voltar. O que **estava** fora da `main` e voltou:

- **#723** - 22 edges passam a usar `internalErrorResponse` (item 213); o catalogo `docs/edge-functions/README.md` foi regenerado porque o guard do CI compara o arquivo com o inventario.
- **#718** - o fix do achado 237 perdeu a entrada `A-320` do ledger no rebase para a `main` de `57f3209d`; a entrada foi reincluida (mesmo texto do commit original).

## 3. Divergencia entre repo e producao (achado colateral)

`supabase/migrations` na `main` tem 395 arquivos; `supabase_migrations.schema_migrations` em producao
(`cfmlmcdyjuotqobjapng`) para na versao `20261128150000`. **60 migrations do repo nao tem versao registrada.**

Isso **nao** e funcionalidade faltando: 8 objetos amostrados existem em producao - coluna
`voip_trunks.vault_secret_name`, tabela de `webhook_inbox`, coluna `agents.max_concurrent_calls`,
3 triggers em `hold_events`, coluna `queue_metrics_settings.service_level_threshold_seconds`,
constraint `notifications_source_type_check` via `helpers.notification_source_type_valido`.
O `idx_call_sessions_created_at` **nao** existe, que e o correto depois da etapa 241 (a migration o derruba).

Consequencia real: o registro de versoes em producao nao serve como prova de estado - quem auditar
"o que esta no ar" precisa consultar o catalogo (`information_schema`/`pg_constraint`), e o
`banco-virgem.yml`/`apply-migrations.sh` e que garante que o repo aplica do zero.

**NAO VERIFICADO:** nenhuma migration foi reaplicada em banco descartavel nesta auditoria alem do que a CI
ja roda (`Banco descartavel - apply + RLS`).
