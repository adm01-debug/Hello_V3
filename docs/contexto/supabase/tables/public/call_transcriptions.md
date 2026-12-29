# public.call_transcriptions

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 8 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `call_session_id` | `uuid` | sim |  |  |  |
| 3 | `speaker` | `text` | não |  |  |  |
| 4 | `text` | `text` | não |  |  |  |
| 5 | `start_time` | `numeric` | sim |  |  |  |
| 6 | `end_time` | `numeric` | sim |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `gravacao_id` | `uuid` | sim |  |  | Gravacao que originou o texto (edge transcribe-recording). Nulo = transcricao feita ao vivo. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| call_transcriptions_call_session_id_fkey | FOREIGN KEY | `FOREIGN KEY (call_session_id) REFERENCES call_sessions(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| call_transcriptions_gravacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (gravacao_id) REFERENCES call_recordings(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| call_transcriptions_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| transcricao_tem_origem | CHECK | `CHECK (call_session_id IS NOT NULL OR gravacao_id IS NOT NULL)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| call_transcriptions_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX call_transcriptions_pkey ON public.call_transcriptions USING btree (id)` |
| idx_call_transcriptions_call_session_id | btree | call_session_id | não | sim |  | `CREATE INDEX idx_call_transcriptions_call_session_id ON public.call_transcriptions USING btree (call_session_id)` |
| idx_call_transcriptions_gravacao | btree | gravacao_id, start_time | não | sim | `(gravacao_id IS NOT NULL)` | `CREATE INDEX idx_call_transcriptions_gravacao ON public.call_transcriptions USING btree (gravacao_id, start_time) WHERE (gravacao_id IS NOT NULL)` |
| idx_call_transcriptions_text_trgm | gin | text | não | sim |  | `CREATE INDEX idx_call_transcriptions_text_trgm ON public.call_transcriptions USING gin (text gin_trgm_ops)` |


## Policies (RLS)

### `Admins can manage call_transcriptions`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_supervisor()` |
| WITH CHECK |  |

### `Role-based view call_transcriptions`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR ((EXISTS ( SELECT 1    FROM call_sessions cs   WHERE ((cs.id = call_transcriptions.call_session_id) AND (cs.agent_name = get_user_agent_name())))) AND is_active_agent(get_user_agent_name())))` |
| WITH CHECK |  |

### `Validated insert call_transcriptions`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(is_admin_or_supervisor() OR ((EXISTS ( SELECT 1    FROM call_sessions cs   WHERE ((cs.id = call_transcriptions.call_session_id) AND (cs.agent_name = get_user_agent_name())))) AND is_active_agent(get_user_agent_name())))` |

### `texto_segue_o_audio`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `((gravacao_id IS NOT NULL) OR ( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (EXISTS ( SELECT 1    FROM call_sessions cs   WHERE ((cs.id = call_transcriptions.call_session_id) AND (cs.atendente_ref IN ( SELECT gravacao_atendentes_visiveis() AS gravacao_atendentes_visiveis))))))` |
| WITH CHECK | `true` |

### `transcricao_de_gravacao_so_pela_edge`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(gravacao_id IS NULL)` |

### `transcricao_de_quem_ouve`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((gravacao_id IS NOT NULL) AND (EXISTS ( SELECT 1    FROM call_recordings r   WHERE (r.id = call_transcriptions.gravacao_id))))` |
| WITH CHECK |  |

### `transcricao_segue_a_ligacao`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | ` CASE     WHEN (gravacao_id IS NOT NULL) THEN (EXISTS ( SELECT 1        FROM call_recordings r       WHERE (r.id = call_transcriptions.gravacao_id)))     ELSE (EXISTS ( SELECT 1        FROM call_sessions cs       WHERE (cs.id = call_transcriptions.call_session_id))) END` |
| WITH CHECK |  |

### `transcricao_so_a_propria`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `((gravacao_id IS NULL) AND (EXISTS ( SELECT 1    FROM call_sessions cs   WHERE ((cs.id = call_transcriptions.call_session_id) AND (cs.agent_name = get_user_agent_name())))))` |
| WITH CHECK | `((gravacao_id IS NULL) AND (EXISTS ( SELECT 1    FROM call_sessions cs   WHERE ((cs.id = call_transcriptions.call_session_id) AND (cs.agent_name = get_user_agent_name())))))` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| transcricao_de_gravacao_fixa | BEFORE | UPDATE | ROW | enabled | public.gravacao_nao_muda |
| transcricao_nao_apaga | BEFORE | DELETE | ROW | enabled | public.gravacao_recusa_apagar |
| transcricao_nao_trunca | BEFORE | TRUNCATE | STATEMENT | enabled | public.gravacao_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
