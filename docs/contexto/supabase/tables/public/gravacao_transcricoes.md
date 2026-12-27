# public.gravacao_transcricoes

> Situacao da transcricao de cada gravacao. Garante um envio so ao servico externo por vez.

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


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `gravacao_id` | `uuid` | não |  |  |  |
| 2 | `situacao` | `text` | não |  |  |  |
| 3 | `reserva` | `uuid` | não | `gen_random_uuid()` |  |  |
| 4 | `pedida_por` | `uuid` | sim |  |  |  |
| 5 | `pedida_em` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `concluida_em` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| gravacao_transcricoes_gravacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (gravacao_id) REFERENCES call_recordings(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| gravacao_transcricoes_pkey | PRIMARY KEY | `PRIMARY KEY (gravacao_id)` |  |  | sim |
| gravacao_transcricoes_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['enviando'::text, 'pronta'::text, 'falhou'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| gravacao_transcricoes_pkey | btree | gravacao_id | sim | sim |  | `CREATE UNIQUE INDEX gravacao_transcricoes_pkey ON public.gravacao_transcricoes USING btree (gravacao_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

_nenhum_


## Grants

| role | privilégios |
|---|---|
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
