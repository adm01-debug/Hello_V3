# public.bitrix_users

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
| 1 | `id` | `text` | não |  |  |  |
| 2 | `name` | `text` | não |  |  |  |
| 3 | `last_name` | `text` | sim |  |  |  |
| 4 | `email` | `text` | sim |  |  |  |
| 5 | `work_phone` | `text` | sim |  |  |  |
| 6 | `personal_phone` | `text` | sim |  |  |  |
| 7 | `active` | `boolean` | sim | `true` |  |  |
| 8 | `last_sync_at` | `timestamp with time zone` | sim | `now()` |  |  |
| 9 | `colaborador_origem_id` | `uuid` | sim |  |  | public.colaboradores.id no DP V3. Liga o usuario do sistema antigo a pessoa de hoje. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| bitrix_users_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| bitrix_users_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX bitrix_users_pkey ON public.bitrix_users USING btree (id)` |


## Policies (RLS)

### `Admins can manage bitrix users`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `( SELECT is_admin() AS is_admin)` |
| WITH CHECK | `( SELECT is_admin() AS is_admin)` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| bitrix_usuarios_vincular | AFTER | INSERT OR UPDATE | STATEMENT | enabled | public.bitrix_usuarios_vincular |


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
