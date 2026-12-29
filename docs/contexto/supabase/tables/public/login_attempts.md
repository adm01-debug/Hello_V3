# public.login_attempts

| propriedade | valor |
|---|---|
| tipo | table |
| owner | postgres |
| RLS habilitado | sim |
| RLS forçado (owner) | não |
| policies | 4 |
| realtime (publication) | não |
| replica identity | default |
| vem de extensão | não |


## Colunas

| # | coluna | tipo | nullable | default | identity/generated | comentário |
|---|---|---|---|---|---|---|
| 1 | `id` | `uuid` | não | `gen_random_uuid()` |  |  |
| 2 | `email` | `text` | não |  |  |  |
| 3 | `ip_address` | `text` | sim |  |  |  |
| 4 | `user_agent` | `text` | sim |  |  |  |
| 5 | `success` | `boolean` | não | `false` |  |  |
| 6 | `created_at` | `timestamp with time zone` | não | `now()` |  |  |
| 7 | `situacao` | `text` | sim |  |  | Nulo nas tentativas anteriores a 27/12/2026. indisponivel = o Auth nao respondeu, e nao conta como senha errada. |
| 8 | `rede` | `text` | sim |  |  | De onde veio, para contar erros: o proprio IPv4, ou a rede /64 do IPv6. Nula nas tentativas anteriores a 27/12/2026. |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| login_attempts_pkey | PRIMARY KEY | `PRIMARY KEY (id)` |  |  | sim |
| login_attempts_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['conferindo'::text, 'certa'::text, 'errada'::text, 'indisponivel'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_login_attempts_created_brin | brin | created_at | não | sim |  | `CREATE INDEX idx_login_attempts_created_brin ON public.login_attempts USING brin (created_at) WITH (pages_per_range='32')` |
| idx_login_attempts_email_created | btree | email, created_at | não | sim |  | `CREATE INDEX idx_login_attempts_email_created ON public.login_attempts USING btree (email, created_at DESC)` |
| idx_login_attempts_ip_created | btree | ip_address, created_at | não | sim |  | `CREATE INDEX idx_login_attempts_ip_created ON public.login_attempts USING btree (ip_address, created_at DESC)` |
| idx_login_attempts_rede_created | btree | rede, created_at | não | sim |  | `CREATE INDEX idx_login_attempts_rede_created ON public.login_attempts USING btree (rede, created_at DESC)` |
| login_attempts_pkey | btree | id | sim | sim |  | `CREATE UNIQUE INDEX login_attempts_pkey ON public.login_attempts USING btree (id)` |


## Policies (RLS)

### `Admins can view login_attempts`

| campo | valor |
|---|---|
| comando | SELECT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `is_admin_or_supervisor()` |
| WITH CHECK |  |

### `Block direct delete login_attempts`

| campo | valor |
|---|---|
| comando | DELETE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `false` |
| WITH CHECK |  |

### `Block direct update login_attempts`

| campo | valor |
|---|---|
| comando | UPDATE |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING | `false` |
| WITH CHECK |  |

### `Deny direct insert login_attempts public`

| campo | valor |
|---|---|
| comando | INSERT |
| tipo | PERMISSIVE |
| roles | authenticated |
| USING |  |
| WITH CHECK | `false` |


## Triggers

| nome | timing | eventos | nível | status | função |
|---|---|---|---|---|---|
| registro_guarda_anterior | AFTER | UPDATE | ROW | always | public.audit_table_change |
| registro_nao_apaga | BEFORE | DELETE | ROW | always | public.registro_recusa_apagar |
| registro_nao_trunca | BEFORE | TRUNCATE | STATEMENT | always | public.registro_recusa_apagar |


## Grants

| role | privilégios |
|---|---|
| anon | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| authenticated | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
| service_role | INSERT, REFERENCES, SELECT, TRIGGER, UPDATE |
