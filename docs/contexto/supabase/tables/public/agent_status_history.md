# public.agent_status_history

> Transicoes de agents.status (etapa 296). Fonte de compute-adherence para minutos reais em atendimento; escrita exclusiva do gatilho trg_agents_status_history.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 1 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `agent_id` | `uuid` | sim |  |  |  |
| 3 | `agent_name` | `text` | não |  |  |  |
| 4 | `status` | `text` | não |  |  |  |
| 5 | `changed_at` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `source` | `text` | não | `'app'::text` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| agent_status_history_agent_id_fkey | FOREIGN KEY | `FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| agent_status_history_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| agent_status_history_status_check | CHECK | `CHECK (status = ANY (ARRAY['available'::text, 'busy'::text, 'away'::text, 'offline'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| agent_status_history_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX agent_status_history_pkey ON public.agent_status_history USING btree (id)` |
| idx_agent_status_history_agent_id | btree | agent_id | não | sim |  | `CREATE INDEX idx_agent_status_history_agent_id ON public.agent_status_history USING btree (agent_id)` |
| idx_agent_status_history_agent_time | btree | agent_name, changed_at | não | sim |  | `CREATE INDEX idx_agent_status_history_agent_time ON public.agent_status_history USING btree (agent_name, changed_at DESC)` |
| idx_agent_status_history_time | btree | changed_at | não | sim |  | `CREATE INDEX idx_agent_status_history_time ON public.agent_status_history USING btree (changed_at DESC)` |


## Policies (RLS)

### `Agentes veem o proprio historico, supervisores todos`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(is_admin_or_supervisor() OR (get_user_agent_name() = agent_name))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
