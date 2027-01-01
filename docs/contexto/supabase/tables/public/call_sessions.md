# public.call_sessions

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 10 |
| realtime (publication) | sim |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.financial_impact_daily |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `caller_name` | `text` | sim |  |  |  |
| 3 | `caller_phone` | `text` | sim |  |  |  |
| 4 | `agent_name` | `text` | sim |  |  |  |
| 5 | `started_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `ended_at` | `timestamp with time zone` | sim |  |  |  |
| 7 | `duration_seconds` | `integer` | sim |  |  |  |
| 8 | `status` | `text` | sim | `'active'::text` |  | active\|ringing\|on_hold = chamada em curso (CHAMADA_EM_CURSO em useQueueMetrics); completed = atendida e encerrada; missed = nao atendida; abandoned = desistiu na espera; failed = erro; cancelled = cancelada antes de completar. Etapa 147. |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `contact_id` | `uuid` | sim |  |  |  |
| 11 | `hold_time_seconds` | `integer` | sim | `0` |  |  |
| 12 | `hold_count` | `integer` | sim | `0` |  |  |
| 13 | `deal_id` | `uuid` | sim |  |  |  |
| 14 | `direction` | `text` | sim | `'inbound'::text` |  |  |
| 15 | `bitrix_call_id` | `text` | sim |  |  | CALL_ID devolvido por telephony.externalcall.register no Bitrix24; usado no telephony.externalcall.finish. NULL = chamada nao registrada no CRM (Bitrix fora do ar ou canal sem numero) - etapa 081. |
| 16 | `origem_sistema` | `text` | sim |  |  | Sistema que pediu a ligacao via deep link (singu\|champions\|supply\|finance\|dp\|loggi\|lalamove\|estoki\|zapp\|gifts). Nulo quando o operador discou direto no Hello. |
| 17 | `origem_ref` | `text` | sim |  |  | Identificador do registro no sistema de origem (id do contato, da OS, do pedido). Nulo quando nao veio ref no deep link. |
| 18 | `atendente_ref` | `text` | sim |  |  | Quem atendeu, por identificador: agente:<agents.id> ou bitrix:<bitrix_users.id>. Preenchido pelo banco; o cliente nao altera. |
| 19 | `origem_detalhe` | `jsonb` | sim |  |  | Ligacao antiga: codigo de encerramento, ramal, atividade e cliente como estavam na origem; em "audio", a copia local do som. |
| 20 | `arquivada_em` | `timestamp with time zone` | sim |  |  | Ligacao fora das telas e dos relatorios por atendente. Nao se apaga: quem arquiva diz o motivo (ligacao_arquivar). |
| 21 | `arquivada_por` | `uuid` | sim |  |  |  |
| 22 | `arquivo_motivo` | `text` | sim |  |  |  |
| 23 | `cliente_singu_contato_id` | `uuid` | sim |  |  | Contato no Singu (dono do cadastro de clientes), quando a origem ja trazia o vinculo. |
| 24 | `cliente_singu_empresa_id` | `uuid` | sim |  |  | Empresa no Singu (dono do cadastro de clientes), quando a origem ja trazia o vinculo. |
| 25 | `criada_por` | `uuid` | sim | `auth.uid()` |  | Login que criou a linha pela tela. O banco preenche; o cliente nao escolhe. Nulo = entrou pelo servidor. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| call_sessions_contact_id_fkey | FOREIGN KEY | `FOREIGN KEY (contact_id) REFERENCES contacts(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| call_sessions_deal_id_fkey | FOREIGN KEY | `FOREIGN KEY (deal_id) REFERENCES deals(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| call_sessions_direction_check | CHECK | `CHECK (direction = ANY (ARRAY['inbound'::text, 'outbound'::text]))` |  |  | sim |
| call_sessions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| call_sessions_status_check | CHECK | `CHECK (status = ANY (ARRAY['active'::text, 'ringing'::text, 'on_hold'::text, 'completed'::text, 'missed'::text, 'abandoned'::text, 'failed'::text, 'cancelled'::text]))` |  |  | sim |
| ligacao_arquivada_com_motivo | CHECK | `CHECK ( CASE     WHEN arquivada_em IS NULL THEN arquivada_por IS NULL AND arquivo_motivo IS NULL     ELSE arquivada_por IS NOT NULL AND arquivo_motivo IS NOT NULL AND char_length(btrim(arquivo_motivo)) >= 5 AND char_length(btrim(arquivo_motivo)) <= 500 END)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.barge_in_sessions | barge_in_sessions_call_session_id_fkey | call_session_id | CASCADE |
| public.call_alerts | call_alerts_call_session_id_fkey | call_session_id | CASCADE |
| public.call_analyses | call_analyses_call_session_id_fkey | call_session_id | CASCADE |
| public.call_key_moments | call_key_moments_call_session_id_fkey | call_session_id | CASCADE |
| public.call_quality_metrics | call_quality_metrics_call_session_id_fkey | call_session_id | CASCADE |
| public.call_recordings | call_recordings_call_session_id_fkey | call_session_id | RESTRICT |
| public.call_scorecards | call_scorecards_call_session_id_fkey | call_session_id | CASCADE |
| public.call_summaries | call_summaries_call_session_id_fkey | call_session_id | CASCADE |
| public.call_transcriptions | call_transcriptions_call_session_id_fkey | call_session_id | CASCADE |
| public.call_transcripts_searchable | call_transcripts_searchable_call_session_id_fkey | call_session_id | CASCADE |
| public.call_translations | call_translations_call_session_id_fkey | call_session_id | CASCADE |
| public.coaching_assignments | coaching_assignments_call_session_id_fkey | call_session_id | SET NULL |
| public.coaching_timestamps | coaching_timestamps_call_session_id_fkey | call_session_id | CASCADE |
| public.contact_interactions | contact_interactions_call_session_id_fkey | call_session_id | SET NULL |
| public.crm_field_suggestions | crm_field_suggestions_call_session_id_fkey | call_session_id | CASCADE |
| public.fraud_signals | fraud_signals_call_session_id_fkey | call_session_id | CASCADE |
| public.hold_events | hold_events_call_session_id_fkey | call_session_id | CASCADE |
| public.live_assist_signals | live_assist_signals_call_session_id_fkey | call_session_id | CASCADE |
| public.live_sentiment_snapshots | live_sentiment_snapshots_call_session_id_fkey | call_session_id | CASCADE |
| public.manager_alerts | manager_alerts_call_session_id_fkey | call_session_id | CASCADE |
| public.meeting_summaries | meeting_summaries_call_session_id_fkey | call_session_id | CASCADE |
| public.parked_calls | parked_calls_call_session_id_fkey | call_session_id | SET NULL |
| public.playlist_items | playlist_items_call_session_id_fkey | call_session_id | CASCADE |
| public.redaction_log | redaction_log_call_session_id_fkey | call_session_id | SET NULL |
| public.survey_responses | survey_responses_call_session_id_fkey | call_session_id | SET NULL |
| public.topic_detections | topic_detections_call_session_id_fkey | call_session_id | CASCADE |
| public.tracker_matches | tracker_matches_call_session_id_fkey | call_session_id | CASCADE |
| public.transcricoes_antigas | transcricoes_antigas_ligacao_id_fkey | ligacao_id | RESTRICT |
| public.voip_quality_alerts | voip_quality_alerts_call_session_id_fkey | call_session_id | SET NULL |
| public.voip_trunk_usage_metrics | voip_trunk_usage_metrics_call_session_id_fkey | call_session_id | SET NULL |
| public.whisper_messages | whisper_messages_call_session_id_fkey | call_session_id | CASCADE |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| call_sessions_bitrix_ref_uk | btree | origem_ref | sim | sim | `(origem_sistema = 'bitrix'::text)` | `CREATE UNIQUE INDEX call_sessions_bitrix_ref_uk ON public.call_sessions USING btree (origem_ref) WHERE (origem_sistema = 'bitrix'::text)` |
| call_sessions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX call_sessions_pkey ON public.call_sessions USING btree (id)` |
| idx_call_sessions_active_partial | btree | started_at | não | sim | `(status = 'active'::text)` | `CREATE INDEX idx_call_sessions_active_partial ON public.call_sessions USING btree (started_at DESC) WHERE (status = 'active'::text)` |
| idx_call_sessions_agent_date | btree | agent_name, started_at | não | sim |  | `CREATE INDEX idx_call_sessions_agent_date ON public.call_sessions USING btree (agent_name, started_at DESC)` |
| idx_call_sessions_agent_name_trgm | gin | agent_name | não | sim |  | `CREATE INDEX idx_call_sessions_agent_name_trgm ON public.call_sessions USING gin (agent_name gin_trgm_ops)` |
| idx_call_sessions_atendente | btree | atendente_ref, started_at | não | sim | `(atendente_ref IS NOT NULL)` | `CREATE INDEX idx_call_sessions_atendente ON public.call_sessions USING btree (atendente_ref, started_at DESC) WHERE (atendente_ref IS NOT NULL)` |
| idx_call_sessions_caller_name_trgm | gin | caller_name | não | sim |  | `CREATE INDEX idx_call_sessions_caller_name_trgm ON public.call_sessions USING gin (caller_name gin_trgm_ops)` |
| idx_call_sessions_caller_phone_trgm | gin | caller_phone | não | sim |  | `CREATE INDEX idx_call_sessions_caller_phone_trgm ON public.call_sessions USING gin (caller_phone gin_trgm_ops)` |
| idx_call_sessions_contact_id | btree | contact_id | não | sim |  | `CREATE INDEX idx_call_sessions_contact_id ON public.call_sessions USING btree (contact_id)` |
| idx_call_sessions_deal_id | btree | deal_id | não | sim |  | `CREATE INDEX idx_call_sessions_deal_id ON public.call_sessions USING btree (deal_id)` |
| idx_call_sessions_origem | btree | origem_sistema, origem_ref | não | sim | `(origem_sistema IS NOT NULL)` | `CREATE INDEX idx_call_sessions_origem ON public.call_sessions USING btree (origem_sistema, origem_ref) WHERE (origem_sistema IS NOT NULL)` |
| idx_call_sessions_status | btree | status | não | sim | `(status = ANY (ARRAY['active'::text, 'ringing'::text, 'on_hold'::text]))` | `CREATE INDEX idx_call_sessions_status ON public.call_sessions USING btree (status) WHERE (status = ANY (ARRAY['active'::text, 'ringing'::text, 'on_hold'::text]))` |
| idx_call_sessions_status_created | btree | status, created_at | não | sim |  | `CREATE INDEX idx_call_sessions_status_created ON public.call_sessions USING btree (status, created_at DESC)` |
| idx_sessions_started_at | btree | started_at | não | sim |  | `CREATE INDEX idx_sessions_started_at ON public.call_sessions USING btree (started_at DESC)` |


## Policies (RLS)

### `Admins have full access to call_sessions`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin()` |
| WITH CHECK |  |

### `Agents can insert own call sessions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(is_admin_or_supervisor() OR is_active_agent(agent_name))` |

### `Role-based update call_sessions`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (agent_name = get_user_agent_name()))` |
| WITH CHECK |  |

### `Strict isolation: Agents view own sessions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (agent_name = get_user_agent_name()))` |
| WITH CHECK |  |

### `historico_por_equipe`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(( SELECT ligacao_ve_tudo() AS ligacao_ve_tudo) OR ((( SELECT gravacao_papel() AS gravacao_papel) IS NOT NULL) AND ((atendente_ref = ( SELECT ligacao_minha_ref() AS ligacao_minha_ref)) OR (atendente_ref IN ( SELECT ligacao_meus_vinculos() AS ligacao_meus_vinculos)) OR ((atendente_ref IS NULL) AND (agent_name IN ( SELECT ligacao_nomes_visiveis() AS ligacao_nomes_visiveis))) OR (criada_por = auth.uid()))))` |
| WITH CHECK | `true` |

### `ligacoes_antigas_sem_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(origem_sistema IS DISTINCT FROM 'bitrix'::text)` |

### `ligacoes_antigas_sem_update`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(origem_sistema IS DISTINCT FROM 'bitrix'::text)` |
| WITH CHECK | `(origem_sistema IS DISTINCT FROM 'bitrix'::text)` |

### `ligacoes_antigas_so_na_lista`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(origem_sistema IS DISTINCT FROM 'bitrix'::text)` |
| WITH CHECK |  |

### `ligacoes_arquivadas_fora_das_telas`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(arquivada_em IS NULL)` |
| WITH CHECK |  |

### `ligacoes_leitura_por_papel`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `true` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| ligacao_arquivo_auditado | AFTER | UPDATE | ROW | enabled | public.ligacao_arquivo_auditado |
| ligacao_arquivo_fixo | BEFORE | INSERT OR UPDATE | ROW | enabled | public.ligacao_arquivo_fixo |
| ligacao_atendente_entrada | BEFORE | INSERT | ROW | enabled | public.ligacao_define_atendente |
| ligacao_atendente_fixo | BEFORE | UPDATE | ROW | enabled | public.ligacao_define_atendente |
| ligacao_nao_apaga | BEFORE | DELETE | ROW | enabled | public.gravacao_recusa_apagar |
| ligacao_nao_trunca | BEFORE | TRUNCATE | STATEMENT | enabled | public.gravacao_recusa_apagar |
| preenche_criada_por | BEFORE | INSERT OR UPDATE | ROW | enabled | public.preenche_criada_por |
| z_lead_captado_publica | AFTER | INSERT OR UPDATE | ROW | enabled | public.publica_lead_captado |
| z_ligacao_registrada_publica | AFTER | INSERT OR UPDATE | ROW | enabled | public.publica_ligacao_registrada |


## Grants

| role | privilégios |
|---|---|
| anon | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
