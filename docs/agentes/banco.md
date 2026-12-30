# Banco de dados — referência para agentes

Ler quando for rodar SQL, criar/aplicar migration, montar Postgres local ou auditar o ledger.
Resumo das regras no `AGENTS.md`; aqui está o detalhe.

## Onde se trabalha

| Situação | Banco | Como |
|---|---|---|
| Diagnóstico | **produção, só leitura** | hoje **indisponível** por rede/MCP (abaixo) — sem acesso, o veredito é `NÃO VERIFICADO` |
| Migration nova | arquivo em `supabase/migrations/` | PR → merge → deploy do código → apply |
| Teste de comportamento de banco | **Postgres descartável** | nunca no banco oficial |
| Migration destrutiva, segredos, rotação de chaves | **só com o dono do projeto** | — |

1. **O front só fala com o banco por `VITE_SUPABASE_URL` + `VITE_SUPABASE_PUBLISHABLE_KEY`**
   (`src/integrations/supabase/client.ts:5-12`) e **lança exceção** se faltarem — não há fallback nem desvio
   para banco local. O `.env` versionado no repo é o que faz o build do CI passar; o servidor de
   desenvolvimento aponta para **produção**, confira antes de testar tela.
2. **O `.env` está rastreado pelo Git** (`git ls-files .env` → `.env`; o `.gitignore` não tem entrada para
   ele). As três variáveis ali são publicáveis por design (`VITE_SUPABASE_PROJECT_ID`,
   `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL`) — é higiene ruim, não incidente. O incidente está
   em `scripts/` (abaixo).
3. **O ambiente não é reconstruível a partir do repositório.** `geo_settings`, `geo_restrictions` e
   `geo_access_logs` existem em `src/integrations/supabase/types.ts` e são usadas em produção
   (`src/hooks/useGeoBlocking.ts`, `supabase/functions/validate-geo/`), mas **nenhuma migration as cria**
   (`grep -riE 'CREATE TABLE[^;]*geo_' supabase/migrations/*.sql` → 0). Cinco migrations fazem
   `DROP POLICY IF EXISTS … ON public.geo_*`, que aborta contra relação inexistente. Logo `supabase db reset`
   a partir do Git **não** reproduz o banco.

## Banco OFICIAL

| O que | Valor |
|---|---|
| Projeto Supabase | **`cfmlmcdyjuotqobjapng`** — "Hello - V3" (Supabase **Cloud**) |
| Declarado em | `supabase/config.toml:1`; confirmado por `supabase/.temp/linked-project.json` |
| URL | `https://cfmlmcdyjuotqobjapng.supabase.co` |
| Dashboard | https://supabase.com/dashboard/project/cfmlmcdyjuotqobjapng |
| Organização | `ociubxjrvookukkejdfm` |
| MCP para SQL | **não existe nesta sessão** (ver abaixo) |

### Acesso ao banco — limite real, não opcional

- **Nenhum MCP carregado aponta para este projeto.** Os MCPs Supabase disponíveis respondem
  `pgxfvjmuubtbowutlide` e `doufsxqlfjyuvxuezpln` (`get_project_url`) — são **outros sistemas**. O MCP
  `SUPABASE - ZAPP WEB V2 - MCP` é de outro repositório. Conferir sempre qual MCP carregou antes de rodar SQL.
- **O host é bloqueado pela política de rede do ambiente de nuvem:**
  `curl https://cfmlmcdyjuotqobjapng.supabase.co/rest/v1/` devolve `000` (mesmo resultado para
  `dyibdjwuoibwwpidgsxu`; `api.github.com` devolve `200` no mesmo ambiente).
- **Consequência:** tudo sobre o runtime do banco — tabelas povoadas vs. vazias, RLS efetivamente ativa,
  execução e falha de jobs `pg_cron`, migrations aplicadas vs. versionadas, uso real de qualquer feature —
  é **`NÃO VERIFICADO`**. Não escreva conclusão sobre estado de banco sem acesso; diga que falta acesso.

### Bancos que NÃO são deste projeto (não escrever neles)

- **`dyibdjwuoibwwpidgsxu`** — projeto Supabase anterior (migração "Banco Lovable → Supabase Hello - V3").
  **Não é o banco atual.** Os endereços de edge function que apontavam para ele (migration
  `20260723114001_…:13/:50`) foram reapontados para `cfmlmcdyjuotqobjapng` — ver migration
  `20261114090557_03f46714-a672-4d6b-8aff-1092a99dfdd8` (aguarda aplicação).
- `pgxfvjmuubtbowutlide` e `doufsxqlfjyuvxuezpln` — bancos de **outros sistemas**, alcançáveis pelos MCPs
  desta sessão. Nunca aplicar migration neles a partir deste repo.

### ✅ Chave `service_role` de produção — **removida do versionamento**

**Estado medido em 29/11/2026 (etapa 288):** nenhum script carrega mais um JWT `service_role` de produção.
O `grep` por `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9` em `scripts/` acha apenas **fixtures dos próprios
detectores** (`scripts/ai-context/cenarios.mjs:120` e `scripts/audit-edge-functions.ts:127`), que usam um
payload fictício (`"sub":"1234567890"`) para testar a detecção.

Histórico (mantido porque a revogação continua válida): sete scripts — `check-data.mjs`,
`test-api-direct.mjs`, `test-auth-flow.mjs`, `test-authenticated-queries.mjs`, `test-call-volume-rpc.mjs`,
`test-dashboard-rpcs.mjs`, `test-validate-ip.mjs` — carregavam um JWT com `role=service_role` e
`ref=cfmlmcdyjuotqobjapng`.
`rejectUnauthorized: false`.

- Essa chave **ignora toda a RLS**. Está no histórico do Git: apagar o arquivo **não** revoga a chave —
  só rotação no painel do Supabase resolve, e isso é decisão do dono.
- Nenhum dos 17 scripts soltos em `scripts/` é chamado por `package.json`; o CI chama apenas
  `codemod-safe-number.mjs` e `guard-edge-numeric.mjs`. São órfãos: risco sem contrapartida de utilidade.
- **Não execute esses scripts e não copie o padrão.** Chave de serviço vive em secret de edge function.

## Estrutura medida (a partir do repositório, 2026-11-08)

| O que | Quanto | Fonte |
|---|---|---|
| Migrations | **207** arquivos `.sql` | `ls supabase/migrations/*.sql \| wc -l` |
| Tabelas em `types.ts` | **159** (+ 1 view, 54 functions) | `src/integrations/supabase/types.ts` |
| Tabelas distintas com `ENABLE ROW LEVEL SECURITY` | **160** | grep normalizado nas migrations |
| `CREATE POLICY` | **714** | grep nas migrations |
| Jobs `cron.schedule` | **7** (`daily-cleanup-old-logs`, `data-lake-flush-daily`, `quarterly-reset-index-stats`, `weekly-bloat-monitor`, `weekly-idle-index-monitor`, `weekly-pgss-reset`, `weekly-vacuum-analyze-hot-tables`) | grep nas migrations |

`data-lake-flush-daily` está **pausado** desde a migration `20261229120000_exportacao_diaria_parada.sql`
(o registro continua em `cron.job`, com `active = false`); religar só com ordem do dono, por
`supabase/voltas/20261229_exportacao_diaria_parada.sql`. Guarda: `supabase/tests/exportacao_diaria_parada_rls_test.sql`.

Contagem estática de RLS é **limite inferior por construção**: existe migration que cria policy em runtime
via `format('CREATE POLICY %I …')` (`supabase/migrations/20260711192700_…`).

## Regras de migration

1. **Ordem obrigatória: arquivo → PR → merge em `main` → deploy do código → apply.** Nunca DDL a partir de
   branch aberta. `REVOKE`, `DROP`, rename ou mudança de contrato de função usada pelo front/edges: **nunca**
   antes do deploy do código correspondente.
2. **Versão sem colisão:** o nome segue o padrão do CLI do Supabase (`AAAAMMDDHHMMSS_<slug>.sql`). Antes de
   criar arquivo, no mesmo turno: `ls supabase/migrations | tail`, e busca de PRs abertas tocando
   `supabase/migrations/`. Sessões paralelas (e o Lovable) commitam no mesmo repo — re-sync antes de editar.
3. **O ledger ao vivo é a verdade.** Nunca renomeie um arquivo para outra versão "para resolver" colisão: se
   o slot já foi aplicado, o arquivo fica com a versão que tem lá. Rename = delete + create em commits
   separados. O repositório **não** versiona nenhuma consulta ao ledger
   (`grep -rl supabase_migrations supabase/migrations` → 0) — confirme o estado real por
   `pg_get_functiondef`/`pg_indexes`/`pg_constraint` quando houver acesso.
4. **Toda tabela nova nasce com RLS** (`ALTER TABLE … ENABLE ROW LEVEL SECURITY` + policies por papel no
   mesmo arquivo) e com entrada em `src/integrations/supabase/types.ts` regenerada. Tabela sem migration é o
   defeito R5 deste repo — não aumente a conta.
5. **Nada de `CREATE INDEX CONCURRENTLY`** quando o DDL for aplicado por gateway que envolve em transação;
   use `CREATE INDEX` simples.
6. **Função `SECURITY DEFINER` nasce com `REVOKE ALL … FROM PUBLIC, anon`** e `GRANT EXECUTE` apenas ao papel
   que precisa — foi o trabalho do item A2 de `docs/audits/pendencias-2026-07.md`; regressão aqui reabre o
   lint 0028/0029.
7. **Não embuta URL de projeto nem JWT em migration.** É o defeito do `20260723114001_…` (cron apontando para
   outro projeto, com `anon` em texto claro). Use `current_setting`/cofre, ou deixe o agendamento fora do SQL.
8. Ao mexer em policy de tabela já existente, leia primeiro as policies vigentes nas migrations
   (`grep -rn "ON public.<tabela>" supabase/migrations/`): há tabelas com várias rodadas de reescrita, e a
   última a rodar é a que vale.

## A integração do Supabase no GitHub não pode destravar (27/12/2026)

Ela tenta aplicar migrations na produção a cada entrada na `main` e só para porque falta na pasta a `20261123030000`. **Não
crie nem restaure esse arquivo**, nem mexa em `supabase_migrations.schema_migrations`. Quem aplica é o `migrations.yml`. O
*Supabase Preview* vermelho na `main` é isso, e é esperado. Detalhes: `docs/banco/aplicadas-sem-arquivo/README.md`.

## Migrations conhecidas como não reaplicáveis (etapa 131)

Um banco novo a partir do repositório exige que a sequência rode do zero. As migrations abaixo não
rodam sozinhas num banco vazio e **não podem ser editadas** — já foram aplicadas, e o ledger guarda a
versão, não o conteúdo:

- `20260404151943_4d4acd99-….sql:87-90` — quatro `ALTER POLICY` em `geo_*`. Na sequência atual os alvos
  existem (`20260315143858` cria três delas, `20260315143859:8` cria a quarta e `20260404153313:22` a
  remove depois), então a ordem de timestamp resolve; a guarda idempotente é
  `20261127270000_geo_policies_idempotente.sql`, que passa também em banco sem as tabelas. A lista
  completa e o harness de banco descartável são as etapas 134 e 053.
- `ALTER POLICY` **não** tem `IF EXISTS`; `DROP POLICY`, `CREATE TABLE` e `CREATE INDEX` têm — usar
  sempre, e nunca escrever DDL contra o estado de produção como se ele fosse a sequência versionada.

## Exclusão de conta (LGPD) — apurado em 2026-11-24

Etapa 132 do plano. Desfecho **(a)**: a correção de FK de
`supabase/migrations/20261123010000_fix_user_delete_cascade.sql` **está aplicada** no projeto oficial
(`cfmlmcdyjuotqobjapng`). O que sobra do A-092 é só `src/integrations/supabase/types.ts` — etapa 136.

| Verificação | Resultado |
|---|---|
| `to_regclass` das 6 tabelas do A-092 (`call_records`, `entity_versions`, `migration_rollbacks`, `queue_items`, `saved_filters`, `schema_migrations`) | todas existem em `public` |
| `SELECT version FROM supabase_migrations.schema_migrations WHERE version='20261123010000'` | `20261123010000` presente no ledger |
| FK de `saved_filters` para `auth.users` | `saved_filters_user_id_fkey` com `ON DELETE CASCADE` |
| FK de `entity_versions` para `auth.users` | `entity_versions_changed_by_fkey` com `ON DELETE SET NULL` |
| `auth.users` | 10 usuários (baseline antes e depois do teste) |

Teste funcional do caminho de exclusão — usuário de teste `4a56062b-1fdb-42e2-bce4-e158d75b3bb5` com
1 `user_profiles`, 1 `saved_filters` e 1 `entity_versions.changed_by` apontando para ele:

1. `DELETE FROM auth.users WHERE id = …` → **sem erro** (não devolve 500);
2. depois: `auth.users` 0, `user_profiles` **0** e `saved_filters` **0** (CASCADE), e a linha de
   `entity_versions` **sobreviveu** com `changed_by IS NULL` (SET NULL — a trilha de auditoria é
   preservada, que é o comportamento desejado);
3. linhas de teste apagadas e baseline restaurado (10 usuários, 5 perfis, 0 versões de teste).

Consultas feitas pela Management API (`POST /v1/projects/<ref>/database/query`), que roda sem RLS. Esta
apuração libera as etapas 133 e 136.

Reconferido em 2026-11-26 com gate que fica no repositório, para não depender de consulta avulsa:
`supabase/tests/probe_132_lgpd_entity_versions_rls_test.sql` (somente leitura) roda no
`migrations.yml modo=verificar`. Ele reconfirma o desfecho **(a)**, confirma que as 7 FKs do arquivo
estão `SET NULL` e mede o que a apuração anterior não mediu: **nenhuma FK apontando para `auth.users`
em schema nenhum do banco bloqueia o DELETE** (`NO ACTION`/`RESTRICT`: 0; 22 `CASCADE` + 18 `SET NULL`).
Como a sonda roda em todo `modo=verificar`, essa condição vira regressão detectável no CI.

## Testes de RLS — não confie nos que existem

`src/__tests__/rls/` (7 arquivos) **não toca banco nem mock de PostgREST**: declara uma matriz literal e
asserta que a matriz contém os próprios valores (`contacts.test.ts:11-36`, `rls-policies.test.ts:28-56`).
Não podem detectar regressão de RLS. Teste de RLS que vale lê a migration ou roda contra Postgres
descartável — ao mexer em RLS, não aceite essas suítes como evidência.

## O que se apaga e o que se guarda (27/12/2026)

- **Regra do dono: guardar tudo, para sempre.** Se uma tabela pesar um dia, a saída é mover para arquivo, e não apagar.
- **Registro não se apaga:** login, bloqueio de conta, pedido (`rate_limit_logs`), alerta, auditoria, conferência de acesso,
  conflito de edição, evento recebido de fora, qualidade da ligação. Desde a `20261227090000` o banco recusa apagar e
  esvaziar os de login, bloqueio, auditoria, segurança e pedido, até com a chave do servidor.
- **Nenhuma limpeza por prazo está ligada.** `daily-cleanup-old-logs` parou na `20261227085000`; `retencao_logs_diaria` e a
  limpeza manual das configurações, na `20261227113000`. Guarda: `supabase/tests/retencao_parada_rls_test.sql`.
- Ainda sai sozinho só o que é infraestrutura: histórico do agendador com mais de 30 dias (`cron-watchdog-hourly`, a partir
  de 19/01) e resposta bruta de chamada interna (`net._http_response`, que o próprio Supabase apaga em 6 horas).
- Tabela nova que cresce entra em um dos dois grupos; na dúvida, é registro. Limpeza só por `retencao_apagar_lote`, que
  recusa o que não estiver na lista. Prova: `supabase/tests/registros_nao_se_apagam_rls_test.sql`.
- Pausadas pela `20261227020000`, com a volta em `supabase/voltas/20261227_registros.sql`.

## Teste de banco nunca escreve na produção (27/12/2026)

- Todo `supabase/tests/*_rls_test.sql` roda no banco descartável (`ci.yml`). Na produção (`migrations.yml`: PR que mexe em
  migration ou teste, toda segunda e modo `verificar`) rodam só os de `scripts/ci/testes-em-producao.txt`, com a sessão em
  somente leitura.
- Transação revertida não é desculpa: `drop`, `delete` e `alter` travam tabela em uso, e `dblink` grava fora dela.
- Teste novo não entra na lista sozinho. Só entra se não escreve; o CI reprova o que escrever.

## Placar semanal da gamificação — contrato medido em 2026-11-27

O placar de `agent_weekly_stats` é escrito por **uma** RPC, `public.increment_weekly_stats(...)`
(migration `20261127250000` + correção `20261127260000`), nunca por `insert`/`update` no cliente:
duas gravações simultâneas da mesma semana colidiam no `UNIQUE(agent_id, week_start)`, o `23505` era
descartado e os pontos da semana se perdiam.

| Situação | Resultado |
|---|---|
| Primeira gravação da semana | 1 linha; médias ausentes viram **0** (mesmo contrato do DEFAULT) |
| Gravação seguinte | mesmos contadores **somam** na linha existente (1 instrução, sem leitura antes) |
| Média enviada | **substitui** o valor da linha |
| Média ausente (`null`) | **preserva** o valor da linha — no ramo de update o que decide é o parâmetro, não o valor inserido |
| Incremento negativo | erro `increment_weekly_stats: incremento negativo nao e aceito` |
| Tela (`anon` e `authenticated`) | sem `EXECUTE` e sem gravar na tabela: só o servidor soma (`20261229110000`) |
| Medalha dada ou tirada | o banco soma, ou desconta, os pontos dela na semana (gatilho `medalha_soma_pontos`) |

Gate: `supabase/tests/increment_weekly_stats_rpc_rls_test.sql` (6 passos) pelo `migrations.yml modo=verificar`.


## Ponteiros polimórficos — contrato medido em 2026-11-27

Etapa 129 do plano (achado A-127). Três colunas apontam para tabelas diferentes conforme a coluna de tipo
ao lado, e essas colunas de tipo eram `text` sem `CHECK` (A-125). O contrato vivia só no código que
escreve; agora está no banco (`COMMENT ON COLUMN`, migration `20261127220000_polymorphic_pointer_comments.sql`)
e aqui. Os conjuntos abaixo são os **valores reais em produção**, levantados pela sonda
`supabase/tests/probe_129_polymorphic_rls_test.sql` (run 45865868536) — não o que o TypeScript promete.

### `audit_logs.resource_type` → `audit_logs.resource_id`

`resource_id` é `text` e **não tem FK**: o tipo escolhe a tabela. Quem grava é
`public.log_audit_event(p_action, p_resource_type, p_resource_id, p_details)`, sem validar nada.

| `resource_type` | Linhas | Destino de `resource_id` |
|---|---:|---|
| `contacts` | 107 | `public.contacts.id` |
| `SYSTEM` | 100 | sem tabela — evento de sistema |
| `user_profiles` | 78 | `public.user_profiles.id` |
| `agents` | 20 | `public.agents.id` |
| `contact` | 8 | `public.contacts.id` — **mesma tabela**, grafia antiga |
| `user_roles` | 6 | linha de `public.user_roles` |
| `consent_record` | 3 | `public.consent_records.id` (o tipo é singular, a tabela é plural) |
| `webhook` | 3 | sem tabela (`webhook_secrets` é config, não o alvo) |
| `edge_function` | 3 | sem tabela — nome da função |
| `call_recordings` | 3 | `public.call_recordings.id` |
| `api_endpoint` | 2 | sem tabela — rota |
| `voip_trunks` | 2 | `public.voip_trunks.id` |
| `system` | 2 | sem tabela — **mesma ideia de `SYSTEM`**, grafia minúscula |
| `call_transcription` | 1 | `public.call_transcriptions.id` (singular × plural) |
| `call_analysis` | 1 | `public.call_analyses.id` (singular × plural) |

Duas inconsistências reais aparecem aí e **não foram normalizadas** (a normalização é a etapa 139, que só
então pode pôr o `CHECK`): `contacts` × `contact` e `SYSTEM` × `system`. Qualquer consulta que cruze
`resource_id` com a tabela de destino precisa tolerar as duas grafias.

**Não ponha `CHECK` em `audit_logs.resource_type` nem em `notifications.source_type`** (etapa 139). O valor é
texto livre em toda a cadeia: `logAuditEvent({ resourceType: string })` (`src/lib/audit/index.ts:23`) e o RPC
`log_audit_event` gravam sem validar. Já existem valores usados pelo código que **nunca** apareceram no banco
porque a tela correspondente não rodou ainda: `extension_bulk` (`src/hooks/useExtensionAudit.ts:31`) e
`system_maintenance` (`src/components/settings/SystemMaintenancePanel.tsx:32`). Um `CHECK` derivado do que foi
observado faria esses dois caminhos falharem, e o erro é só registrado no console (`src/lib/audit/index.ts:38`)
— a trilha de auditoria desapareceria em silêncio. Se algum dia houver restrição aqui, ela tem de ser
alimentada por uma tabela de tipos (`audit_resource_types`), não por um `IN (...)` fixo.

### `notifications.source_type` → `notifications.source_id`

Aqui o tipo **não é nome de tabela**: é o marcador do produtor da notificação.

| `source_type` | Linhas | Significado de `source_id` |
|---|---:|---|
| `cron_health` | 16 | nome do job monitorado |
| `optimistic_lock_hotspot` | 3 | tabela com conflito de versão |
| `idle_index_hotspot` | 1 | nome do índice sem uso |

### `optimistic_lock_conflicts.table_name` → `optimistic_lock_conflicts.record_id`

| `table_name` | Linhas | `record_id` |
|---|---:|---|
| `deals` | 4 | PK da linha de `public.deals` |
| `contacts` | 3 | PK da linha de `public.contacts` |

O gate `supabase/tests/polymorphic_pointer_comments_rls_test.sql` falha se algum desses comentários sumir e
também se alguém criar `CHECK` nessas colunas antes da etapa 139.




## Feriado e horário de discagem — contrato medido em 2026-11-27

`public.check_calling_hours(p_region_code text default 'BR')` decide se a discagem é permitida agora
(`SECURITY DEFINER`, `search_path = public`). O comentário da própria função carrega o contrato; o
resumo:

| Situação | Resultado |
|---|---|
| Sem `calling_hours_config` ativa para a região nem `BR` | `can_call: false` — **fail-closed** (etapa 035) |
| `holidays.date` = hoje, com `is_national` ou `region_code` da região | bloqueia se `holidays_allowed = false` |
| `holidays.recurring = true` com **mesmo mês e dia** de qualquer ano | bloqueia igual (etapa 122) |
| `holidays.recurring = false` de outro ano | **não** bloqueia — a data exata manda |
| Feriado móvel (Carnaval, Páscoa, Corpus Christi) | **não é calculado** — precisa ser cadastrado por ano com `recurring = false` |

Gate: `supabase/tests/recurring_holidays_rls_test.sql` (prova os 4 primeiros casos e que o contrato está
escrito na função e na coluna). Não confunda com `calling_hours_fail_closed_rls_test.sql`, que prova o
fail-closed da 035.


## Fila do CRM — gatilho medido em 2026-11-26 (etapa 083)

`public.crm_sync_queue` é a fila que a tela de integração do Bitrix alimenta (produtores: `useBitrix.ts`
createLead e registerCall). A **única** processadora é a edge `sync-crm-queue`; até a etapa 083 nada a
agendava, então o item ficava em `pending` para sempre.

Contrato do job (migration `20261128123000_crm_sync_queue_cron_guard.sql`, ajuste da
`20261128110000_crm_sync_queue_cron.sql`):

| Peça | Valor |
|---|---|
| Job | `cron.schedule('crm-sync-queue', '*/5 * * * *', ...)` |
| Condição | só faz `net.http_post` se existe linha com `status in ('pending','failed')` e `next_retry_at <= now()` e `attempts < 5` — mesma condição que a edge aplica |
| URL | `public.edge_function_url('sync-crm-queue')` (host vem do Vault; nunca literal) |
| Autorização | `Authorization: Bearer <crm_sync_cron_token do Vault>`; a edge confere com `public.token_cron_valido(text,text)` usando a service_role dela |
| Verificação | `verify_jwt = false` em `supabase/config.toml` — o bearer do cron é opaco, o gateway recusaria antes da edge |
| Rotação | `vault.update_secret(...)`; **não** existe cópia em env var da edge, então não há par fora de sincronia |

Por que o token vive só no Vault: os 5 crons de 2026-11-22 guardam o mesmo segredo no Vault **e** numa env
var da edge; um par desalinhado derruba o job em 401 silencioso (foi assim que a purga de
`optimistic_lock_conflicts` ficou anos parada — `supabase/config.toml:1-8`). Aqui a edge pergunta ao banco,
então rotacionar não exige redeploy.

Gates: `supabase/tests/crm_sync_queue_cron_rls_test.sql` (segredo + função + grants + job + RLS da fila) e
`supabase/tests/cron_credentials_rls_test.sql`, que passa a listar `job: crm-sync-queue jwt=f host=f`.

Estado em produção em 2026-11-26: os dois jobs estão aplicados e o tick roda (`cron.job_run_details`,
`succeeded`), mas a versão da edge em produção ainda é a anterior (exige sessão de usuário) — o deploy
depende de `SUPABASE_ACCESS_TOKEN` válido, que estava inválido ("Invalid access token"). Até esse deploy,
item vencido na fila resulta em 401, não em sincronização.
## Motor das cadências — contrato medido em 2026-11-27 (etapa 085)

Antes da migration `20261128100000_cadence_tick_motor.sql`, nenhum objeto do banco nem edge function
tocava `cadence_enrollments`: a inscrição nascia em `/cadences` com `next_action_at = now()` e ficava
em "etapa 1" para sempre. O motor é **SQL puro**, não edge function.

| Objeto | Papel |
|---|---|
| `public.cadence_tick(p_limit integer default 50) → jsonb` | Executa a fila. `SECURITY DEFINER`, `search_path = public`, lê as inscrições `status = 'active' and next_action_at <= now()` com `order by next_action_at, id ... for update of e skip locked` |
| `public.cadence_step_runs` | Histórico por etapa: `status in ('done','skipped','failed')` + `detail`. Só o motor escreve |
| `cron.job` → `cadence-tick` | `*/15 * * * *` chamando `select public.cadence_tick(200)` |

Fluxo por inscrição: acha a próxima etapa (`step_order > current_step`); se não houver, conclui
(`status = 'completed'`, `completed_at = now()`, `next_action_at = null`); resolve o destinatário em
`user_profiles up join agents a on a.id = up.agent_id where a.name = cadence_enrollments.agent_name`.

| Situação | Efeito medido no gate |
|---|---|
| Destinatário encontrado | Notificação (`category = 'cadence'`, `source_type = 'cadence'`, `action_url = '/cadences'`) + `current_step` avança + `next_action_at = now() + delay_days/delay_hours` da **próxima** etapa |
| Agente sem usuário em `agents` | `status = 'paused'` + `paused_reason` escrito; `next_action_at` **não** muda, então retomar processa na hora |
| `step_type` fora de call/whatsapp/task/email | `paused` com o tipo no motivo — a coluna é `text` sem CHECK (A-125); o motor não inventa canal |
| Erro inesperado na etapa | `paused` + `failed` no histórico (sem retry infinito e sem notificar a cada tick) |
| Cadência sem nenhuma etapa | `completed` na primeira varredura |

Permissões: `anon` não lê a tabela nem executa a função; `authenticated` lê (dono da inscrição ou
admin/supervisor) e **não** escreve; `cadence_tick` só para `postgres` e `service_role`.

O motor só entrega notificação. Envio automático de e-mail/WhatsApp não entra aqui: exige provedor e
consentimento.

Por que SQL e não edge function: uma transação só (a edge precisaria de lease entre reivindicar e
gravar), sem token no Vault nem env var para replicar — o modo de falha que deixou 7 crons sem rodar —
e testável em transação revertida.

Gates: `supabase/tests/cadence_tick_rls_test.sql` (S1–S8, `begin`/`rollback`) e
`supabase/tests/probe_085_cadence_motor_rls_test.sql` (sonda read-only, não afirma nada).

## Decisao: o papel `viewer` (etapa 091, 2026-11-28)

Medido em producao com `supabase/tests/probe_091_viewer_rls_test.sql` (run
`46184252096` do `migrations.yml`, modo=verificar, read-only):

| Medicao | Resultado |
| --- | --- |
| Papeis ativos em `user_roles` | `admin` 4, `supervisor` 1 — **nenhum `agent` e nenhum `viewer`** |
| Usuarios com `viewer` ativo | 0 |
| Usuarios cujo unico papel ativo e `viewer` | 0 |
| Policies com `viewer` no `USING`/`WITH CHECK` | 0 — as 2 linhas que casam com `%viewer%` sao `viewer_id`/`viewer_type` de `kb_article_views`, outro sentido de "viewer" |
| Funcoes `public` que mencionam `viewer` | 0 |

**Decisao: caminho (b) — o papel nao existe na pratica.** Nenhuma pessoa esta
cadastrada como `viewer`, nenhuma policy o distingue de `agent`, e oferece-lo na
tela de permissoes promete uma restricao que o banco nao aplica: quem for
marcado como "somente visualizacao" hoje escreve igual a um agente.

O que muda no codigo desta etapa:

1. `app_role` continua com os quatro valores. **Remover valor de enum no
   Postgres exige recriar o tipo e reescrever todas as colunas/policies que o
   usam** — risco alto de regressao por um papel que ninguem tem. O valor `viewer`
   fica como legado aceito no banco, nunca atribuido pela interface.
2. A interface deixa de **oferecer** `viewer` na atribuicao de papel
   (`src/pages/admin/Permissions.tsx` e os mapas de rotulo), que e onde a
   promessa falsa nasce.
3. Se um dia o negocio precisar de "somente leitura", a etapa certa e implementar
   a semantica no banco (policies de escrita excluindo o papel) **antes** de
   oferecer o papel na tela — o inverso do que existia.


## Verificação de e-mail e recuperação de senha — fluxo real (etapa 171, medido em 2026-11-29)

**Pergunta da etapa:** a verificação de e-mail funciona hoje? **Resposta: sim.** O fluxo real é
inteiro do **Supabase Auth**; as duas tabelas paralelas do banco são código morto.

### O fluxo que roda de verdade

| Passo | Onde acontece | Evidência |
|---|---|---|
| Cadastro | `src/hooks/auth/useAuthActions.ts:50` → `supabase.auth.signUp({ email, password, options: { data: { full_name } } })` | não grava em nenhuma tabela de token |
| E-mail | enviado pelo Supabase Auth (SMTP do projeto) | — |
| Confirmação | o link traz o token para o GoTrue, que marca `auth.users.email_confirmed_at` | `src/pages/VerifyEmail.tsx:29-33` lê `session.user.email_confirmed_at` |
| Reenvio | `supabase.auth.resend({ type: 'signup', email, emailRedirectTo: <origem>/verify-email })` | `src/pages/VerifyEmail.tsx:71-77` |
| Recuperação de senha | aprovação por **solicitação** — `password_reset_requests` + edge `request-password-reset` + tela `/password-reset-approval` | é o fluxo usado, e continua sendo o oficial |

### Medição em produção (workflow `migrations.yml`, `modo=verificar`)

```
171: password_reset_tokens=0 | email_verification_tokens=0 | password_reset_requests=0
171: auth.users total confirmados=8 nao confirmados=2 | conta nao confirmada mais antiga em dias=7
```

- **8 contas confirmadas** provam que o fluxo do GoTrue funciona ponta a ponta em produção.
- **2 contas não confirmadas** (a mais antiga há 7 dias) são cadastros **sem clique no e-mail** —
  comportamento esperado com a confirmação obrigatória ligada, não falha do fluxo. Elas não têm
  linha em `email_verification_tokens`, o que confirma que **nada no produto depende daquela tabela**.
- `password_reset_tokens = 0` com `password_reset_requests = 0`: nem o fluxo morto nem o vivo
  acumularam registro — simplesmente não houve pedido de recuperação no período.
- Sonda versionada: `supabase/tests/etapa_171_fluxo_de_email_rls_test.sql` (somente leitura,
  roda junto com os demais testes de RLS em toda PR que toque `supabase/migrations/` ou `supabase/tests/`).

### Conclusão para a etapa 149

As duas tabelas (`password_reset_tokens`, `email_verification_tokens`) podem ser **removidas**:
0 linhas, 0 referências em `src/` e `supabase/functions/` (fora de `types.ts` e de um teste de RLS que só
verifica o `GRANT`), e o produto faz o mesmo trabalho pelo GoTrue. A remoção foi executada na
etapa 149 — `supabase/migrations/20261211140000_drop_tabelas_sem_consumidor_etapa149.sql`, autorizado
pelo dono em 2026-12-11.

## Índices que o plano citava e que não existem no repositório (A-109, etapa 137)

O plano descrevia `supabase/migrations/20250102000000_performance_indexes.sql` com 26 blocos
`DO $$ … IF to_regclass('X') …`, dos quais 15 não criariam nada porque as tabelas `calls`, `users` e
`transcriptions` não existem. **Medido em 2026-12-04:**

- O arquivo **não existe** neste repositório (288 migrations; nenhuma contém `to_regclass('calls')`,
  `('users')` ou `('transcriptions')`). O plano foi escrito contra outra versão da árvore.
- As três tabelas também não existem: `select to_regclass(...)` devolve `null` para as três; os nomes atuais
  são `call_sessions`, `user_profiles` e `call_transcriptions`.
- A migration que cobre o assunto de fato é `20261125120000_indices_auditoria_e_busca_contatos.sql`, e ela **já
  documenta em cabeçalho** o que existia, o que era duplicata (`idx_audit_user_timestamp` ×
  `idx_audit_logs_user_date` — o primeiro foi removido na etapa 138) e que só `idx_contacts_name_trgm` era novo.
- Nenhum índice falta nas colunas que o arquivo fantasma citaria: `call_sessions.started_at`,
  `call_sessions.contact_id`, `call_sessions.agent_name`, `user_profiles.updated_at`,
  `user_profiles.department`, `call_transcriptions.call_session_id` e `call_transcriptions.created_at` já têm
  índice composto cobrindo cada uma (medido em `pg_index`).

**Conclusão:** não há migration a criar — criar índice "por garantia" pioraria o problema oposto (o linter
aponta ~250 `unused_index`). A etapa 137 fecha como correção de registro, e a 243 (índices faltantes medidos pelo
uso real) não herda pendência daqui.
---

## Migrations reaplicáveis (etapa 134)

Medido com `scripts/ci/apply-migrations.sh` sobre a imagem oficial
`supabase/postgres:17.4.1.069`, em banco vazio:

| Execução | Aplicadas | Falharam | Tabelas em `public` |
| --- | --- | --- | --- |
| 1ª (banco novo) | 289 | 0 | 170 |
| 2ª (mesmo banco) | 289 | 0 | 170 |
| 3ª (mesmo banco) | 289 | 0 | 170 |
| após o rebase (294 migrations) | 294 | 0 | 170 |
| 2ª após o rebase | 294 | 0 | 170 |

Produção tem 171 tabelas. A única que o repositório não recria é
`retencao_execucoes`, criada pela migration da etapa 255 (PR #556).
Nenhuma tabela sobra.

### Como rodar

```bash
docker run -d --name mig134_pg -e POSTGRES_PASSWORD=postgres supabase/postgres:17.4.1.069
IP=$(docker inspect -f '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}' mig134_pg)
export PGPASSWORD=postgres LC_MESSAGES=C LANG=C
export DATABASE_URL="postgres://supabase_admin:postgres@${IP}:5432/postgres?sslmode=disable"
export DATABASE_URL_USUARIO=supabase_admin RELATORIO=/tmp/mig.log
bash scripts/ci/apply-migrations.sh
```

Alvo tem de ser o banco **`postgres`**: `pg_cron` e `pg_net` só podem ser
criadas nele.

### Regras que os arquivos seguem

- `CREATE TABLE`, `CREATE INDEX`, `CREATE POLICY` e `CREATE TRIGGER`:
  sempre `IF NOT EXISTS` ou `DROP … IF EXISTS` antes.
- `ALTER TABLE … ADD COLUMN`: sempre `IF NOT EXISTS`.
- `ON CONFLICT DO NOTHING` exige unique — sem ele o arquivo aborta no 2º run.
  Prefira `WHERE NOT EXISTS`.
- `ALTER PUBLICATION … ADD TABLE`: guardar com `pg_publication_tables`.
- `CREATE EXTENSION pg_net`: sem `WITH SCHEMA`; o schema pertence à extensão.
- `pg_stat_statements`: as colunas são `total_exec_time`, `mean_exec_time`,
  `max_exec_time` (renomeadas no PG13). É view de extensão: não aceita índice.
- Objeto que nasce em migration posterior: guardar com `to_regclass` /
  `to_regprocedure` e, se for `CREATE`, dentro de `DO $$ … END $$`.

### Conhecidamente sem correspondência em produção

Estes objetos são referenciados no código mas **não existem** no banco de
produção (medido em 2026-12-04). Por isso as referências ficam guardadas:

- `public.calls` — 4 triggers mortos, todos em `DO` com `to_regclass`.
- `public.users.deleted_at` — não existe; o trigger de cascade foi removido
  e a função segue disponível.

### O caminho inverso: objeto que existe em produção e falta no repositório

Menos óbvio e mais perigoso — o banco de produção tem a proteção, o
repositório não, então quem recria do zero fica **sem** ela:

| Objeto | Situação | Onde foi corrigido |
| --- | --- | --- |
| `audit_logs.resource_type_check` | Existia em produção (29 valores), nunca nasceu em migration. Sem ele, `log_critical_rls_event` (ativo em `call_recordings`, `user_profiles`, `voip_trunks`) gravava `TG_TABLE_NAME` sem validação | `20261204260000_audit_logs_resource_type_check.sql` |
| `agents_status_check` | A migration da etapa 117 criava o CHECK **só se não existisse**; em banco vindo de `hello_production` o CHECK antigo (`online`,`break`) sobrevivia à normalização | `20261204150000_agents_status_vocabulario.sql` (passou a derrubar e recriar) |

Fonte da verdade: `pg_get_constraintdef(oid)` em produção, para os CHECKs de
dado (status, tipo) — confira sempre antes de escrever a migration.

### Limite deste ambiente

O banco descartável prova que o **schema** se reconstrói. Dos 54 testes de
RLS, 36 passam nele; os 18 restantes precisam de dados de produção
(`auth.users`, `user_profiles`, conversas) e são feitos para rodar contra o
banco real, não contra um vazio. Falha deles aqui não significa regressão.

### Bootstrap

`apply-migrations.sh` tem 12 `shim` que imitam o que a plataforma Supabase
fornece (extensões, roles, schemas, auth, storage, vault, realtime, cron,
pg_net). Shim que falha imprime `AVISO bootstrap/<nome>` — não engole erro.
O seed de `vault.secrets` insere por `WHERE NOT EXISTS` porque a tabela da
extensão não tem unique em `name`.

## Tabelas sem consumidor — medido em 2026-12-05 (etapa 149, A-124)

A pergunta era "quais tabelas foram criadas antes do consumidor?". Medição: contagem
por REST com a chave de serviço (`Prefer: count=exact`) e busca de referência em
`src/`, `supabase/functions/` e `scripts/`.

| tabela | linhas | referência no código | decisão |
| --- | --- | --- | --- |
| `password_reset_tokens` | 0 | **nenhuma** | estrutura paralela morta: o fluxo vivo é `password_reset_requests` (`request-password-reset`, `approve-password-reset`, `PasswordResetApproval.tsx`). **Removida em 2026-12-11 (migration etapa 149)** |
| `email_verification_tokens` | 0 | **nenhuma** | a verificação de e-mail é toda do Supabase Auth (GoTrue); a tabela nunca é lida nem escrita. **Removida em 2026-12-11 (migration etapa 149)** |
| `account_journey_history` | 0 | `src/hooks/useAccountJourney.ts:73` (select) e `:120` (insert) | **não é órfã** — tem consumidor, só está vazia. Mantém |
| `customer_journey_stages` | 0 | `useAccountJourney.ts:54` + seed da migration | mantém |
| `queue_skill_requirements` | 0 | só `types.ts:5444` | sem consumidor hoje; a tela `/skills` usa `skills`/`agent_skills`. **Removida em 2026-12-11 (migration etapa 149)** |
| `entity_versions` | 0 | só `types.ts:3775` | **fora do escopo**: está no meio da contradição da etapa 132. Não mexer |

O que o produto perderia se as três candidatas saíssem: nada em comportamento —
nenhuma tela, edge function ou script as lê, e as duas primeiras são um fluxo de
recuperação de senha que nunca foi ligado (o produto usa `password_reset_requests`).

Decisão do dono registrada em: `docs/qa/05-PROGRESSO.md`, item 149.

## Etapa 116 + 248 — melhor horário: fuso da operação e fim do N+1

**Problema (116):** `compute-best-time` calculava hora e dia com `d.getHours()`/`d.getDay()`, que no Deno é UTC — no Brasil toda recomendação saía 3 h adiantada, e `OutboundCompliance.tsx:200` exibia `${p.best_hour}h` como se fosse hora local.

**Problema (248):** o mesmo trecho buscava `.limit(200)` contatos e fazia uma consulta de 500 linhas em `call_sessions` **por contato** — até 200 idas ao banco por execução, agrupadas no TypeScript.

**Solução aplicada (as duas juntas, como o plano pede):**

1. `supabase/migrations/20261204071000_rpc_padroes_chamada.sql` — RPC `call_patterns_by_contact(contact_ids uuid[], per_contact int, timezone text)` que, em **uma** consulta, recorta o histórico por contato (`row_number() <= per_contact`), converte com `AT TIME ZONE` e devolve contagem por `contact_id × hora × dia`, mais `last_attempt_at`, `last_answered_at` e a média de duração das atendidas. `SECURITY DEFINER` + `SET search_path = public`, `EXECUTE` só para `service_role` (`REVOKE … FROM PUBLIC, anon, authenticated`) — o Supabase concede `EXECUTE` a `anon` por privilégio padrão, então o revoke é explícito.
2. `supabase/migrations/20261204070000_fuso_melhor_horario.sql` — coluna `contact_engagement_patterns.timezone` (fuso IANA usado no cálculo). Nos registros antigos fica `NULL`: os números gravados estão 3 h errados, e a ausência do fuso marca o dado como desatualizado em vez de exibir hora errada.
3. `supabase/functions/compute-best-time/index.ts` — 3 consultas fixas por execução (contatos, RPC, upsert) em vez de 2 + N; o fuso vem de `OPERATION_TIME_ZONE` (padrão `America/Sao_Paulo`) e é gravado no registro.
4. `supabase/functions/_shared/call-patterns.ts` — `patternFromRows` monta o registro a partir das linhas da RPC; `aggregateContact` (versão em memória, com `Intl.DateTimeFormat` e `timeZone` explícito) continua existindo como referência testada e é comparada com a RPC no gate.
5. `src/pages/OutboundCompliance.tsx` — coluna passou a se chamar **“Melhor Hora (BRT)”**, com dica do fuso: a tela não adivinha mais.

**Regra de negócio preservada:** atendida = `duration_seconds > 5` e `status <> 'failed'`; melhor hora/dia = maior taxa com **pelo menos 2 tentativas**, empate fica com a primeira chave numérica (mesmo contrato do código anterior).

**Evidências:**
- Gate `supabase/tests/etapa_248_padroes_melhor_horario_test.sql` em Postgres 16 descartável: **11/11 ok** — 14 h BRT (17 h UTC) vira hora 14; 23h30 BRT de segunda continua na segunda (0) e não escorrega para terça; 0 s e `no_answer` não contam como atendidas; uma chamada resolve dois contatos; `per_contact` limita o histórico; média só das atendidas; RPC não exposta a `anon`/`authenticated`; coluna `timezone` criada.
- `deno test -A supabase/functions/_shared/call-patterns_test.ts`: **12 passed / 0 failed** (inclui dia 23h30 virando o dia anterior, meia-noite como hora 0 e a paridade registro-em-memória × registro-da-RPC).
- `deno check` na edge: ok; `npx tsc --noEmit` e `npx eslint` nos arquivos tocados: sem erro.
- `deno test -A supabase/functions/` completo: 553 passed, 8 failed — as 8 falhas são pré-existentes na `main` (`check-dnc`, `check-calling-hours`, `check-queue-metrics` tentam `fetch` e o sandbox bloqueia a porta 9).
- **NÃO VERIFICADO:** aplicação das migrations em produção e recálculo dos padrões reais — o banco oficial continua inacessível nesta sessão (`password authentication failed` nas credenciais). Após aplicar, rodar `compute-best-time` uma vez (ou pelo botão “Recalcular” da tela) regrava todos os padrões com o fuso correto.
