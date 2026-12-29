# public.transcricao_gastos

> Um registro por envio ao servico de transcricao. Reservado e incerto contam no teto do mes: na duvida, foi cobrado.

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
| 1 | `reserva` | `uuid` | não |  |  |  |
| 2 | `gravacao_id` | `uuid` | não |  |  |  |
| 3 | `mes` | `date` | não |  |  |  |
| 4 | `segundos` | `numeric` | não |  |  |  |
| 5 | `custo_usd` | `numeric(12,6)` | não |  |  |  |
| 6 | `situacao` | `text` | não | `'reservado'::text` |  |  |
| 7 | `criado_em` | `timestamp with time zone` | não | `now()` |  |  |


## Constraints

| nome | tipo | definição | on delete | on update | validada |
|---|---|---|---|---|---|
| transcricao_gastos_custo_usd_check | CHECK | `CHECK (custo_usd >= 0::numeric)` |  |  | sim |
| transcricao_gastos_gravacao_id_fkey | FOREIGN KEY | `FOREIGN KEY (gravacao_id) REFERENCES call_recordings(id) ON DELETE RESTRICT` | RESTRICT | NO ACTION | sim |
| transcricao_gastos_mes_check | CHECK | `CHECK (mes = date_trunc('month'::text, mes::timestamp with time zone)::date)` |  |  | sim |
| transcricao_gastos_pkey | PRIMARY KEY | `PRIMARY KEY (reserva)` |  |  | sim |
| transcricao_gastos_segundos_check | CHECK | `CHECK (segundos >= 0::numeric)` |  |  | sim |
| transcricao_gastos_situacao_check | CHECK | `CHECK (situacao = ANY (ARRAY['reservado'::text, 'cobrado'::text, 'incerto'::text, 'nao_cobrado'::text, 'servico_recusou'::text]))` |  |  | sim |


## Índices

| nome | método | colunas | único | válido | predicado | definição |
|---|---|---|---|---|---|---|
| idx_transcricao_gastos_gravacao | btree | gravacao_id | não | sim |  | `CREATE INDEX idx_transcricao_gastos_gravacao ON public.transcricao_gastos USING btree (gravacao_id)` |
| idx_transcricao_gastos_mes | btree | mes | não | sim |  | `CREATE INDEX idx_transcricao_gastos_mes ON public.transcricao_gastos USING btree (mes)` |
| transcricao_gastos_pkey | btree | reserva | sim | sim |  | `CREATE UNIQUE INDEX transcricao_gastos_pkey ON public.transcricao_gastos USING btree (reserva)` |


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
