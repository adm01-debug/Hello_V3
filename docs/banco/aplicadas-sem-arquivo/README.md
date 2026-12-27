# Migrations aplicadas na produção que não têm arquivo em `supabase/migrations`

Quatro versões estão no livro `public.schema_migrations` e entraram na `main` com outro número. Os originais estão aqui,
iguais ao que rodou: o `sha256` de cada um é o que o livro guardou na aplicação (`indice.json`).

| No livro | Na `main` | Diferença |
|---|---|---|
| `20261123030000_hold_time_from_events` | `20261128170000` | a segunda refaz a função e cobre também entrada e exclusão |
| `20261127140000_create_geo_tables_retroativo` | `20260315143858` | só comentário |
| `20261204170000_call_scorecards_transicao_status` | `20261204320000` | nenhuma |
| `20261205090000_hold_events_orfaos` | `20261205010000` e `20261205091000` | mesmo efeito final |

## Por que não ficam em `supabase/migrations`

A integração do Supabase no GitHub roda a cada entrada na `main` e compara a pasta com o livro **dela**
(`supabase_migrations.schema_migrations`), que parou em `20261128150000`. Hoje ela para no começo, porque falta na pasta a
`20261123030000`. Se esse arquivo voltar, a comparação passa e ela reaplica na produção todas as que não conhece: 106 em
27/12/2026, começando pela `20261128170000`. Elas já rodaram pelo `migrations.yml`; de novo e fora de hora, voltariam função
e rotina para versão antiga.

Por isso `scripts/ci/check-migrations.mjs` reprova a volta de qualquer uma das quatro. Só tire essa trava depois de desligar a
aplicação automática na integração (painel do Supabase, Integrations, GitHub, *Deploy to production*).
