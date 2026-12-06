-- Etapa 241 — Indice em `call_sessions.created_at`
--
-- Decisao tomada com dado, como pede o docs/qa/04-PLANO.md (nao por gosto).
-- Medido em producao em 2026-12-05 (RPC exec_sql):
--
--   select count(*) total, count(*) filter (where created_at <> started_at) diferentes,
--          max(created_at - started_at) maior_delta from public.call_sessions
--   -> total 101, diferentes 1, maior_delta 00:05:00
--
-- `created_at` e `started_at` sao iguais em 100 de 101 linhas, e a unica diferenca
-- e de 5 minutos. O recorte por created_at que os paineis fazem e o mesmo recorte
-- que started_at faria, e started_at JA tem indice (idx_sessions_started_at).
-- Criar o indice de created_at sozinho custaria escrita extra numa tabela com 12
-- indices, para um ganho que o indice existente ja entrega.
--
-- Mas producao TEM o indice idx_call_sessions_created_at, criado fora do
-- repositorio (conferido em pg_indexes). Indice sem migration e drift: some num
-- ambiente novo e ninguem entende por que o painel ficou lento. Esta migration o
-- derruba, para o indice nao existir so onde alguem lembrou de criar.
--
-- Guard: se um dia created_at e started_at divergirem em massa (mais de 1% das
-- linhas com diferenca acima de 1 hora), a migration aborta em vez de remover um
-- indice que ja seria util — nesse caso o recorte dos paineis e que precisa ser
-- revisto, e o indice volta com a evidencia.

do $$
declare
  v_total bigint;
  v_divergentes bigint;
begin
  select count(*),
         count(*) filter (where created_at is not null and started_at is not null
                            and abs(extract(epoch from (created_at - started_at))) > 3600)
    into v_total, v_divergentes
    from public.call_sessions;

  if v_total > 0 and v_divergentes::numeric / v_total > 0.01 then
    raise exception 'etapa 241: created_at e started_at divergem em % de % linhas; o indice de created_at passou a ser util, revise a migration',
      v_divergentes, v_total;
  end if;

  raise notice 'etapa 241: % de % linhas com divergencia acima de 1h (limite 1%%)', v_divergentes, v_total;
end;
$$;

-- Derruba o drift: a coluna consultada e started_at, que ja e indexada
-- (idx_sessions_started_at), e as duas colunas carregam o mesmo instante.
drop index if exists public.idx_call_sessions_created_at;
