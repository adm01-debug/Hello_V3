# public.transcricoes_antigas

> Texto das ligacoes do sistema anterior. Leitura so por transcricao_antiga(); escrita so pela carga.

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
| 1 | `ligacao_id` | `uuid` | não |  |  |  |
| 2 | `trechos` | `jsonb` | não |  |  |  |
| 3 | `segundos` | `numeric` | não |  |  |  |
| 4 | `modelo` | `text` | não |  |  |  |
| 5 | `audio_sha256` | `text` | não |  |  |  |
| 6 | `transcrita_em` | `timestamp with time zone` | não |  |  |  |
| 7 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| transcricoes_antigas_audio_sha256_check | CHECK | `CHECK (audio_sha256 ~ '^[0-9a-f]{64}$'::text)` |  |  | sim |
| transcricoes_antigas_ligacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (ligacao_id) REFERENCES call_sessions(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| transcricoes_antigas_pkey | PRIMARY KEY | `PRIMARY KEY (ligacao_id)` |  |  | sim |
| transcricoes_antigas_segundos_check | CHECK | `CHECK (segundos > 0::numeric)` |  |  | sim |
| transcricoes_antigas_trechos_check | CHECK | `CHECK (transcricao_trechos_validos(trechos))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| transcricoes_antigas_pkey | btree | ligacao_id | sim | sim |  | `CREATE UNIQUE INDEX transcricoes_antigas_pkey ON public.transcricoes_antigas USING btree (ligacao_id)` |


## Policies (RLS)

> ⚠️ RLS habilitado **sem policies**: nenhum acesso via API (anon/authenticated).



## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| nao_apaga | BEFORE | DELETE | ROW | always | public.gravacao_recusa_apagar |
| nao_trunca | BEFORE | TRUNCATE | STATEMENT | always | public.gravacao_recusa_apagar |
| texto_fixo | BEFORE | UPDATE | ROW | always | public.gravacao_nao_muda |


## Grants

_nenhum_
