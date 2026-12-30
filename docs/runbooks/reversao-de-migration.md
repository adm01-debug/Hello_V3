# Reverter uma migration

O que existe hoje: a migration aplicada em produção **não** tem volta automática. A volta é um
arquivo escrito à mão em `supabase/voltas/`, com a data no nome
(`AAAAMMDD_<assunto>.sql`), e ele precisa ser ensaiado antes de qualquer uso.

## Como é hoje (verificado)

- `.github/workflows/migrations.yml` aplica o arquivo em transação única. O passo "Dry-run" executa e
  reverte **dentro da mesma sessão** — isso prova que o arquivo roda, não que existe volta.
- Nenhum workflow lê `supabase/voltas/`. A volta só vale se alguém a escreveu e ensaiou.
- `banco-virgem.yml` aplica a fila inteira num banco vazio; serve para provar que a fila nova nasce
  do zero, não para desfazer.

## Ensaio de reversão (o que fazer antes de pedir a marca)

Num Postgres descartável, nunca em produção:

```bash
export PATH=$PATH:~/.local/bin
pg-descartavel subir --horas 2          # devolve nome e URL
URL=$(pg-descartavel url <nome>)

# 1. aplica
psql "$URL" -v ON_ERROR_STOP=1 --single-transaction -q -f supabase/migrations/<arquivo>.sql
# 2. desfaz com a volta
psql "$URL" -v ON_ERROR_STOP=1 --single-transaction -q -f supabase/voltas/<volta>.sql
# 3. aplica de novo (prova que dá para repetir)
psql "$URL" -v ON_ERROR_STOP=1 --single-transaction -q -f supabase/migrations/<arquivo>.sql

pg-descartavel apagar <nome>
```

Guarde a saída das três etapas. É ela que vai no pedido de marca
(`MARCA? <sistema> #PR commit sha | caminho da saída | volta`).

## Ensaio feito em 29/12/2026 (registro)

Motivo: não havia ensaio de reversão escrito; faltava provar o ciclo aplicar → desfazer → reaplicar
num banco limpo.

| Passo | Resultado |
|---|---|
| antes: tabela ausente | `t` |
| aplica (tabela + RLS) | `t` existe |
| desfaz (`drop table`) | `t` ausente de novo |
| reaplica | `t` existe de novo |

Saída completa: `~/projetos/_tmp/copilot/ensaio-reversao-migration.txt`. Banco usado:
`pg-descartavel` (`postgres:17`), apagado ao fim. **Produção não foi tocada.**

Limite do ensaio: foi uma tabela comum num banco vazio. Não cobre volta de função com dados já
gravados nem de gatilho (nível 3), nem a ordem de aplicação contra as 100+ migrations existentes.

## Regra que vale

- Reverter dado existente, gatilho, permissão ou login é nível 3: o ensaio completo passa pelo
  Comex antes da marca. Tabela nova comum é nível 2: ensaio acima + marca.
- A volta nunca roda direto por `psql` na produção (a trava do repositório recusa): entra como PR
  em `supabase/voltas/` e é aplicada pelo fluxo do repositório.
