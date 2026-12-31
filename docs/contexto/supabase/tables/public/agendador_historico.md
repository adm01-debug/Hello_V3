# public.agendador_historico

> Execucoes antigas do pg_cron. Uma linha por dia, rotina e resultado; as listas guardam cada execucao, na mesma ordem.

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 0 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |
| usada por views | public.agendador_historico_linhas |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `bigint` | não |  | a |  |
| 2 | `dia` | `date` | não |  |  |  |
| 3 | `jobid` | `bigint` | sim |  |  |  |
| 4 | `database` | `text` | sim |  |  |  |
| 5 | `username` | `text` | sim |  |  |  |
| 6 | `command` | `text` | sim |  |  |  |
| 7 | `status` | `text` | sim |  |  |  |
| 8 | `return_message` | `text` | sim |  |  |  |
| 9 | `quantidade` | `integer` | não |  |  |  |
| 10 | `runids` | `bigint[]` | não |  |  |  |
| 11 | `pids` | `integer[]` | não |  |  |  |
| 12 | `inicios` | `timestamp with time zone[]` | não |  |  |  |
| 13 | `fins` | `timestamp with time zone[]` | não |  |  |  |
| 14 | `arquivado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| agendador_historico_listas_iguais | CHECK | `CHECK (quantidade > 0 AND cardinality(runids) = quantidade AND cardinality(pids) = quantidade AND cardinality(inicios) = quantidade AND cardinality(fins) = quantidade)` |  |  | sim |
| agendador_historico_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| agendador_historico_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX agendador_historico_pkey ON public.agendador_historico USING btree (id)` |
| idx_agendador_historico_dia | btree | dia, jobid | não | sim |  | `CREATE INDEX idx_agendador_historico_dia ON public.agendador_historico USING btree (dia, jobid)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| registro_nao_apaga | BEFORE | DELETE OR UPDATE | ROW | always | public.registro_recusa_apagar |
| registro_nao_trunca | BEFORE | TRUNCATE | STATEMENT | always | public.registro_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| service_role | SELECT |
