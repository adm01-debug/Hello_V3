# Gates SQL de banco

O workflow `migrations.yml` (job `Banco descartável — apply + RLS`) executa
**todos** os arquivos `supabase/tests/*_rls_test.sql` contra um banco criado do
zero a partir de `supabase/migrations/`. Qualquer outro sufixo **não roda em CI
nenhum** — o teste existe no repositório, passa no `git status`, e não protege
nada.

## Convenção

- Nome: `<assunto>_rls_test.sql`.
- Abrir com `begin;` e fechar com `rollback;` quando o teste escrever qualquer
  coisa; só leitura pode dispensar a transação.
- Falhar com `raise exception 'FALHA n: ...'` (o runner usa `ON_ERROR_STOP=1`).
- Testes que dependem de uma migration devem se auto-pular por
  `supabase_migrations.schema_migrations` (ver
  `sync_colaboradores_dp_rls_test.sql`), para o `apply` e o `verificar` rodarem
  antes de a migration estar registrada.

## Exceção conhecida

- `etapa_248_padroes_melhor_horario_test.sql` **não** é gate: é um harness que
  faz `create table`/`create function` para exercitar uma consulta de padrões de
  horário em isolamento. Não pode rodar contra o banco real porque colidiria com
  o schema versionado. Rodar à mão num banco descartável.
