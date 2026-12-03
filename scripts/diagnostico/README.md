# Scripts de diagnóstico

Sondas pontuais para inspecionar um banco ou uma edge function real. **Nenhum deles roda no
CI** nem no fluxo normal do produto — foram separados aqui (etapa 293 do plano de QA) porque
estavam soltos em `scripts/`, indistinguíveis dos guards que o CI executa.

Todos exigem credencial. Nada aqui assume host de produção: sem `SUPABASE_DB_URL` (ou
`DB_*`/`DB_PASSWORD`), o script para em vez de adivinhar.

## Como rodar

```bash
export SUPABASE_DB_URL='postgresql://...'   # session pooler, porta 5432
node scripts/diagnostico/<script>.mjs
```

## O que cada um faz

| Script | Precisa de | O que responde |
| --- | --- | --- |
| `check-data.mjs` | `SUPABASE_DB_URL` | Contagem das tabelas principais — é a base vazia? |
| `check-rls.mjs` | `SUPABASE_DB_URL` | Quantas tabelas têm RLS ligada e quantas políticas cada uma tem |
| `check-cfmlmc-db.mjs` | `SUPABASE_DB_URL` | Ping e versão do projeto `cfmlmcdyjuotqobjapng` |
| `inspect-schema.mjs` | `SUPABASE_DB_URL` | Colunas, tipos e constraints de uma tabela |
| `test-rls-access.mjs` | `SUPABASE_DB_URL` | Lê tabelas com um JWT de usuário e mostra o que a RLS devolve |
| `test-api-direct.mjs` | `SUPABASE_URL` + `SUPABASE_ANON_KEY` | As chamadas REST que o front faz, sem o front |
| `test-auth-flow.mjs` | `SUPABASE_URL`, `TI_PASSWORD` | Login real e as queries da tela inicial |
| `test-authenticated-queries.mjs` | `SUPABASE_URL`, credencial | As queries autenticadas de cada painel |
| `test-dashboard-rpcs.mjs` | `SUPABASE_URL` + sessão | As RPCs que alimentam os dashboards |
| `test-call-volume-rpc.mjs` | `SUPABASE_URL` + sessão | A RPC de volume de chamadas |
| `test-validate-ip.mjs` | `SUPABASE_URL` + sessão | A edge `validate-ip` com JWT válido |
| `full-audit.sh` | `psql` + `SUPABASE_DB_URL` | Bateria de consultas de auditoria em sequência |

## O que foi removido (e por quê)

Quatro scripts saíram em vez de serem movidos — **nenhum tinha referência** em `package.json`,
em `.github/` ou em outro script, e cada um alterava dados:

- `apply-call-volume-fix.mjs` — lia um `.sql` de caminho **Windows** (`d:\Projetos\...`) que não
  existe no repositório: era inexecutável por construção.
- `clean-hold-events.mjs` — `DELETE FROM public.hold_events` **sem filtro**: apagava todo o
  histórico de tempo de espera.
- `cleanup-and-count.mjs` — `DELETE FROM auth.users WHERE email LIKE 'test%@gmail.com'` e as
  identidades órfãs: apagar usuário de autenticação não se desfaz pelo histórico do git.
- `fix-user-profile.mjs` — `INSERT ... ON CONFLICT DO UPDATE` em `user_profiles` e `user_roles`
  para um e-mail fixo no código: conceder papel por script esquecido é risco sem contrapartida.

Se algum desses for necessário de novo, o `git log` desta pasta guarda o conteúdo — mas o
caminho certo é uma migration, não um script avulso.
