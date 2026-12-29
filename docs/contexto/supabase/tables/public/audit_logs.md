# public.audit_logs

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | sim |
| policies | 3 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `user_id` | `uuid` | sim |  |  |  |
| 3 | `user_email` | `text` | sim |  |  |  |
| 4 | `user_role` | `text` | sim |  |  |  |
| 5 | `action` | `text` | não |  |  |  |
| 6 | `resource_type` | `text` | não |  |  | Tipo do recurso auditado: ou o nome da tabela de destino de resource_id, ou um marcador sintetico sem tabela. Valores medidos em producao em 2026-11-27: contacts (tabela public.contacts), contact (grafia antiga da MESMA tabela), user_profiles, agents, user_roles, consent_record (tabela public.consent_records), call_recordings, voip_trunks, call_transcription (tabela public.call_transcriptions), call_analysis (tabela public.call_analyses), webhook, edge_function, api_endpoint, system e SYSTEM (evento de sistema, sem tabela de destino). Mapa completo em docs/agentes/banco.md. CHECK previsto na etapa 139. |
| 7 | `resource_id` | `text` | sim |  |  | Id em texto da linha indicada por resource_type (nao ha FK: o tipo escolhe a tabela). NULL ou vazio nos tipos sinteticos (system/SYSTEM, edge_function, api_endpoint). A funcao public.log_audit_event(text,text,text,jsonb) grava o valor cru recebido; nenhuma validacao de existencia e feita aqui. |
| 8 | `details` | `jsonb` | sim | `'{}'::jsonb` |  |  |
| 9 | `ip_address` | `text` | sim |  |  |  |
| 10 | `user_agent` | `text` | sim |  |  |  |
| 11 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| audit_logs_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| audit_logs_resource_type_check | CHECK | `CHECK (resource_type = ANY (ARRAY['contact'::text, 'contact_interaction'::text, 'call_session'::text, 'call_transcription'::text, 'call_recording'::text, 'call_analysis'::text, 'call_summary'::text, 'agent'::text, 'user_profile'::text, 'coaching_recommendation'::text, 'scheduled_callback'::text, 'dialer_campaign'::text, 'dialer_queue'::text, 'api_endpoint'::text, 'authentication'::text, 'consent_record'::text, 'extension_bulk'::text, 'password_reset_request'::text, 'system_maintenance'::text, 'webhook'::text, 'voip_trunk'::text, 'integration'::text, 'user_roles'::text, 'system'::text, 'contacts'::text, 'user_profiles'::text, 'voip_trunks'::text, 'call_recordings'::text, 'edge_function'::text, 'agents'::text]))` |  |  | sim |
| audit_logs_user_id_fkey | FOREIGN KEY | `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| audit_logs_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX audit_logs_pkey ON public.audit_logs USING btree (id)` |
| idx_audit_action_timestamp | btree | action, created_at | não | sim |  | `CREATE INDEX idx_audit_action_timestamp ON public.audit_logs USING btree (action, created_at DESC)` |
| idx_audit_logs_action | btree | action | não | sim |  | `CREATE INDEX idx_audit_logs_action ON public.audit_logs USING btree (action)` |
| idx_audit_logs_created_at | btree | created_at | não | sim |  | `CREATE INDEX idx_audit_logs_created_at ON public.audit_logs USING btree (created_at DESC)` |
| idx_audit_logs_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_audit_logs_created_brin ON public.audit_logs USING brin (created_at) WITH (pages_per_range='32')` |
| idx_audit_logs_resource_type | btree | resource_type | não | sim |  | `CREATE INDEX idx_audit_logs_resource_type ON public.audit_logs USING btree (resource_type)` |
| idx_audit_logs_resource_type_created | btree | resource_type, created_at | não | sim |  | `CREATE INDEX idx_audit_logs_resource_type_created ON public.audit_logs USING btree (resource_type, created_at DESC)` |
| idx_audit_logs_user_email_trgm | gin | user_email | não | sim |  | `CREATE INDEX idx_audit_logs_user_email_trgm ON public.audit_logs USING gin (user_email gin_trgm_ops)` |
| idx_audit_logs_user_id | btree | user_id | não | sim |  | `CREATE INDEX idx_audit_logs_user_id ON public.audit_logs USING btree (user_id)` |
| idx_audit_user_timestamp | btree | user_id, created_at | não | sim |  | `CREATE INDEX idx_audit_user_timestamp ON public.audit_logs USING btree (user_id, created_at DESC)` |


## Policies (RLS)

### `Admins can view audit_logs`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(get_user_role() = 'admin'::text)` |
| WITH CHECK |  |

### `Block direct delete audit_logs`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `false` |
| WITH CHECK |  |

### `Block direct insert audit_logs`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `false` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| check_suspicious_activity_trigger | AFTER | INSERT | ROW | enabled | public.check_suspicious_activity |
| registro_guarda_anterior | AFTER | UPDATE | ROW | always | public.audit_table_change |
| registro_nao_apaga | BEFORE | DELETE | ROW | always | public.registro_recusa_apagar |
| registro_nao_trunca | BEFORE | TRUNCATE | STATEMENT | always | public.registro_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| anon | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
