# public.gravacao_escutas

> Quem ouviu (ou tentou ouvir) qual gravacao e quando. So recebe linha nova; nada e alterado nem apagado.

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
| 2 | `gravacao_id` | `uuid` | não |  |  |  |
| 3 | `ligacao_id` | `uuid` | sim |  |  |  |
| 4 | `usuario_id` | `uuid` | não |  |  |  |
| 5 | `usuario_nome` | `text` | sim |  |  |  |
| 6 | `usuario_email` | `text` | sim |  |  |  |
| 7 | `papel` | `text` | sim |  |  |  |
| 8 | `acesso` | `text` | sim |  |  |  |
| 9 | `finalidade` | `text` | não | `'ouvir'::text` |  |  |
| 10 | `resultado` | `text` | não |  |  |  |
| 11 | `ouvida_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| gravacao_escutas_acesso_check | CHECK | `CHECK (acesso = ANY (ARRAY['propria'::text, 'equipe'::text, 'todas'::text]))` |  |  | sim |
| gravacao_escutas_finalidade_check | CHECK | `CHECK (finalidade = ANY (ARRAY['ouvir'::text, 'transcrever'::text]))` |  |  | sim |
| gravacao_escutas_gravacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (gravacao_id) REFERENCES call_recordings(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| gravacao_escutas_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| gravacao_escutas_resultado_check | CHECK | `CHECK (resultado = ANY (ARRAY['liberada'::text, 'negada'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| gravacao_escutas_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX gravacao_escutas_pkey ON public.gravacao_escutas USING btree (id)` |
| idx_gravacao_escutas_gravacao | btree | gravacao_id, ouvida_em | não | sim |  | `CREATE INDEX idx_gravacao_escutas_gravacao ON public.gravacao_escutas USING btree (gravacao_id, ouvida_em DESC)` |
| idx_gravacao_escutas_usuario | btree | usuario_id, ouvida_em | não | sim |  | `CREATE INDEX idx_gravacao_escutas_usuario ON public.gravacao_escutas USING btree (usuario_id, ouvida_em DESC)` |


## Policies (RLS)

### `escutas_leitura`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(( SELECT gravacao_ve_todas() AS gravacao_ve_todas) OR (usuario_id = ( SELECT auth.uid() AS uid)))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| escuta_nao_muda | BEFORE | DELETE OR UPDATE | ROW | enabled | public.gravacao_recusa_apagar |
| escuta_nao_trunca | BEFORE | TRUNCATE | STATEMENT | enabled | public.gravacao_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | SELECT |
