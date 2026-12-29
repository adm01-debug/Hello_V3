# public.call_recordings

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 2 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `call_session_id` | `uuid` | sim |  |  |  |
| 3 | `conference_id` | `text` | sim |  |  |  |
| 4 | `file_path` | `text` | não |  |  |  |
| 5 | `file_size_bytes` | `bigint` | sim |  |  |  |
| 6 | `duration_seconds` | `integer` | sim |  |  |  |
| 7 | `recorded_at` | `timestamp with time zone` | não | `now()` |  |  |
| 8 | `participant_count` | `integer` | sim | `1` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `source` | `text` | não | `'internal'::text` |  |  |
| 11 | `atendente_ref` | `text` | sim |  |  | Quem atendeu a ligacao gravada, congelado na entrada. Decide quem pode ouvir. Nulo = so admin. |
| 12 | `sha256` | `text` | sim |  |  | Impressao digital do arquivo na origem, para conferir a carga. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| call_recordings_call_session_id_fkey | FOREIGN KEY | `FOREIGN KEY (call_session_id) REFERENCES call_sessions(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| call_recordings_caminho_valido | CHECK | `CHECK (gravacao_caminho_valido(file_path))` |  |  | sim |
| call_recordings_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.call_transcriptions | call_transcriptions_gravacao_id_fkey | gravacao_id | RESTRICT |
| public.gravacao_escutas | gravacao_escutas_gravacao_id_fkey | gravacao_id | RESTRICT |
| public.gravacao_transcricoes | gravacao_transcricoes_gravacao_id_fkey | gravacao_id | RESTRICT |
| public.transcricao_gastos | transcricao_gastos_gravacao_id_fkey | gravacao_id | RESTRICT |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| call_recordings_file_path_uk | btree | file_path | sim | sim |  | `CREATE UNIQUE INDEX call_recordings_file_path_uk ON public.call_recordings USING btree (file_path)` |
| call_recordings_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX call_recordings_pkey ON public.call_recordings USING btree (id)` |
| idx_call_recordings_atendente | btree | atendente_ref, recorded_at | não | sim |  | `CREATE INDEX idx_call_recordings_atendente ON public.call_recordings USING btree (atendente_ref, recorded_at DESC)` |
| idx_call_recordings_call_session_id | btree | call_session_id | não | sim |  | `CREATE INDEX idx_call_recordings_call_session_id ON public.call_recordings USING btree (call_session_id)` |
| idx_call_recordings_source | btree | source | não | sim |  | `CREATE INDEX idx_call_recordings_source ON public.call_recordings USING btree (source)` |


## Policies (RLS)

### `gravacoes_entrada`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `( CASE     WHEN (call_session_id IS NULL) THEN (file_path ~ '^recordings/[^/]+$'::text)     ELSE (file_path ~ (('^recordings/'::text \|\| (call_session_id)::text) \|\| '/[^/]+$'::text)) END AND (( SELECT is_admin_or_supervisor() AS is_admin_or_supervisor) OR (EXISTS ( SELECT 1    FROM call_sessions cs   WHERE ((cs.id = call_recordings.call_session_id) AND (cs.agent_name = get_user_agent_name()))))))` |

### `gravacoes_leitura_por_papel`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (atendente_ref = ANY (ARRAY( SELECT gravacao_atendentes_visiveis() AS gravacao_atendentes_visiveis))))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| audit_call_recordings_delete | BEFORE | DELETE | ROW | enabled | public.log_critical_rls_event |
| gravacao_atendente_entrada | BEFORE | INSERT | ROW | enabled | public.gravacao_define_atendente |
| gravacao_fixa | BEFORE | UPDATE | ROW | enabled | public.gravacao_nao_muda |
| gravacao_nao_apaga | BEFORE | DELETE | ROW | enabled | public.gravacao_recusa_apagar |
| gravacao_nao_trunca | BEFORE | TRUNCATE | STATEMENT | enabled | public.gravacao_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| authenticated | INSERT, SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
