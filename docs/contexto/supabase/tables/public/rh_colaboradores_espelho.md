# public.rh_colaboradores_espelho

> Espelho somente-leitura de public.colaboradores (Departamento Pessoal V3). Dono do dado: DP V3.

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
| 1 | `origem_id` | `uuid` | não |  |  | public.colaboradores.id no DP V3 (frjbfeamybqsejlvmqbl). Chave de referencia para qualquer vinculo no Hello. |
| 2 | `nome` | `text` | não |  |  |  |
| 3 | `nome_social` | `text` | sim |  |  |  |
| 4 | `cargo` | `text` | não |  |  |  |
| 5 | `departamento` | `text` | sim |  |  |  |
| 6 | `matricula` | `text` | sim |  |  |  |
| 7 | `email` | `text` | sim |  |  |  |
| 8 | `status` | `text` | não |  |  |  |
| 9 | `data_admissao` | `date` | sim |  |  |  |
| 10 | `data_desligamento` | `date` | sim |  |  |  |
| 11 | `cargo_nivel` | `text` | sim |  |  |  |
| 12 | `cargo_cbo` | `text` | sim |  |  |  |
| 13 | `origem_atualizado_em` | `timestamp with time zone` | sim |  |  |  |
| 14 | `sincronizado_em` | `timestamp with time zone` | não | `now()` |  |  |
| 15 | `sincronizacao_erro` | `text` | sim |  |  |  |
| 16 | `supervisor_origem_id` | `uuid` | sim |  |  | colaboradores.supervisor_id no DP V3 (dono do dado). Define a equipe do gestor. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| rh_colaboradores_espelho_pkey | PRIMARY KEY | `PRIMARY KEY (origem_id)` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_rh_colaboradores_espelho_email | btree |  | não | sim | `(email IS NOT NULL)` | `CREATE INDEX idx_rh_colaboradores_espelho_email ON public.rh_colaboradores_espelho USING btree (lower(email)) WHERE (email IS NOT NULL)` |
| idx_rh_colaboradores_espelho_status | btree | status | não | sim |  | `CREATE INDEX idx_rh_colaboradores_espelho_status ON public.rh_colaboradores_espelho USING btree (status)` |
| idx_rh_colaboradores_espelho_supervisor | btree | supervisor_origem_id | não | sim | `(supervisor_origem_id IS NOT NULL)` | `CREATE INDEX idx_rh_colaboradores_espelho_supervisor ON public.rh_colaboradores_espelho USING btree (supervisor_origem_id) WHERE (supervisor_origem_id IS NOT NULL)` |
| rh_colaboradores_espelho_pkey | btree | origem_id | sim | sim |  | `CREATE UNIQUE INDEX rh_colaboradores_espelho_pkey ON public.rh_colaboradores_espelho USING btree (origem_id)` |


## Policies (RLS)

### `Gestao ve o espelho de colaboradores`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `(get_user_role() = ANY (ARRAY['supervisor'::text, 'admin'::text]))` |
| WITH CHECK |  |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| bitrix_usuarios_vincular | AFTER | INSERT OR UPDATE | STATEMENT | enabled | public.bitrix_usuarios_vincular |
| gestor_desligado_perde_papel | AFTER | INSERT OR UPDATE | STATEMENT | enabled | public.gestor_desligado_perde_papel |


## Grants

| role | privilégios |
|---|---|
| authenticated | SELECT |
| service_role | DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE |
