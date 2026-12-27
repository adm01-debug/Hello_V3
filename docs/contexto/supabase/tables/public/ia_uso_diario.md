# public.ia_uso_diario

> Chamadas de IA por funcao e dia (Sao Paulo). Quem escreve e so ia_reservar(). `teto` = o que valia na ultima chamada.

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
| 1 | `funcao` | `text` | não |  |  |  |
| 2 | `dia` | `date` | não |  |  |  |
| 3 | `chamadas` | `integer` | não | `0` |  |  |
| 4 | `recusadas` | `integer` | não | `0` |  |  |
| 5 | `teto` | `integer` | não |  |  |  |
| 6 | `avisado_em` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| ia_uso_diario_chamadas_check | CHECK | `CHECK (chamadas >= 0)` |  |  | sim |
| ia_uso_diario_funcao_check | CHECK | `CHECK (funcao ~ '^[a-z0-9-]{3,60}$'::text)` |  |  | sim |
| ia_uso_diario_pkey | PRIMARY KEY | `PRIMARY KEY (funcao, dia)` |  |  | sim |
| ia_uso_diario_recusadas_check | CHECK | `CHECK (recusadas >= 0)` |  |  | sim |
| ia_uso_diario_teto_check | CHECK | `CHECK (teto >= 0)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| ia_uso_diario_pkey | btree | funcao, dia | sim | sim |  | `CREATE UNIQUE INDEX ia_uso_diario_pkey ON public.ia_uso_diario USING btree (funcao, dia)` |


## Policies (RLS)

### `ia_uso_so_admin_le`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `( SELECT is_admin() AS is_admin)` |
| WITH CHECK |  |


## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | SELECT |
