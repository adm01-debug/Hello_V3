# public.ai_call_triage

> Etapa 164: triagem feita pelo analista sobre a analise de IA de uma transcricao (resolvida ou com retorno agendado). Uma linha por transcricao e analista.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `transcript_hash` | `text` | não |  |  | SHA-256 (hex) da transcricao analisada. Ancora da triagem: AICallAnalysis nao tem call_session_id. |
| 3 | `triage` | `text` | não |  |  |  |
| 4 | `sentiment` | `text` | sim |  |  |  |
| 5 | `key_topics` | `text[]` | não | `'{}'::text[]` |  |  |
| 6 | `transcript_excerpt` | `text` | sim |  |  |  |
| 7 | `follow_up_callback_id` | `uuid` | sim |  |  | Retorno criado em scheduled_callbacks quando a triagem foi follow_up. |
| 8 | `created_by` | `uuid` | não | `auth.uid()` |  |  |
| 9 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 10 | `updated_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| ai_call_triage_created_by_fkey | FOREIGN KEY | `FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE CASCADE` | CASCADE | NO ACTION | sim |
| ai_call_triage_follow_up_callback_id_fkey | FOREIGN KEY | `FOREIGN KEY (follow_up_callback_id) REFERENCES scheduled_callbacks(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| ai_call_triage_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| ai_call_triage_transcript_hash_check | CHECK | `CHECK (transcript_hash ~ '^[0-9a-f]{64}$'::text)` |  |  | sim |
| ai_call_triage_triage_check | CHECK | `CHECK (triage = ANY (ARRAY['resolved'::text, 'follow_up'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| ai_call_triage_hash_analista_uidx | btree | transcript_hash, created_by | sim | sim |  | `CREATE UNIQUE INDEX ai_call_triage_hash_analista_uidx ON public.ai_call_triage USING btree (transcript_hash, created_by)` |
| ai_call_triage_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX ai_call_triage_pkey ON public.ai_call_triage USING btree (id)` |
| idx_ai_call_triage_created_by | btree | created_by | não | sim |  | `CREATE INDEX idx_ai_call_triage_created_by ON public.ai_call_triage USING btree (created_by)` |
| idx_ai_call_triage_follow_up_callback_id | btree | follow_up_callback_id | não | sim |  | `CREATE INDEX idx_ai_call_triage_follow_up_callback_id ON public.ai_call_triage USING btree (follow_up_callback_id)` |


## Policies (RLS)

### `Analista atualiza a propria triagem`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(created_by = ( SELECT auth.uid() AS uid))` |
| WITH CHECK | `(created_by = ( SELECT auth.uid() AS uid))` |

### `Analista grava a propria triagem`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `(created_by = ( SELECT auth.uid() AS uid))` |

### `Analista le a propria triagem e gestao le todas`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `((created_by = ( SELECT auth.uid() AS uid)) OR is_admin_or_supervisor())` |
| WITH CHECK |  |

### `historico_por_equipe`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | RESTRICTIVE |
| roles | authenticated |
| USING | `(( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (created_by IN ( SELECT logins_visiveis() AS logins_visiveis)))` |
| WITH CHECK | `true` |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
