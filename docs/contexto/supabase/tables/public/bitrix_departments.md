# public.bitrix_departments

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
| 3 | `parent_id` | `text` | sim |  |  |  |
| 4 | `last_sync_at` | `timestamp with time zone` | sim | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| bitrix_departments_parent_id_fkey | FOREIGN KEY | `FOREIGN KEY (parent_id) REFERENCES bitrix_departments(id) ON DELETE SET NULL` | SET NULL | NO ACTION | sim |
| bitrix_departments_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Referenciada por (FKs de outras tabelas)

| tabela | constraint | colunas | on delete |
|---|---|---|---|
| public.bitrix_departments | bitrix_departments_parent_id_fkey | parent_id | SET NULL |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| bitrix_departments_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX bitrix_departments_pkey ON public.bitrix_departments USING btree (id)` |
| idx_bitrix_departments_parent_id | btree | parent_id | não | sim |  | `CREATE INDEX idx_bitrix_departments_parent_id ON public.bitrix_departments USING btree (parent_id)` |


## Policies (RLS)

### `Admins can manage bitrix departments`

| campo | valor |
|---|---|
| comando | ALL |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM user_roles   WHERE ((user_roles.user_id = ( SELECT auth.uid() AS uid)) AND (user_roles.role = 'admin'::app_role))))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| anon | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| authenticated | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
