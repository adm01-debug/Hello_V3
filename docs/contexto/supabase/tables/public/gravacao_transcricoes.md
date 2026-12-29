# public.gravacao_transcricoes

> Situacao da transcricao de cada gravacao. Garante um envio so ao servico externo por vez.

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
| 1 | `gravacao_id` | `uuid` | não |  |  |  |
| 2 | `situacao` | `text` | não |  |  | sem_texto = o teto do mes nao deixou; um clique no mes seguinte transcreve. sem_fala = o servico ouviu e nao achou fala. |
| 3 | `reserva` | `uuid` | não | `gen_random_uuid()` |  |  |
| 4 | `pedida_por` | `uuid` | sim |  |  |  |
| 5 | `pedida_em` | `timestamp with time zone` | não | `now()` |  |  |
| 6 | `concluida_em` | `timestamp with time zone` | sim |  |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| gravacao_transcricoes_gravacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (gravacao_id) REFERENCES call_recordings(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| gravacao_transcricoes_pkey | PRIMARY KEY | `PRIMARY KEY (gravacao_id)` |  |  | sim |
| gravacao_transcricoes_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['enviando'::text, 'pronta'::text, 'falhou'::text, 'sem_texto'::text, 'sem_fala'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| gravacao_transcricoes_pkey | btree | gravacao_id | sim | sim |  | `CREATE UNIQUE INDEX gravacao_transcricoes_pkey ON public.gravacao_transcricoes USING btree (gravacao_id)` |


## Policies (RLS)

### `transcricao_situacao_de_quem_ouve`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(EXISTS ( SELECT 1    FROM call_recordings r   WHERE (r.id = gravacao_transcricoes.gravacao_id)))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| gravacao_transcricao_nao_apaga | BEFORE | DELETE | ROW | enabled | public.gravacao_recusa_apagar |
| gravacao_transcricao_nao_trunca | BEFORE | TRUNCATE | STATEMENT | enabled | public.gravacao_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| service_role | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |


Grants por coluna:

| coluna | role | privilégios |
|---|---|---|
| gravacao_id | authenticated | SELECT |
| situacao | authenticated | SELECT |
