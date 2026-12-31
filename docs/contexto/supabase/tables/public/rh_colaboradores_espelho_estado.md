# public.rh_colaboradores_espelho_estado

> Marca d'agua do espelho de colaboradores (uma linha). Dono: edge sync-colaboradores-dp.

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
| 1 | `id` | `boolean` | não | `true` |  |  |
| 2 | `origem_max_atualizado_em` | `timestamp with time zone` | sim |  |  |  |
| 3 | `origem_total` | `integer` | sim |  |  |  |
| 4 | `sincronizado_em` | `timestamp with time zone` | sim |  |  |  |
| 5 | `verificado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `ultimo_erro` | `text` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| rh_colaboradores_espelho_estado_id_check | CHECK | `CHECK (id)` |  |  | sim |
| rh_colaboradores_espelho_estado_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| rh_colaboradores_espelho_estado_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX rh_colaboradores_espelho_estado_pkey ON public.rh_colaboradores_espelho_estado USING btree (id)` |


## Policies (RLS)

### `Gestao ve o estado do espelho de colaboradores`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(get_user_role() = ANY (ARRAY['supervisor'::text, 'admin'::text]))` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
