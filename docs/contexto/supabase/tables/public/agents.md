# public.agents

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `name` | `text` | não |  |  |  |
| 3 | `extension` | `text` | não |  |  |  |
| 4 | `email` | `text` | sim |  |  |  |
| 5 | `status` | `text` | não | `'offline'::text` |  | Vocabulario unico (etapa 117): available = disponivel para receber chamada; busy = em chamada; away = em pausa; offline = fora. Fonte: src/lib/agentStatus.ts. |
| 6 | `avatar_url` | `text` | sim |  |  |  |
| 7 | `department` | `text` | sim |  |  |  |
| 8 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 9 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `version` | `integer` | não | `1` |  |  |
| 11 | `max_concurrent_calls` | `integer` | não | `1` |  | Quantas chamadas este agente atende ao mesmo tempo. Teto absoluto de 5 na interface. |
| 12 | `colaborador_origem_id` | `uuid` | sim |  |  | public.colaboradores.id no DP V3. Fonte do cargo/departamento; o Hello nao edita. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| agents_extension_key | UNIQUE | `UNIQUE (extension)` |  |  | sim |
| agents_max_concurrent_calls_check | CHECK | `CHECK (max_concurrent_calls >= 1 AND max_concurrent_calls <= 5)` |  |  | sim |
| agents_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| agents_status_check | CHECK | `CHECK (status = ANY (ARRAY['available'::text, 'busy'::text, 'away'::text, 'offline'::text]))` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.agent_badges | agent_badges_agent_id_fkey | agent_id | CASCADE |
| public.agent_status_history | agent_status_history_agent_id_fkey | agent_id | SET NULL |
| public.agent_trunk_assignments | agent_trunk_assignments_agent_id_fkey | agent_id | CASCADE |
| public.agent_weekly_stats | agent_weekly_stats_agent_id_fkey | agent_id | CASCADE |
| public.call_queue_members | call_queue_members_agent_id_fkey | agent_id | CASCADE |
| public.coaching_recommendations | coaching_recommendations_agent_id_fkey | agent_id | CASCADE |
| public.ring_group_members | ring_group_members_agent_id_fkey | agent_id | CASCADE |
| public.shift_swap_suggestions | shift_swap_suggestions_from_agent_id_fkey | from_agent_id | CASCADE |
| public.shift_swap_suggestions | shift_swap_suggestions_to_agent_id_fkey | to_agent_id | CASCADE |
| public.user_profiles | user_profiles_agent_id_fkey | agent_id | NO ACTION |
| public.voip_trunk_usage_metrics | voip_trunk_usage_metrics_agent_id_fkey | agent_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| agents_extension_key | btree | extension | sim | sim |  | `CREATE UNIQUE INDEX agents_extension_key ON public.agents USING btree (extension)` |
| agents_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX agents_pkey ON public.agents USING btree (id)` |


## Policies (RLS)

### `Admins can manage agents`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_supervisor()` |
| WITH CHECK |  |

### `Agents can view own record, admins/supervisors view all`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (id = get_user_agent_id()))` |
| WITH CHECK |  |

### `Users can view agents`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(( SELECT auth.uid() AS uid) IS NOT NULL)` |
| WITH CHECK |  |

### `cadastro_so_do_administrador_delete`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `( SELECT gravacao_ve_todas() AS gravacao_ve_todas)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| agents_optimistic_lock | BEFORE | UPDATE | ROW | enabled | public.enforce_optimistic_lock |
| audit_agents_trigger | AFTER | INSERT OR DELETE OR UPDATE | ROW | enabled | public.process_audit_log |
| gestor_desligado_perde_papel | AFTER | UPDATE | STATEMENT | enabled | public.gestor_desligado_perde_papel |
| guard_ramal_com_gravacao | BEFORE | DELETE OR UPDATE | ROW | enabled | public.guard_ramal_com_gravacao |
| guard_vinculo_colaborador | BEFORE | INSERT OR UPDATE | ROW | enabled | public.guard_vinculo_colaborador |
| trg_agents_status_history | AFTER | INSERT OR UPDATE | ROW | enabled | public.registrar_mudanca_status_agente |
| update_agents_updated_at | BEFORE | UPDATE | ROW | enabled | public.update_updated_at_column |
| zz_guard_identidade_atendente | BEFORE | INSERT OR UPDATE | ROW | enabled | public.guard_identidade_atendente |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
