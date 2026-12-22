# public.optimistic_lock_conflicts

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
| 2 | `table_name` | `text` | não |  |  | Tabela em que o conflito de versao aconteceu. Valores medidos em producao em 2026-11-27: deals, contacts. |
| 3 | `record_id` | `text` | não |  |  | PK, em texto, da linha de optimistic_lock_conflicts.table_name que sofreu o conflito. Sem FK: a tabela e escolhida por table_name. |
| 4 | `user_id` | `uuid` | sim |  |  |  |
| 5 | `client_version` | `integer` | sim |  |  |  |
| 6 | `current_version` | `integer` | sim |  |  |  |
| 7 | `attempted_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| optimistic_lock_conflicts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_olc_table_time | btree | table_name, attempted_at | não | sim |  | `CREATE INDEX idx_olc_table_time ON public.optimistic_lock_conflicts USING btree (table_name, attempted_at DESC)` |
| idx_olc_user_time | btree | user_id, attempted_at | não | sim |  | `CREATE INDEX idx_olc_user_time ON public.optimistic_lock_conflicts USING btree (user_id, attempted_at DESC)` |
| optimistic_lock_conflicts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX optimistic_lock_conflicts_pkey ON public.optimistic_lock_conflicts USING btree (id)` |


## Policies (RLS)

### `olc_admin_supervisor_select`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_supervisor()` |
| WITH CHECK |  |

### `olc_writer_insert`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | optimistic_lock_writer, postgres |
| USING |  |
| WITH CHECK | `((table_name IS NOT NULL) AND (record_id IS NOT NULL) AND (attempted_at IS NOT NULL))` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| trg_notify_lock_conflict_hotspot | AFTER | INSERT | ROW | enabled | public.notify_lock_conflict_hotspot |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| optimistic_lock_writer | INSERT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
