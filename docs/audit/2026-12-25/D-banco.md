# Bloco D — Banco (Hello V3)

> Anexo da [auditoria técnica de 25/12/2026](../scorecard-final.md), que traz as notas e o plano consolidado. Quando houver diferença, vale o documento principal.
> Só leitura. Os trechos de código e SQL são **propostas não executadas**: revisar e testar no banco descartável antes de aplicar. Sem valor de segredo e sem dado pessoal.

Base: retrato de produção de 25/12/2026 06:30 UTC (`CTX/` = `docs/contexto/supabase/`, na branch `contexto`) e `supabase/migrations` + `supabase/tests` do repo (69a8ab09). Sem acesso direto ao banco. `FN/` = `CTX/functions/public/` (o nome do arquivo tem sufixo de hash; citado sem ele).

**Como foi medido** (scripts somente leitura, não versionados): `m1.py` RLS/policies · `m2.py` policies não administrativas (saída em `m2.txt`) · `m3.py` funções, EXECUTE e guarda no corpo · `m4.py` grants · `m5.py` ledger × repo · `m6.py` objeto criado em migration × objeto em produção · `m7.py` constraints, FKs, índices, tipos · `m8.py` cron no repo × produção · `m9.py` tabelas sem uso no código. Todos sobre `snapshot.json` e `stats.json` do retrato.

**Tamanho real do uso** (`stats.json`): 178 tabelas, **145 com 0 linhas estimadas**; 11 usuários (8 confirmados, 1 novo em 30 dias), 5 linhas em `user_roles`, 1 agente, 1 contato, **0 `call_sessions`, 0 `call_recordings`, 0 `voice_prints`**. Banco 157 MB, dominado por telemetria (`performance_metrics` ~96,8 mil linhas, 35,6 MB). Os furos abaixo existem hoje; o dano cresce quando a telefonia entrar.

---

## 3. Autorização (RLS, policies, grants, RPC)

**Justificativa.** A base é boa e rara nesse porte: RLS em 178/178 tabelas, nenhuma policy para `anon`/`public`, papel protegido contra autoelevação, nenhuma função `SECURITY DEFINER` executável por `anon`. Mas há contornos que anulam o isolamento por agente: uma RPC devolve o histórico de chamadas de todos, a policy do Storage abre gravações e exports a qualquer logado, e o vínculo de identidade usa **nome em texto**, sendo que um dos nomes aceitos o próprio usuário edita. Com a tela de cadastro pública, "qualquer logado" pode ser qualquer pessoa.

**Evidências**
- ✅ 178/178 tabelas com RLS; 473 policies (466 em `public`, 7 em `storage`), 472 `TO authenticated` e 1 para `optimistic_lock_writer, postgres` (`m1.py`). Comandos: 188 SELECT, 109 ALL, 83 INSERT, 54 UPDATE, 39 DELETE. Todas PERMISSIVE.
- ✅ Autoelevação barrada: `user_roles` só escreve admin (policy `Admins can manage all roles`); `prevent_role_escalation` reverte troca de `role` e de `agent_id` feita pelo próprio usuário (`FN/prevent_role_escalation:8` e `:19`); `user_roles_guard_ultimo_admin` impede ficar sem admin.
- ✅ `anon`: 0 funções `SECURITY DEFINER`; só `notification_source_type_valido` (validador puro) (`m3.py`). Default privileges de função já sem `anon` (`supabase/migrations/20261210180000_revoke_anon_execute_funcoes.sql:35-36`).
- ✅ `evento_fila_saude` (view sem `security_invoker`, lint ALTA) tem privilégio **só para `service_role`** (`m4.py`): sem exposição pela API.
- ✅ 8 tabelas com RLS e sem policy (`evento_*`, `outbox*`, `webhook_inbox`, `schema_migrations`, `migration_rollbacks`): sem grant a `anon`/`authenticated`; negação total por desenho.
- ❌ **RPC fura o isolamento**: `get_call_history_with_summaries` é `SECURITY DEFINER`, executável por `authenticated`, sem conferir papel nem agente; devolve nome, telefone, agente, sentimento e temas de **todas** as chamadas, com `p_limit` livre (`FN/get_call_history_with_summaries:4` e corpo inteiro). A policy da tabela se chama "Strict isolation: Agents view own sessions". O front chama a RPC em `src/hooks/useCallHistory.ts:87`.
- ❌ Mesmo padrão, menor alcance: `get_agents_with_active_calls` (nome do cliente em linha), `get_agent_performance` (nota e satisfação de cada colega), `contact_insights_metrics`, `get_contact_interaction_metrics`, `get_optimistic_lock_stats` (só exigem login ou nem isso no corpo).
- ❌ **Storage**: `storage_select_authenticated` e `storage_insert_authenticated` só conferem o bucket (`CTX/policies.md:479-480`; origem `20261122360000_storage_policies_rename_and_scope.sql:12-20`). Qualquer logado lê e grava em `call-recordings`, `data-lake-exports`, `virtual-fax-docs`, `queue-audio`. As policies restritas anteriores (`20260403173838`, `20260403173933`, `20260417124005`, `20260711153407`) não existem mais em produção (`m6.py`). O DELETE foi corrigido em `20261207030000_storage_delete_so_admin.sql`, que descreve exatamente o mesmo erro; SELECT e INSERT ficaram. O teste `supabase/tests/storage_objects_policies_rls_test.sql` (passo 3) **exige** que um usuário autenticado comum leia e grave, ou seja, trava o furo no lugar.
- ❌ **Nome editável como chave de acesso**: `conversation_messages` libera SELECT quando `assigned_agent_name = user_profiles.full_name` (`CTX/policies.md:183`); `is_own_call_session` faz o mesmo para `hold_events`. `full_name` é editável pelo dono da linha (policy `Users update own profile`, `CTX/policies.md:425`; tela em `src/components/settings/ProfileSettings.tsx:22`), vem livre do cadastro (`FN/handle_new_user`) e não é coberto por `prevent_role_escalation`. Quem trocar o próprio nome pelo de um colega lê as mensagens dele.
- ❌ **Admin vencido continua admin em 11 policies**: `get_user_role()` cai para `user_profiles.role` quando não há papel ativo (`FN/get_user_role:19`). O espelho só é atualizado por trigger de escrita em `user_roles`; o vencimento por `expires_at` não dispara nada, então o espelho segue `admin`. Afeta `audit_logs`, `security_alerts` (4), `ip_whitelist` (2), `user_allowed_ips`, `user_ip_restrictions`, `blocked_access_logs`, `badges`, e as edges que leem `user_profiles.role` (`cleanup-recordings/index.ts:58-62`, `cleanup-lock-conflicts/index.ts:53-58`, `data-lake-flush`). `assert_voip_trunk_admin` também ignora `expires_at` ao liberar senha do Vault. Atenuante: a tela de papéis não grava `expires_at` (`src/pages/roles/useRoles.ts:66-71`); desativar ou remover o papel funciona.
- ❌ Espelho de RH aberto: `rh_colaboradores_espelho` com `USING (true)` (`CTX/policies.md:339`): nome, e-mail, matrícula, admissão, desligamento, cargo de 16 pessoas para qualquer logado. A rota `/colaboradores` é só supervisor/admin (`src/routes/protectedRoutes.tsx:151`): a tela restringe, o banco não.
- ⚠️ 46 tabelas legíveis por qualquer logado (`m7`/consulta por `USING` = `true` ou `auth.uid() IS NOT NULL`). Merecem restrição: `rh_colaboradores_espelho`, `dnc_list` (telefones), `agents` (e-mail; anula a policy "Agents can view own record"), `entity_versions` (cópia de qualquer entidade), `goal_violations`, `system_settings`, `contact_engagement_patterns`.
- ⚠️ Escrita ampla por RPC: `increment_weekly_stats` aceita qualquer `p_agent_id` e qualquer pontuação; `claim_next_dialer_contact` só exige login; `check_rate_limit` aceita IP e endpoint de terceiros; `add_to_dnc` por qualquer logado; `apply_predictive_pacing` muda campanhas.
- ⚠️ `contacts`: o agente ganha SELECT e UPDATE do contato inserindo uma interação própria sobre ele (policy `Role-based view contacts` + INSERT em `contact_interactions` que só confere `is_active_agent(agent_name)`). Depende de conhecer o UUID.
- ⚠️ `webhook_secrets.secret_key` em texto claro, legível por **supervisor** no navegador (`CTX/policies.md:469`; `src/hooks/useWebhookSecrets.ts:7`). `user_mfa_settings.backup_codes` em `text[]`, gravado pelo navegador (`src/pages/TwoFactorAuth.tsx:93`) e legível por admin (`CTX/policies.md:409`). Ambas com 0 linhas hoje.
- ⚠️ `anon` com privilégio de escrita, inclusive TRUNCATE, em 163 tabelas de `public`; e o default privilege de **tabelas** ainda concede a `anon` (`m4.py`). A RLS segura, mas é a única camada.

**O que um recém-cadastrado enxerga.** `handle_new_user` cria só `user_profiles.role = 'agent'`, sem linha em `user_roles` e sem `agent_id`. Mesmo assim o JWT é `authenticated`: lê as 46 tabelas acima, os 4 buckets e as RPCs sem guarda. A tela `/register` é pública (`src/routes/publicRoutes.tsx:21`, `src/pages/Register.tsx:45`) e não há aprovação nem restrição de domínio no trigger. Se o cadastro está ligado no Auth: **NÃO VERIFICADO** (`CTX/errors.md`: `auth_config` deu 401).

**Checklist**
- ✅ RLS em todas as tabelas · ✅ policies `anon`/`public` · ✅ autoelevação de papel · ✅ último admin · ✅ EXECUTE de `anon` · ✅ view definer sem exposição
- ❌ RPC sem guarda · ❌ Storage por dono · ❌ identidade por UUID · ❌ expiração de papel · ❌ dado de RH
- ⚠️ grants de `anon` · ⚠️ FORCE RLS só em `audit_logs` (dono `postgres` tem BYPASSRLS; efeito prático baixo)
- NÃO AUDITÁVEL: `enable_signup`, confirmação de e-mail, provedores e schemas expostos (Management API 401)

**Gaps para 10/10**: fechar as leituras amplas; trocar nome por `agent_id`; uma única fonte de papel com validade; testes negativos por persona (sem papel, agente A × B, viewer).

**Ações corretivas**

1. **P0 · RPCs de leitura respeitarem a RLS** — impacto alto, esforço P, tipo segurança. Nova migration:
```sql
alter function public.get_call_history_with_summaries(integer,integer,text,text,text) security invoker;
alter function public.get_agents_with_active_calls() security invoker;
alter function public.get_agent_performance() security invoker;
-- agregados de operacao: guarda explicita no inicio do corpo
-- if not public.is_admin_or_supervisor() then raise exception 'sem permissao' using errcode='42501'; end if;
```
   Limitar `p_limit` a 200. Aceite: teste em `supabase/tests/` com agente A e B; A recebe só as suas linhas, usuário sem agente recebe `[]`.

2. **P0 · Storage por dono/papel** — impacto alto, esforço P. O caminho gravado é `recordings/<call_session_id>/...` (`src/hooks/useCallRecording.ts:96-97`), dá para amarrar à sessão:
```sql
drop policy storage_select_authenticated on storage.objects;
drop policy storage_insert_authenticated on storage.objects;
create policy rec_select on storage.objects for select to authenticated using (
  bucket_id = 'call-recordings' and ((select public.is_admin_or_supervisor())
  or exists (select 1 from public.call_recordings r join public.call_sessions s on s.id = r.call_session_id
             where r.file_path = storage.objects.name and s.agent_name = (select public.get_user_agent_name()))));
create policy rec_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'call-recordings' and ((select public.is_admin_or_supervisor())
  or exists (select 1 from public.call_sessions s where s.id::text = (storage.foldername(name))[2]
             and s.agent_name = (select public.get_user_agent_name()))));
create policy staff_select on storage.objects for select to authenticated using (
  (bucket_id = 'data-lake-exports' and (select public.is_admin()))
  or (bucket_id = 'virtual-fax-docs' and (select public.is_admin_or_supervisor()))
  or bucket_id = 'queue-audio');
create policy staff_insert on storage.objects for insert to authenticated with check (
  bucket_id in ('queue-audio','virtual-fax-docs') and (select public.is_admin_or_supervisor()));
```
   Reescrever o passo 3 de `storage_objects_policies_rls_test.sql` para exigir a **negação**. Conferir antes: upload sem `callSessionId` (`recordings/<arquivo>`) passa a ser só de supervisor. Aceite: agente comum lê 0 objetos de `data-lake-exports`.

3. **P0 · Cadastro fechado** — impacto alto, esforço P, tipo config + SQL. Desligar signup no Auth (convite pelo admin) e tirar `/register`; defesa no banco: exigir papel ativo nas policies "qualquer logado" com um helper `tem_papel_ativo()`. Aceite: conta nova sem `user_roles` lê 0 linhas nas 46 tabelas.

4. **P1 · Tirar `full_name` da autorização** — esforço P. Remover a policy redundante `Users can view messages of their conversations` (as outras 3 já cobrem agente, supervisor e admin) e o `OR cs.agent_name = up.full_name` de `is_own_call_session`. Aceite: trocar o próprio nome não muda o que se lê.

5. **P1 · Papel com validade única** — esforço P. `get_user_role()` e `get_profile_role()` sem o fallback para `user_profiles` (devolver `'agent'` ou nulo); `assert_voip_trunk_admin` chamando `is_admin()`; edges usando `is_admin_user` em vez de `user_profiles.role`. Aceite: teste com `expires_at` no passado lê 0 linhas de `audit_logs`.

6. **P1 · RH e listas** — `rh_colaboradores_espelho`, `dnc_list`, `entity_versions`: `USING ((select public.is_admin_or_supervisor()))`. Para `agents`, view/colunas públicas (id, nome, ramal, status) e e-mail só para supervisão. `check_dnc()` já atende o discador sem expor a lista.

7. **P2 · RPCs de escrita** — `increment_weekly_stats` só para o próprio `get_user_agent_id()` ou supervisão; `claim_next_dialer_contact` para supervisão ou agente da campanha (as rotas `/dialer` já são supervisor/admin, `src/routes/protectedRoutes.tsx:174-175`); `check_rate_limit` e `apply_predictive_pacing` só `service_role` (os chamadores são edges).

8. **P3 · Revogar `anon`**: `revoke all on all tables in schema public from anon; alter default privileges for role postgres in schema public revoke all on tables from anon;`. Aceite: páginas públicas seguem funcionando (hoje nenhuma policy atende `anon`).

---

## 4. Banco de Dados

**Justificativa.** Esquema bem formado: PK em tudo, 146 FKs com ação explícita, dinheiro em inteiro ou `numeric`, `timestamptz` em praticamente tudo, e produção bate com o repositório. Perde ponto pelo tamanho desproporcional ao uso, pela referência por nome em 37 colunas, por dois ledgers de migration e por uma migration recente que o código já supõe aplicada e não está.

**Evidências**
- ✅ `m7.py`: 178/178 com PK; 146 FKs (84 CASCADE, 57 SET NULL, 1 RESTRICT, 4 sem ação); 0 constraints não validadas; 0 índices inválidos; 46 UNIQUE; 154 CHECK.
- ✅ Dinheiro: `bigint` em centavos ou `numeric(12,2)`; `double precision` só em `conversations.handoff_threshold` e `performance_metrics.metric_value`. `timestamp` sem fuso só nas 2 tabelas de controle de migration.
- ✅ **Produção × repo** (`m6.py`): nenhuma tabela, função ou policy de `public` em produção sem `CREATE` no repo. Dos 1.666 objetos criados em migrations, os ausentes têm `DROP` posterior, são das migrations antigas `20250103000000`/`20250104000000`, são 3 índices (um deles o vetorial `kb_articles_embedding_idx`, sem `DROP` registrado) ou são o caso do item seguinte.
- ❌ **Migration não aplicada**: `20261222180000_contato_registrado_no_barramento.sql` cria `publica_contato_registrado()` e o trigger `z_contato_registrado_publica`; nenhum dos dois existe em produção. O commit que tirou o Bitrix24 (`db822651`, 23/12) já conta com ele: `src/components/settings/IntegracoesCrm.tsx:22-23` e `supabase/functions/sync-crm-queue/index.ts:62-75`, que marca o item `completed` sem escrever nada. Efeito: contato novo não é publicado e **nem fica em `evento_publicacao_falha`** para republicar.
- ⚠️ **Dois ledgers**. `supabase_migrations` parou em `20261128150000` com 279 versões; o repo tem 382 arquivos `.sql` (o 383º é `manifest.json`). **104 versões do repo fora do ledger** (95 de dezembro, 9 de novembro) e 1 no ledger com outra numeração (mesmo nome existe no repo). A partir daí o registro é `public.schema_migrations` (~120 linhas), escrito por `.github/workflows/migrations.yml`. A lista completa está no anexo deste arquivo; os objetos das 103 sem par de nome existem em produção, exceto os de `20261222180000`.
- ✅ Recriação do zero verificada por workflow próprio, `banco-virgem.yml`, em toda PR que toca migrations. ⚠️ Usa Postgres **15.8** (`image: supabase/postgres:15.8.1.060`), produção é **17.6**. Resultado da última execução: NÃO VERIFICADO.
- ⚠️ Reversão: 17 de 382 arquivos trazem instrução de rollback no cabeçalho (`m6.py`); `rollback_migration()` só apaga a linha do ledger, não desfaz objeto. 28 mil linhas de SQL, 71 arquivos com `INSERT` de dados; squash recusado com motivo registrado (`docs/estado/funcionalidades-planejadas.md:53`).
- ⚠️ 7 tabelas sem citação no código nem em função: `bitrix_departments`, `bitrix_users`, `call_records`, `deal_revenue_snapshots`, `email_tickets`, `entity_versions`, `queue_items` (`m9.py`). Pares sobrepostos: `consent_records` × `consent_history`, `call_records` × `call_sessions`.
- ⚠️ `agents.name` **não é único** (só `extension`), e 37 colunas `*_agent_name`/`assigned_agent` apontam para ele em texto.
- ⚠️ 36 colunas `*_id` sem FK, 21 `uuid`. Várias são ponteiros polimórficos ou de log (aceitável); sem justificativa: `notifications.user_id`, `notification_preferences.user_id`, `dialer_favorites.user_id`, `voip_quality_alerts.user_id`, `password_reset_requests.user_id`, `kb_article_views.viewer_id`. Excluir o usuário deixa órfãos.
- ⚠️ 17 tabelas com `updated_at` sem trigger (`agent_devices`, `system_settings`, `webhook_secrets`, `parked_calls`…; `parked_calls` é tratada em `validate_parked_call`).
- ⚠️ Documentação no banco: 12 tabelas e 57 de 1.942 colunas comentadas.

**Cron: 33 jobs, todos ativos**
- ✅ `CTX/cron-runs.md`: as execuções listadas são todas `succeeded`; `quarterly-reset-index-stats` ainda não rodou (próxima 01/01). Todo job tem `cron.schedule` no repo (`m8.py`).
- ⚠️ "succeeded" só quer dizer que o `net.http_post` foi **enfileirado**. `cron_health_rows` olha `cron.job_run_details` e ninguém lê `net._http_response` (busca em `src`, `functions`, `migrations`: só o `DELETE` do job 98). Já houve 404 invisível (`docs/qa/05-PROGRESSO.md:718`). 11 mil disparos em 5 dias.
- ❌ Retenção em triplicata: jobs **86** e **92** limpam as mesmas 5 tabelas, 15 minutos um do outro, com nomes que só diferem em `-` e `_`; o **131** também apaga `call_quality_metrics`, com 90 dias, enquanto os outros dizem 180 (`FN/cleanup_old_logs:11` × `FN/purgar_logs_por_classe:49-55`). Vence o 90: a regra documentada de 180 nunca vale.
- ⚠️ Sem trabalho a fazer hoje: `dialer-pacing-tick` a cada minuto com 0 campanhas; 10 `VACUUM` semanais que o autovacuum já cobre; `generate-coaching-tracks-daily`, `enforce-sla`, `queue-metrics-check` com 0 chamadas.

**Realtime**: 33 tabelas de `public` publicadas. O Realtime aplica a RLS de SELECT, então `audit_logs`, `security_alerts`, `voip_trunks` só chegam a admin. Observação: DELETE não passa por RLS, mas com replica identity padrão leva só a chave.

**Checklist**: ✅ PK · ✅ tipos de dinheiro e data · ✅ FK com ação · ✅ repo = produção (−1) · ⚠️ ledger único · ⚠️ rollback · ⚠️ tabelas mortas · ❌ migration pendente que o código usa · ❌ retenção duplicada · NÃO AUDITÁVEL: backups/PITR (401)

**Gaps para 10/10**: ledger único, deploy de código travado quando há migration pendente, chave por UUID, catálogo enxuto, cron com prova de resposta HTTP.

**Ações corretivas**
1. **P1 · Aplicar `20261222180000`** e publicar os contatos criados desde 23/12 — esforço P. `migrations.yml` modo `pendentes`; depois republicar. Aceite: trigger em `CTX/triggers.md`; contato de teste gera linha em `outbox` ou `evento_publicacao_falha`.
2. **P1 · Trava de deploy**: passo no CI de `main` que falha se houver arquivo em `supabase/migrations` sem linha em `public.schema_migrations`. Hoje o aviso é só às segundas (`migrations.yml`, `schedule`).
3. **P2 · Uma rotina de retenção**: `select cron.unschedule('retencao-logs-diaria');`, tirar `call_quality_metrics` de `cleanup_old_logs()` e deixar os prazos numa tabela `retencao_politicas(classe, dias)`. Aceite: 1 job, 1 prazo por tabela.
4. **P2 · Vigia de HTTP**: guardar o `request_id` do `net.http_post` e comparar com `net._http_response.status_code` em `check_cron_health()`; alertar em ≥400 ou timeout.
5. **P2 · FK por agente**: ver dimensão 6, ação 1.
6. **P3 · Alinhar `banco-virgem.yml` ao Postgres 17** e remover as 7 tabelas mortas (o dono decidiu que nada se apaga: aqui são tabelas vazias; confirmar com ele).
7. **P3 · FKs de `user_id`** com `ON DELETE CASCADE` nas 6 tabelas citadas, `NOT VALID` e depois `VALIDATE`.

---

## 6. Data Integrity (banco)

**Justificativa.** Lock otimista exigido no banco, idempotência no barramento e CHECK em metade dos domínios mostram cuidado real. Falta o essencial para um CRM de voz: chave estável do agente, domínio de estado em negócio e fila, unicidade de chamada externa e contato, e uma auditoria que não perca eventos em silêncio.

**Evidências**
- ✅ Lock otimista em 8 tabelas (`accounts`, `agent_trunk_assignments`, `agents`, `cadences`, `contacts`, `deals`, `success_plans`, `voip_trunks`): versão ausente ou velha é recusada, e o conflito é gravado fora da transação. ~189 conflitos registrados.
- ✅ Idempotência: `outbox (tipo, chave_unica)`, `webhook_inbox (provider, event_id)`, `conversation_messages.metadata->>'message_id'`, `parked_calls (orbit_id, slot_number)` parcial, `meeting_summaries (call_session_id)`.
- ❌ **Mudança na matriz de permissões não é auditada**: `trg_audit_role_permissions` (`CTX/triggers.md:90`) grava `resource_type = TG_TABLE_NAME`, isto é, `'role_permissions'`, valor **ausente** do CHECK `audit_logs_resource_type_check` (`CTX/tables/public/audit_logs.md:37`). A violação cai em `EXCEPTION WHEN OTHERS` e vira só um WARNING (`FN/audit_role_change:40`). A tela `src/pages/roles/RoleAuditTrail.tsx:126` consulta esse tipo e nunca terá linha.
- ❌ Agente por **nome**: 37 colunas em texto. Renomear um agente desliga o histórico dele, e a RLS passa a esconder as chamadas antigas; dois homônimos passam a ver os dados um do outro.
- ❌ Domínio livre: 136 colunas de domínio em `text`, **68 sem CHECK** (`m7.py`). Sem CHECK em `status`: 21 tabelas, entre elas `deals`, `crm_sync_queue`, `cadence_enrollments`, `renewals`, `scheduled_callbacks`, `coaching_assignments`, `time_off_requests`, `fraud_signals`. Receita e ranking filtram `deals.status = 'won'`: um `'Won'` some do relatório.
- ❌ Sem unicidade: `call_sessions.bitrix_call_id`, `(origem_sistema, origem_ref)`, `contacts.phone`, `contacts.external_id`, `contacts.email`. Reenvio externo ou importação duplica.
- ❌ Sem CHECK temporal: nenhuma constraint `ended_at >= started_at` nem `duration_seconds >= 0` em `call_sessions`/`hold_events`. `call_sessions.status` é anulável.
- ⚠️ Histórico: auditadas `agents`, `contacts`, `user_profiles`, `user_roles`, `permissions`, `voip_trunks`, `call_recordings`. **Sem trilha**: `call_sessions`, `deals`, `accounts`, `consent_records`, `dnc_list` (só remoção, na própria linha), `system_settings`, `webhook_secrets`. `entity_versions` existe, tem 0 linhas e nenhum trigger ou código a alimenta.
- ⚠️ Sem soft delete (0 colunas `deleted_at`), com CASCADE amplo: apagar uma `call_sessions` leva junto transcrição, resumo, análise e avaliação, e a gravação fica órfã (`SET NULL`). A regra do dono é que nada se apaga (`20261215160000_auditoria_guardada_para_sempre.sql:1`), mas a policy de DELETE existe para supervisão em chamadas e contatos.
- ⚠️ `cleanup_old_data()` ainda apaga `audit_logs` com 90 dias (`FN/cleanup_old_data:18`), contra a mesma regra. Sem chamador hoje e só `service_role` executa: risco de alguém religar.
- ⚠️ IP da auditoria: `inet_client_addr()` nos três gravadores. Atrás do pooler/PostgREST isso é o endereço interno, não o do usuário.
- ⚠️ `conversations`: policy compara `auth.uid() = id` (id do usuário com id da conversa), condição que nunca casa.

**Checklist**: ✅ lock otimista · ✅ idempotência do barramento · ⚠️ CHECK de domínio (50%) · ⚠️ trilha de alteração · ❌ trilha de permissão · ❌ unicidade externa · ❌ identidade por UUID · ❌ coerência de tempo

**Ações corretivas**
1. **P1 · `agent_id` como chave** — impacto alto, esforço G. Fase 1 já: `create unique index agents_name_uk on public.agents (lower(btrim(name)));` e trigger que propaga a renomeação. Fase 2: coluna `agent_id uuid references agents(id)` nas tabelas com RLS por nome, preenchida por trigger, e policies por `get_user_agent_id()`. Com 1 agente e 0 chamadas, **esta é a hora barata**. Aceite: renomear o agente não muda o que ele vê.
2. **P1 · CHECK da auditoria** — esforço P:
```sql
alter table public.audit_logs drop constraint audit_logs_resource_type_check;
alter table public.audit_logs add constraint audit_logs_resource_type_check check (resource_type in (/* lista atual */ 'role_permissions','permissions'));
```
   Melhor ainda: formato (`resource_type ~ '^[a-z_]{2,60}$'`) em vez de lista. Teste: alterar `role_permissions` tem de aumentar `audit_logs` em 1.
3. **P1 · Domínios de estado** — CHECK em `deals.status`, `crm_sync_queue.status`, `cadence_enrollments.status`, `scheduled_callbacks.status`, `renewals.status` e as outras 16. Tabelas vazias: entra sem limpeza.
4. **P2 · Unicidade e tempo**:
```sql
create unique index call_sessions_origem_uk on public.call_sessions (origem_sistema, origem_ref, started_at) where origem_ref is not null;
create unique index contacts_external_uk on public.contacts (external_id) where external_id is not null;
alter table public.call_sessions alter column status set not null,
  add constraint call_sessions_tempo_ck check (ended_at is null or ended_at >= started_at),
  add constraint call_sessions_dur_ck check (duration_seconds is null or duration_seconds >= 0);
```
   Confirmar com o dono se um telefone pode ter dois contatos antes de unificar `phone`.
5. **P2 · Trilha** em `call_sessions`, `deals`, `consent_records`, `dnc_list`, `system_settings`; dropar ou usar `entity_versions`.
6. **P3 · Dropar `cleanup_old_data()`**; IP do cliente por `request.headers`.

---

## 11. Lógica de Negócio (banco)

**Justificativa.** Os fluxos que receberam auditoria (reserva do discador, cadência, horário legal, fila do CRM) estão bem escritos: reserva atômica, falha fechada, motivo gravado. Mas há regras que dão resultado errado sem erro visível, no discador e nos números de gestão.

**Evidências**
- ✅ `claim_next_dialer_contact`: `FOR UPDATE SKIP LOCKED` numa operação. ✅ `check_calling_hours`: sem configuração, bloqueia. ✅ `cadence_tick`: idempotente por linha, pausa com motivo. ✅ `calculate_predictive_pace` limita entre mínimo e máximo. ✅ `call_scorecards_valida_transicao` é a única máquina de estados com transição validada.
- ❌ **Um contato concluído encerra a campanha**: `dialer_queue_espelha_campanha` traduz `completed` do **item** em `completed` da **campanha** (`FN/dialer_queue_espelha_campanha:15,21`), sem conferir se restam pendentes. O próximo item a volta para `active`. Entre um e outro, `apply_predictive_pacing` (que filtra `status = 'active'`) ignora a campanha, e a tela a mostra encerrada. E uma campanha encerrada reabre ao inserir contato.
- ❌ **Contato preso em `dialing`**: a reserva muda o status e nada devolve à fila se a aba fechar. Não há rotina que recupere (busca por `'dialing'` em `src`, `functions`, `migrations`) e `queue_health_rows` não olha `dialer_queue`.
- ❌ **`claim_next_dialer_contact` não confere a campanha**: reserva mesmo pausada ou encerrada; também não grava quem reservou (`assigned_agent`).
- ❌ **Bloqueio de rate limit dura a janela, não o prazo**: o registro `is_blocked` só é procurado dentro de `window_seconds` (`FN/check_rate_limit:28,36`), 60 s no padrão, enquanto a resposta anuncia `block_duration_seconds` = 3600 (`:43`). `rate_limit_settings` tem 0 linhas: o padrão vale para tudo. Contagem e inserção não são atômicas.
- ❌ **Agente nunca fica inativo**: `is_active_agent` testa `status != 'inactive'` (`FN/is_active_agent:12`), mas o CHECK de `agents.status` só aceita `available, busy, away, offline`. A guarda é sempre verdadeira; quem saiu da empresa segue "ativo" enquanto o vínculo existir.
- ⚠️ **Receita pela data de edição**: ranking e `financial_impact_daily` contam `deals` ganhos por `updated_at`. Editar uma observação leva a venda para o mês atual. Não existe `won_at`.
- ⚠️ **Custo fixo de 15 centavos/min** no ranking (`FN/get_agent_financial_leaderboard:21`) e em `financial_impact_daily`, ignorando `voip_trunks.cost_per_minute_cents`; a divisão inteira por chamada arredonda para baixo e zera chamadas com menos de 4 segundos.
- ⚠️ **Indicadores de fila com nome trocado**: `get_queue_stats` calcula "tempo médio de espera" sobre `hold_events` (cliente em pausa, já atendido) e "nível de serviço" como concluídas ÷ total. Nenhum dos dois é o que o nome diz.
- ⚠️ **"Hoje" em UTC**: `CURRENT_DATE` em `get_dashboard_stats:8-9` e `get_queue_stats:8`. Se o banco está em UTC (padrão; o retrato veio sem o fuso, NÃO VERIFICADO), o painel zera às 21h de Brasília.
- ⚠️ `calculate_predictive_pace` é global: agentes, taxa de conexão e abandono de **todas** as campanhas; duas campanhas preditivas contam os mesmos agentes livres duas vezes.
- ⚠️ `call_sessions` sem transição de estado: o agente pode reabrir ou alterar duração da própria chamada concluída, e isso alimenta ranking e barramento.
- ❌ **A senha do tronco SIP não sai para o softphone**: `sip-config` lê o Vault com o cliente `service_role` (`supabase/functions/sip-config/index.ts:51,146` → `_shared/sip-secret.ts:49`), mas `voip_trunk_secret_read` começa por `assert_voip_trunk_admin()`, que levanta 42501 quando `auth.uid()` é nulo (corpo em produção: `FN/assert_voip_trunk_admin`). Token `service_role` não tem usuário, então a chamada falha sempre, para agente e para admin, e a edge responde 500. Vale para tronco com `vault_secret_name`. **Gravar também falha**: `voip-trunks-manage/index.ts:66-69` usa o mesmo cliente `service_role`; e, mesmo com sessão de admin, trocar uma senha existente quebra, porque `voip_trunk_secret_upsert` declara `v_id bigint` e `vault.secrets.id` é `uuid`. Lido no código e no corpo da função; não executado (NÃO VERIFICADO em chamada real). Compatível com 0 `call_sessions` e com as descrições dos 2 segredos de tronco no Vault (`CTX/vault.md`), que não são o texto que a edge gravaria (`Senha do tronco SIP (etapa 020)`).
- ⚠️ `sync-crm-queue` conclui itens sem efeito (dimensão 4).

**Checklist**: ✅ reserva atômica · ✅ horário legal · ✅ cadência · ❌ ciclo da campanha · ❌ recuperação de reserva · ❌ duração do bloqueio · ❌ desligamento de agente · ⚠️ métricas financeiras · ⚠️ fuso

**Ações corretivas**
1. **P1 · Fim da campanha** — esforço P:
```sql
-- dentro de dialer_queue_espelha_campanha, no lugar de WHEN 'completed' THEN 'completed'
if NEW.status in ('completed','skipped','failed') then
  update public.dialer_campaigns c set status = 'completed', updated_at = now()
   where c.id = NEW.campaign_id and c.status = 'active'
     and not exists (select 1 from public.dialer_queue q
                      where q.campaign_id = c.id and q.status in ('pending','dialing'));
end if;
return NEW;
```
   Aceite: 3 contatos, 1 concluído: campanha `active`; os 3: `completed`.
2. **P1 · Reserva**: exigir `exists (select 1 from dialer_campaigns c where c.id = p_campaign_id and c.status = 'active')`, gravar `assigned_agent`, e cron que devolve a `pending` item em `dialing` há mais de `call_timeout_seconds + 5 min`, respeitando `retry_attempts`. Incluir `dialer_queue` em `queue_health_rows`.
3. **P1 · Desativar agente**: coluna `agents.is_active boolean not null default true`; `is_active_agent`, `get_user_agent_name` e `get_user_agent_id` exigindo `is_active`. Aceite: agente inativo lê 0 chamadas.
4. **P1 · Senha do tronco para a edge** — esforço P. Nas três `voip_trunk_secret_*`, aceitar `service_role` e fechar para o navegador (resolve junto o escopo do Vault, dimensão 16, ação 3):
```sql
-- no lugar do perform public.assert_voip_trunk_admin();
if coalesce(auth.role(), '') <> 'service_role' then perform public.assert_voip_trunk_admin(); end if;
if p_nome !~ '^sip_trunk_[0-9a-f-]{36}$' then raise exception 'nome fora do escopo' using errcode = '42501'; end if;
```
   No `upsert`, `v_id uuid`. Depois, revogar as três de `authenticated` (quem confere o papel é a edge). Teste novo com `set local role service_role`, que hoje não existe em `supabase/tests`. Aceite: agente com tronco atribuído recebe `connectable: true`.
5. **P2 · Rate limit**: guardar `blocked_until` e checá-lo antes da janela; contagem por `insert ... on conflict do update` numa linha por (ip, endpoint, janela).
6. **P2 · `deals.won_at`** preenchida por trigger na transição; ranking por ela; custo pela tarifa do tronco usado (`voip_trunk_usage_metrics`), somando segundos antes de dividir.
7. **P2 · Métricas**: `(now() at time zone 'America/Sao_Paulo')::date`; renomear ou recalcular espera e nível de serviço a partir do tempo até atender (não há coluna `answered_at` em `call_sessions`: criar).

---

## 14. Performance (banco)

**Justificativa.** Para o volume atual sobra desempenho: índices em quase toda FK, `auth.uid()` já em subselect em 100% das policies, sem índice inválido. O que limita a escala são as funções auxiliares avaliadas linha a linha, já visíveis em 5 mil linhas, e testes pesados rodando em produção.

**Evidências**
- ✅ 0 policies com `auth.uid()` fora de `(select ...)` (`m1.py`).
- ❌ **336 de 473 policies** chamam `is_admin_or_supervisor()`, `get_user_agent_name()`, `get_user_role()` etc. **sem** subselect. São `STABLE`, mas o Postgres as reavalia por linha. Medido: a listagem de `audit_logs` por `authenticated` (`ORDER BY created_at DESC LIMIT`) leva em média **1.061 ms** com ~5,2 mil linhas (`CTX/stats.md`, consultas custosas), policy `get_user_role() = 'admin'` (`CTX/policies.md:48`). `user_roles` acumula **~15,3 milhões** de varreduras com 5 linhas; `agents` e `user_profiles`, ~2,1 milhões cada.
- ⚠️ 166 combinações tabela/comando com mais de uma policy permissiva (148 com 2, 16 com 3, 2 com 4: `conversations` e `conversation_messages`).
- ❌ **Teste de carga em produção**: `supabase/tests/etapa_242_indices_uso_real_rls_test.sql:46-48` insere 200 mil linhas em `call_quality_metrics`; roda contra o banco real em toda PR que toca migrations ou testes e às segundas (`migrations.yml`, passo "Testes de RLS"). Foram ~13 execuções de 10,8 s desde 20/12, e a tabela, **com 0 linhas, ocupa 21,9 MB de índice**. O `ROLLBACK` não devolve espaço nem WAL.
- ⚠️ 5 FKs sem índice, todas em `call_queues` (4 `*_prompt_id` e `overflow_queue_id`). Baixo impacto.
- ⚠️ **11 índices idênticos ao da própria UNIQUE** (`idx_account_lockouts_email`, `idx_active_sessions_token`, `idx_call_transcripts_searchable_call_session_id`, `idx_calling_hours_region`, `idx_chat_sessions_token`, `idx_contact_engagement_patterns_contact_id`, `idx_dnc_phone_normalized`, `idx_geo_restrictions_country_code`, `idx_user_ip_restrictions_user_id`, `idx_user_mfa_settings_user_id`, `idx_user_passkeys_credential_id`) e 30 pares em que um é prefixo do outro.
- ⚠️ 314 de 583 índices com 0 uso (172 não únicos, 3,2 MB). Com o sistema parado, isso não prova inutilidade; reavaliar com tráfego. O job 136 zera essas estatísticas em 01/01.
- ⚠️ `performance_metrics` é a maior tabela (35,6 MB, ~11,5 mil linhas mortas): telemetria de página dentro do banco transacional.
- ⚠️ `check_cron_health()` custa 1,8 s por hora; o próprio coletor de contexto é a consulta mais cara (776 s em 5 dias).
- ⚠️ Busca de contatos com `to_tsvector('english', name)` para nomes em português; o índice trigram já cobre.
- ⚠️ `enforce_optimistic_lock` pode abrir até 4 conexões `dblink` dentro da transação do conflito, segurando a linha.

**Checklist**: ✅ InitPlan de `auth.uid()` · ❌ InitPlan dos helpers · ✅ índices de FK (141/146) · ⚠️ duplicados · ⚠️ policies múltiplas · ❌ carga de teste em produção · ✅ timeouts (3 s `anon`, 8 s `authenticated`)

**Ações corretivas**
1. **P1 · Subselect nos helpers** — esforço M, mecânico, sem mudar regra:
```sql
do $$ declare p record; u text; c text; pad text := '(?<!SELECT )(public\.)?(is_admin_or_supervisor|get_user_agent_name|get_user_agent_id|get_user_role|is_admin|is_supervisor)\(\)';
begin
  for p in select * from pg_policies where schemaname='public' loop
    u := regexp_replace(p.qual, pad, '(SELECT public.\2())', 'g');
    c := regexp_replace(p.with_check, pad, '(SELECT public.\2())', 'g');
    if u is distinct from p.qual or c is distinct from p.with_check then
      execute format('alter policy %I on public.%I %s %s', p.policyname, p.tablename,
        case when u is not null then 'using ('||u||')' else '' end,
        case when c is not null then 'with check ('||c||')' else '' end);
    end if;
  end loop; end $$;
```
   Rodar antes no banco descartável com a suíte de RLS. Aceite: 0 policies chamando as funções sem subconsulta e a listagem de `audit_logs` abaixo de 50 ms.
2. **P1 · Tirar os testes de produção**: em PR, rodar `supabase/tests` no Postgres do `banco-virgem.yml`; em produção só leitura de catálogo. Depois `reindex table concurrently public.call_quality_metrics;`. Aceite: nenhum `generate_series` em `pg_stat_statements` de produção.
3. **P2 · Dropar os 11 índices duplicados** e consolidar as policies com 3 ou mais permissivas.
4. **P3 · Índices de FK em `call_queues`**; telemetria fora do banco ou por amostragem.

---

## 16. Segurança (banco)

**Justificativa.** Boas práticas consistentes (Vault para senhas SIP e tokens, `search_path` fixo em 152/152 funções, execução revogada das funções perigosas). Mas gravação, dado de RH e histórico de cliente estão ao alcance de qualquer conta, um admin lê qualquer segredo do Vault pelo navegador, e a parte de LGPD está incompleta para um sistema que grava voz.

**Evidências**
- ✅ 152 funções, 136 `SECURITY DEFINER`, **0 sem `search_path`**. 66 executáveis por `authenticated`; 69 só `service_role`.
- ✅ Só `service_role` executa: `exec_sql`, `dp_ler_colaboradores`, `rh_espelho_*`, `eventos_*` (inclusive a que lê HMAC), `edge_function_url`, `retencao_*`, `purgar_*`, `token_cron_valido`, `record_failed_login`, `descartar_indice` (`m3.py`).
- ✅ 18 segredos no Vault (só nomes no retrato). `optimistic_lock_writer`: login, sem herança, **apenas INSERT** em `optimistic_lock_conflicts` (`m4.py`): mínimo de fato.
- ❌ **Leitor de Vault sem escopo**: `voip_trunk_secret_read(p_nome)` devolve o segredo de **qualquer nome** (`FN/voip_trunk_secret_read:14`), executável pelo navegador de um admin. Alcança o DSN do Departamento Pessoal, o HMAC do barramento e os tokens de cron. `voip_trunk_secret_delete` também **apaga** qualquer nome. Só `voip_trunk_secret_upsert` valida o formato. Uma sessão de admin roubada (XSS, máquina aberta) vira acesso a outro sistema. O código só usa o prefixo `sip_trunk_` (`supabase/functions/_shared/sip-secret.ts:49-50`).
- ⚠️ **`dblink` no schema `public`**, criado sem `REVOKE` (`20261122210000…:16`, `20261206210000…:16`; nenhuma migration revoga suas funções). As funções de extensão não aparecem no retrato: se `anon`/`authenticated` as executam é **NÃO VERIFICADO**. No Postgres o EXECUTE nasce para PUBLIC (exceto `dblink_connect_u`), e `public` é schema exposto. Conferir com `select p.oid::regprocedure, has_function_privilege('anon',p.oid,'EXECUTE') from pg_proc p where proname like 'dblink%';`. Se positivo, o banco pode ser usado para abrir conexões de rede a pedido de fora: P0.
- ⚠️ `exec_sql(query)` executa SQL livre como dono do banco e, em erro, **executa de novo** fora do SELECT (`FN/exec_sql:14`). Só `service_role`, mas transforma vazamento dessa chave em controle total do esquema.
- ⚠️ CI: `migrations.yml` executa, em `pull_request`, os `.sql` do próprio branch com a credencial `postgres` de produção, sem aprovação. Quem abre PR no repo (fork não recebe segredo) escreve em produção antes de revisão; basta um teste sem `begin`.
- ⚠️ **Buckets**: só `avatars` tem limite (2 MB, 4 tipos). `call-recordings`, `data-lake-exports`, `queue-audio`, `virtual-fax-docs` sem tamanho nem tipo (`CTX/storage.md`), com INSERT aberto a qualquer logado.
- ⚠️ `data-lake-exports` já tem 4 arquivos (81 KB). Os exports podem conter `call_sessions`, `contacts`, `deals`, `audit_logs` (`src/hooks/useDataLakeExports.ts:5`). Conteúdo: NÃO VERIFICADO.
- ⚠️ `login_attempts` ~4,9 mil e **`account_lockouts` ~830 e-mails distintos para 11 usuários**: teste automatizado ou tentativa de adivinhação; origem NÃO VERIFICADA. `account_lockouts` não tem retenção.
- ⚠️ Extensões `pg_trgm` e `vector` em `public`: cosmético.

**LGPD**
- ❌ Gravações **sem retenção**: o job `cleanup-recordings-daily` foi desligado (`20261215160000_auditoria_guardada_para_sempre.sql:9-13`) por regra do dono, "nenhuma informação é apagada". Para voz de cliente, guardar sem prazo exige finalidade e base legal documentadas. A decisão é dele; hoje há 0 gravações.
- ❌ **Sem direito ao apagamento**: nenhuma função ou edge anonimiza um titular. Excluir o contato não resolve: `process_audit_log` copia a linha inteira para `audit_logs.details`, que é eterno, e `call_sessions.caller_name/caller_phone` permanecem.
- ⚠️ Consentimento em duas tabelas, ambas `ON DELETE CASCADE` com o contato: apagar o contato destrói a prova. O registro da gravação (`useCallRecording`) não consulta `consent_records` (nenhuma referência no hook).
- ⚠️ Biometria: `voice_prints.embedding` é dado sensível; sem coluna de consentimento, sem prazo, e **admin lê o vetor de todos** (`CTX/policies.md:437`), embora a verificação seja feita por edge.

**Checklist**: ✅ `search_path` · ✅ Vault · ✅ role mínimo · ✅ funções perigosas revogadas · ❌ leitor de Vault restrito · ❌ gravação restrita · ❌ apagamento · ❌ retenção de voz · ⚠️ limites de bucket · ⚠️ produção no CI · NÃO AUDITÁVEL: grants do `dblink`, SSL, restrição de rede, proteção contra senha vazada

**Ações corretivas**
1. **P0 · Storage, RPC e cadastro**: ações 1 a 3 da dimensão 3.
2. **P0/P1 · `dblink`** — esforço P. Medir com a consulta acima; em seguida, como dono da extensão: `revoke execute` de todas as funções `dblink*` de `public, anon, authenticated`; ideal mover para `extensions`. `enforce_optimistic_lock` e `dp_ler_colaboradores` são `SECURITY DEFINER` de `postgres`: dar EXECUTE a `postgres` antes. Aceite: consulta devolve `false` em todas.
3. **P1 · Escopo do Vault**: em `voip_trunk_secret_read` e `voip_trunk_secret_delete`, `if p_nome !~ '^sip_trunk_[0-9a-f-]{36}$' then raise exception 'nome fora do escopo' using errcode='42501'; end if;` e revogar a leitura de `authenticated` (a edge chama com `service_role`; ver dimensão 11, ação 4). Aceite: admin pedindo outro nome recebe 42501.
4. **P1 · CI fora de produção**: dimensão 14, ação 2; se mantiver, usar `environment` com aprovação e role somente leitura.
5. **P1 · LGPD**: `anonimizar_titular(p_telefone)` (só admin, com registro do pedido) limpando `contacts`, `call_sessions`, transcrições, `audit_logs.details` e objetos; `process_audit_log` gravando só colunas alteradas e mascarando telefone/e-mail; FKs de consentimento para `SET NULL` com telefone preservado; tirar o SELECT de admin em `voice_prints`. Levar ao dono a decisão do prazo das gravações.
6. **P2 · Buckets**:
```sql
update storage.buckets set file_size_limit = 104857600, allowed_mime_types = array['audio/webm','audio/mpeg','audio/wav','audio/ogg'] where id = 'call-recordings';
update storage.buckets set file_size_limit = 10485760, allowed_mime_types = array['audio/mpeg','audio/wav'] where id = 'queue-audio';
update storage.buckets set file_size_limit = 20971520, allowed_mime_types = array['application/pdf','image/tiff','image/png','image/jpeg'] where id = 'virtual-fax-docs';
update storage.buckets set file_size_limit = 209715200 where id = 'data-lake-exports';
```
7. **P2 · `exec_sql`**: achar os usos com `service_role` e remover; no mínimo tirar o bloco `exception ... execute query`.
8. **P2 · `webhook_secrets` no Vault** e `backup_codes` só como hash, gerado por edge.

---

## Achados mais graves

| # | Prioridade | Achado | O que tentei para refutar |
|---|---|---|---|
| 1 | P0 | **Qualquer conta lê o histórico de chamadas de todos** por `get_call_history_with_summaries` (`SECURITY DEFINER`, sem guarda). | Li o corpo inteiro: nenhuma checagem. `execute_api_roles` = `authenticated, service_role`. O `REVOKE` de `20260507210614:45` só tira `PUBLIC`. Nenhuma migration de dezembro mexe nela. Atenuante: 0 chamadas hoje. |
| 2 | P0 | **Qualquer conta lê e grava em `call-recordings`, `data-lake-exports`, `virtual-fax-docs`, `queue-audio`.** | Procurei policy restritiva: 0 RESTRICTIVE em 473. As policies antigas por dono não estão em produção. `20261207030000` corrigiu só o DELETE. Bucket é privado, mas isso só barra URL pública. Atenuante: 4 objetos, todos em exports. |
| 3 | P0 (depende do Auth) | **Cadastro público dá conta `authenticated` sem aprovação**, o que transforma 1, 2 e 7 em exposição externa. | `/register` está em rota pública e chama `signUp`; `handle_new_user` não filtra domínio. Se o signup estiver desligado no Auth, cai para P1: NÃO VERIFICADO (401). |
| 4 | P1 (P0 se confirmado) | **`dblink` em `public` sem REVOKE**: possível uso do banco para conexões de rede. | Busquei `revoke` ligado a `dblink` em 382 migrations: nenhum. O retrato não traz ACL de função de extensão: falta a consulta. |
| 5 | P1 | **Admin lê qualquer segredo do Vault pelo navegador** (`voip_trunk_secret_read`), incluindo o DSN do Departamento Pessoal. | `assert_voip_trunk_admin` barra não admin; não há filtro de nome. EXECUTE de `authenticated` confirmado. |
| 6 | P1 | **Trocar o próprio nome dá acesso às mensagens de outro agente** (`conversation_messages`). | `prevent_role_escalation` só protege `role` e `agent_id`. Policy permissiva soma por OR. Sem CHECK ou UNIQUE em `full_name`. Atenuante: 0 mensagens hoje. |
| 7 | P1 | **Dados de RH de 16 pessoas (matrícula, admissão, desligamento) para qualquer logado.** Dado real, já em produção. | Policy `USING (true)`; o grant existe para `authenticated` e não para `anon`; a restrição está só na rota do front. |
| 8 | P1 | **Trigger de contato no barramento não está em produção**, mas o código que removeu o Bitrix24 conta com ele: contato novo não é publicado e não deixa rastro. | `publica_contato_registrado` ausente de `functions` e `z_contato_registrado_publica` ausente de `triggers`; o irmão `z_ligacao_registrada_publica` está lá, logo o retrato captura esse tipo de objeto. |

Fora da lista por não ser vazamento, mas a olhar primeiro: **gravar e ler a senha SIP pelas edges falha pela leitura do código** (dimensão 11), o que impede o softphone de registrar por tronco.

Logo abaixo do corte: mudança na matriz de permissões sem auditoria (CHECK × trigger); campanha encerrada pelo primeiro contato concluído; teste de 200 mil linhas em produção; ausência de apagamento de titular.

## Anexo — divergência do ledger `supabase_migrations` × repo

No ledger e não no repo (1): `20261123030000` hold_time_from_events (o mesmo nome existe no repo com outra versão).

No repo e não no ledger (104): `20261128170000`, `20261129120000`, `20261129140000`, `20261129150000`, `20261129180000`, `20261129200000`, `20261129220000`, `20261129230000`, `20261129240000`, `20261203210000`, `20261203230000`, `20261203233000`, `20261204011000`, `20261204030000`, `20261204050000`, `20261204060000`, `20261204070000`, `20261204071000`, `20261204120000`, `20261204140000`, `20261204150000`, `20261204160000`, `20261204180000`, `20261204190000`, `20261204200000`, `20261204210000`, `20261204220000`, `20261204230000`, `20261204240000`, `20261204250000`, `20261204260000`, `20261204270000`, `20261204280000`, `20261204290000`, `20261204300000`, `20261204310000`, `20261204320000`, `20261204330000`, `20261204340000`, `20261204350000`, `20261205000000`, `20261205001000`, `20261205002000`, `20261205002500`, `20261205003000`, `20261205004000`, `20261205005000`, `20261205005500`, `20261205005600`, `20261205010000`, `20261205091000`, `20261205130000`, `20261205140000`, `20261205150000`, `20261205160000`, `20261205161000`, `20261205170000`, `20261205171000`, `20261205180000`, `20261205190000`, `20261206180000`, `20261206210000`, `20261206220000`, `20261206230000`, `20261207030000`, `20261207190000`, `20261207230000`, `20261207233000`, `20261208080000`, `20261208130000`, `20261209180000`, `20261209200000`, `20261209210000`, `20261210180000`, `20261211120000`, `20261211140000`, `20261212120000`, `20261212130000`, `20261212150000`, `20261212160000`, `20261212170000`, `20261212180000`, `20261212233000`, `20261213001000`, `20261213120000`, `20261213130000`, `20261213140000`, `20261213150000`, `20261213160000`, `20261213170000`, `20261213180000`, `20261213190000`, `20261213200000`, `20261213220000`, `20261213240000`, `20261215160000`, `20261217060000`, `20261217061000`, `20261219120000`, `20261219234500`, `20261220121500`, `20261220150000`, `20261221201000`, `20261222180000`.
