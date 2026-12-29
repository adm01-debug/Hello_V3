# public.transcricao_meses

> Avisos de transcricao ja enviados. Um por mes: perto do teto e no teto. Um por dia: servico recusando, teto mal configurado e ligacao que falhou tres vezes.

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
| 1 | `mes` | `date` | não |  |  |  |
| 2 | `avisado_perto_em` | `timestamp with time zone` | sim |  |  |  |
| 3 | `avisado_teto_em` | `timestamp with time zone` | sim |  |  |  |
| 4 | `avisado_servico_em` | `timestamp with time zone` | sim |  |  |  |
| 5 | `avisado_config_em` | `timestamp with time zone` | sim |  |  |  |
| 6 | `avisado_desistiu_em` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| transcricao_meses_mes_check | CHECK | `CHECK (mes = date_trunc('month'::text, mes::timestamp with time zone)::date)` |  |  | sim |
| transcricao_meses_pkey | PRIMARY KEY | `PRIMARY KEY (mes)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| transcricao_meses_pkey | btree | mes | sim | sim |  | `CREATE UNIQUE INDEX transcricao_meses_pkey ON public.transcricao_meses USING btree (mes)` |


## Policies (RLS)

### `so_admin_le`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `( SELECT is_admin() AS is_admin)` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| nao_apaga | BEFORE | DELETE | ROW | enabled | public.gravacao_recusa_apagar |
| nao_trunca | BEFORE | TRUNCATE | STATEMENT | enabled | public.gravacao_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | SELECT |
