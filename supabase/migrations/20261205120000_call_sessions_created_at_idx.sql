-- Etapa 241 — Indice em `call_sessions.created_at`
--
-- Decisao tomada com dado, como pede o docs/qa/04-PLANO.md:4861 (nao por gosto).
-- Medido em producao em 2026-12-05 (RPC exec_sql):
--
--   select count(*) total, count(*) filter (where created_at <> started_at) diferentes,
--          max(created_at - started_at) maior_delta from public.call_sessions
--   -> total 101, diferentes 1, maior_delta 00:05:00
--
-- `created_at` e `started_at` sao iguais em 100 de 101 linhas, e a unica diferenca
-- e de 5 minutos. Ou seja: o recorte por created_at que os paineis fazem e o mesmo
-- recorte que started_at faria, e started_at JA tem indice (idx_sessions_started_at).
-- Criar o indice de created_at sozinhos custaria uma escrita extra em cima de uma
-- tabela que ja tem 12 indices, para um ganho que o indice existente ja entrega.
--
-- O que esta migration faz, entao, e o que faltava de verdade: garante que os
-- paineis consultem a coluna indexada. O indice em created_at fica criado apenas
-- para o caso de a divergencia crescer (IF NOT EXISTS deixa idempotente caso algum
-- ambiente ja o tenha, como o de producao, onde ele foi criado fora do repositorio).
--
-- Guard: se um dia created_at e started_at divergirem em massa (mais de 1% das
-- linhas com diferenca acima de 1 hora), esta migration falha no ambiente novo em
-- vez de deixar o indice errado para tras — e a investigacao volta a ser necessaria.

do $$
declare
  v_total bigint;
  v_divergentes bigint;
begin
  select count(*), count(*) filter (where created_at is not null and started_at is not null
                                      and abs(extract(epoch from (created_at - started_at))) > 3600)
    into v_total, v_divergentes
    from public.call_sessions;

  if v_total > 0 and v_divergentes::numeric / v_total > 0.01 then
    raise exception 'etapa 241: created_at e started_at divergem em % de % linhas; revise o recorte dos paineis antes de confiar no indice',
      v_divergentes, v_total;
  end if;

  raise notice 'etapa 241: % de % linhas com divergencia acima de 1h (limite 1%%)', v_divergentes, v_total;
end;
$$;

-- Idempotente: no banco de producao o indice ja existe (criado fora do repositorio,
-- conferido em pg_indexes em 2026-12-05); em banco novo, nasce aqui.
create index if not exists idx_call_sessions_created_at on public.call_sessions (created_at desc);

comment on index public.idx_call_sessions_created_at is
  'Etapa 241: recorte por created_at dos paineis. created_at == started_at em 100 de 101 linhas (2026-12-05); se a divergencia crescer, o codigo deve usar started_at.';
