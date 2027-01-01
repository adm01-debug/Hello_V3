-- E039 (20261231233000): o historico de chamadas passa a seguir a mesma regra de equipe das gravacoes.
--
-- Decisao do dono (26/12/2026), plano-mestre E039: atendente ve so o que e dele, gestor ve a equipe,
-- diretoria e administrador veem tudo. Gravacoes, fax e exportacoes ja seguem a regra desde a
-- 20261227010000; o historico de chamadas ficou de fora, porque a leitura de call_sessions abria
-- para qualquer gestor. Aqui as duas portas do historico -- a tabela e a funcao que a tela chama --
-- passam a usar a mesma equipe do DP (colaboradores.supervisor_id, lida pela
-- `gravacao_colaboradores_visiveis`): uma regra so, em um lugar so.
--
-- Como fica a leitura de call_sessions para o cliente logado:
--   * administrador (papel admin do Hello): tudo;
--   * gestor: as proprias ligacoes e as de quem esta abaixo dele no DP, em qualquer nivel;
--   * atendente: as proprias ligacoes (pelo `atendente_ref`, id da pessoa; o nome so serve para
--     ligacao gravada antes de o id existir);
--   * ligacao sem atendente (nulo): so administrador.
-- As policies de insercao, alteracao e arquivamento continuam como estavam.
--
-- `get_call_history_with_summaries` continua exatamente como esta no ar: corpo e SECURITY INVOKER
-- (o INVOKER que a 20261227010000 gravou), com o `search_path` de hoje. A entrega so troca o que a funcao
-- enxerga, pela RLS de call_sessions. A versao anterior desta migration repetia o texto antigo da
-- 20260507210614 -- `security definer`, `set search_path = public` -- e, aplicada, devolvia a funcao a
-- DEFINER e furava a RLS de novo.
--
-- Producao em 31/12/2026: 0 ligacoes do Hello (as antigas do Bitrix nao entram na tabela, ja
-- fechadas pela 20261227010000). Roda igual com ou sem a migration anterior aplicada.
--
-- Corpo de `get_call_history_with_summaries` abaixo: identico, linha a linha, ao que ja esta no ar
-- (pg_get_functiondef deste banco apos a 20261227010000: SEM `security definer`, porque a
-- 20261227010000 gravou `alter function ... security invoker`; o search_path real do ar e
-- `SET search_path TO 'public'`, conforme a leitura de producao de 31/12).
--
-- Volta: supabase/voltas/20261231233000_e039_historico_de_ligacoes_por_equipe.sql (devolve o corpo
-- do ar letra por letra; este repositorio nao tem `migration_status` que registre a troca).
begin;

-- Roda dentro de transacao: o banco nao tem tabela de controle de migration, entao o apply so pode
-- deixar o banco num dos dois estados (com ou sem esta entrega), nunca no meio.

-- Quem pode ser dono de uma ligacao que EU enxergo, pela equipe do DP.
--
-- `gravacao_atendentes_visiveis()` sozinha devolve so a equipe (quem esta abaixo de mim), e nao o
-- proprio atendente quando ele nao tem ninguem abaixo. `gravacao_colaboradores_visiveis()` inclui o
-- meu colaborador, entao a equipe aqui soma: a equipe do DP, o meu colaborador e a propria pessoa.
-- Reaproveita `gravacao_colaboradores_visiveis()` e o mesmo papel das gravacoes (`gravacao_papel()`
-- nulo = desligado, nao ve nada). O proprio atendente entra sempre que a pessoa tem papel ativo, o
-- que garante a entrada da propria ligacao; desligado nao tem papel e nao entra.
create or replace function public.ligacao_meus_vinculos()
returns setof text
language sql
stable
security definer
set search_path = ''
as $fn$
  with eu as (
    select p.agent_id,
           coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  ), gente as (
    select 'agente:' || ag.id::text as ref
      from public.agents ag
     where ag.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
    union
    select 'bitrix:' || b.id
      from public.bitrix_users b
     where b.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
    union
    select 'agente:' || ag.id::text
      from eu
      join public.agents ag on ag.colaborador_origem_id = eu.colaborador
     where eu.colaborador is not null
    union
    select 'agente:' || eu.agent_id::text
      from eu
     where eu.agent_id is not null
       and public.gravacao_papel() is not null
  )
  select ref from gente
   where public.gravacao_papel() is not null
$fn$;

comment on function public.ligacao_meus_vinculos() is
  'E039: atendentes cujas ligacoes eu enxergo (eu, meu colaborador e a equipe do DP abaixo dele). Vazio para desligado (gravacao_papel nulo).';

-- ---------------------------------------------------------------------------
-- 1. Quem e quem: a pessoa logada e o nome dela em `agents`
-- ---------------------------------------------------------------------------
create or replace function public.ligacao_ve_tudo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$ select coalesce(public.gravacao_ve_todas(), false) $fn$;

comment on function public.ligacao_ve_tudo() is
  'Administrador do Hello ve o historico inteiro. Reaproveita o papel que as gravacoes ja usam.';

create or replace function public.ligacao_ve_equipe()
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$ select coalesce(public.gravacao_papel() in ('supervisor', 'admin'), false) $fn$;

comment on function public.ligacao_ve_equipe() is
  'Gestor (ou administrador) alcanca a propria equipe no historico de chamadas.';

create or replace function public.ligacao_minha_ref()
returns text
language sql
stable
security definer
set search_path = ''
as $fn$
  select 'agente:' || p.agent_id
    from public.user_profiles p
   where p.id = auth.uid()
     and p.agent_id is not null
$fn$;

comment on function public.ligacao_minha_ref() is
  'atendente_ref da pessoa logada: agents.id dela, no mesmo formato das gravacoes.';

-- Nome em `agents` da pessoa logada. Hoje so a ligacao antiga se identifica por nome; a nova ja
-- grava o id em `atendente_ref` na entrada. O nome e o que a tela guardou quando a ligacao comecou.
create or replace function public.ligacao_nomes_visiveis()
returns setof text
language sql
stable
security definer
set search_path = ''
as $fn$
  with eu as (
    select coalesce(p.agent_id, a.id) as agente,
           coalesce(p.colaborador_origem_id, a.colaborador_origem_id) as colaborador
      from public.user_profiles p
      left join public.agents a on a.id = p.agent_id
     where p.id = auth.uid()
  ), nomes as (
    select ag.id as agente
      from eu join public.agents ag on ag.id = eu.agente
    union
    select ag.id
      from eu join public.agents ag on ag.colaborador_origem_id = eu.colaborador
     where eu.colaborador is not null
  ), nomes_equipe as (
    select ag.id
      from eu
     cross join lateral (
       select e.origem_id from public.rh_colaboradores_espelho e where e.origem_id = eu.colaborador
       union
       select e.origem_id
         from public.rh_colaboradores_espelho e
        where e.supervisor_origem_id = eu.colaborador) equipe
      join public.agents ag on ag.colaborador_origem_id = equipe.origem_id
     where public.ligacao_ve_equipe()
  )
  select ag.name from public.agents ag
   where ag.id in (select agente from nomes union select id from nomes_equipe)
     and ag.name is not null
$fn$;

comment on function public.ligacao_nomes_visiveis() is
  'Nomes de `agents` que a pessoa logada enxerga no historico: os da propria equipe e o dela.';

-- ---------------------------------------------------------------------------
-- 2. A leitura de call_sessions segue dono e papel
-- ---------------------------------------------------------------------------
-- A porta de leitura. `call_sessions` ficou so com policies restritivas de SELECT: uma tabela assim
-- nao devolve linha nenhuma a ninguem, por mais que cada restritiva seja verdadeira. A permissiva aqui
-- e o "pode ler"; quem filtra e o que fica (dono, equipe, administrador) sao as restritivas abaixo.
drop policy if exists ligacoes_leitura_por_papel on public.call_sessions;
create policy ligacoes_leitura_por_papel on public.call_sessions
  for select to authenticated using (true);

comment on policy ligacoes_leitura_por_papel on public.call_sessions is
  'E039: porta de leitura do historico. O filtro fica na restrictiva historico_por_equipe.';

-- A regra de leitura de call_sessions e UMA restrictiva so (a tabela ja tinha outras de
-- `origem_sistema` e `arquivada_em`, que continuam): `historico_por_equipe`, que e FOR ALL e tem
-- `with check (true)`. O `with check` e explicito porque o Postgres usa o USING de uma restrictiva
-- de SELECT tambem como WITH CHECK do INSERT -- e uma restrictiva de SELECT nao aceita
-- `with check` ("only USING expression allowed for SELECT, DELETE", testado). Ou seja: o filtro de
-- leitura nao pode morar em restritiva de SELECT, senao recusa a entrada da ligacao de quem nao
-- esta no filtro de `criada_por` (a gestora sem vinculo no DP registra a propria ligacao pela tela).
--
-- O que a regra ve, na leitura:
--   * administrador: tudo (`ligacao_ve_tudo`);
--   * dono da ligacao: `atendente_ref` na lista `ligacao_meus_vinculos()`, que e a propria pessoa,
--     o proprio colaborador e a equipe do DP abaixo dele (gravacao_colaboradores_visiveis);
--   * quem registrou: `criada_por = auth.uid()`, mas so com papel ativo (`gravacao_papel()` nao nulo):
--     o desligado nao le a ligacao que ele mesmo registrou (ela continua na base);
--   * ligacao antiga gravada so com o nome do atendente (`atendente_ref` nulo): pelo nome que a
--     pessoa enxerga (`ligacao_nomes_visiveis`).
--
-- O que a regra ve na entrada (WITH CHECK): qualquer linha. Quem registra a ligacao e a tela do
-- atendente; `criada_por` e `atendente_ref` sao preenchidos pelos triggers `preenche_criada_por` e
-- `ligacao_atendente_entrada`. As permissoes de INSERT/UPDATE continuam nas policies antigas
-- (`Agents can insert own call sessions`, `Role-based update call_sessions`).
--
-- Desligado no DP: `gravacao_papel()` fica nulo, `ligacao_meus_vinculos()` volta vazio e
-- `logins_visiveis()` tambem -- nao ve mais nada, nem a propria (a ligacao continua na base).
drop policy if exists historico_por_equipe on public.call_sessions;
create policy historico_por_equipe on public.call_sessions
  as restrictive for all to authenticated
  using (
    (select public.ligacao_ve_tudo())
    or (
      (select public.gravacao_papel()) is not null
      and (
        atendente_ref = (select public.ligacao_minha_ref())
        or atendente_ref in (select public.ligacao_meus_vinculos())
        or (atendente_ref is null and agent_name in (select public.ligacao_nomes_visiveis()))
        or criada_por = auth.uid()
      )
    )
  )
  with check (true);

drop policy if exists ligacoes_equipe_leitura on public.call_sessions;

-- ---------------------------------------------------------------------------
-- 3. A funcao que a tela de historico chama
-- ---------------------------------------------------------------------------
create or replace function public.get_call_history_with_summaries(
    p_limit integer default 100,
    p_offset integer default 0,
    p_search text default null,
    p_status text default null,
    p_sentiment text default null
)
returns json
language plpgsql
set search_path = ''
as $fn$
declare
    result json;
begin
    with history as (
        select
            s.id,
            s.caller_name,
            s.caller_phone,
            s.agent_name,
            s.started_at,
            s.ended_at,
            s.duration_seconds,
            s.status,
            s.direction,
            cs.overall_sentiment,
            cs.main_topics,
            cs.customer_satisfaction
        from public.call_sessions s
        left join public.call_summaries cs on s.id = cs.call_session_id
        where
            (p_search is null or p_search = ''
             or s.caller_name ilike '%' || p_search || '%'
             or s.caller_phone ilike '%' || p_search || '%'
             or s.agent_name ilike '%' || p_search || '%')
            and (p_status is null or p_status = 'all' or s.status = p_status)
            and (p_sentiment is null or p_sentiment = 'all' or cs.overall_sentiment = p_sentiment)
        order by s.started_at desc
        limit p_limit
        offset p_offset
    )
    select json_agg(h) into result from history h;

    return coalesce(result, '[]'::json);
end;
$fn$;

comment on function public.get_call_history_with_summaries(integer, integer, text, text, text) is null;

revoke all on function public.get_call_history_with_summaries(integer, integer, text, text, text) from public, anon;
grant execute on function public.get_call_history_with_summaries(integer, integer, text, text, text) to authenticated, service_role;

revoke all on function public.ligacao_meus_vinculos()          from public, anon;
revoke all on function public.ligacao_ve_tudo()                from public, anon;
revoke all on function public.ligacao_ve_equipe()              from public, anon;
revoke all on function public.ligacao_minha_ref()              from public, anon;
revoke all on function public.ligacao_nomes_visiveis()         from public, anon;
grant execute on function public.ligacao_ve_tudo()             to authenticated, service_role;
grant execute on function public.ligacao_ve_equipe()           to authenticated, service_role;
grant execute on function public.ligacao_minha_ref()           to authenticated, service_role;
grant execute on function public.ligacao_nomes_visiveis()      to authenticated, service_role;
grant execute on function public.ligacao_meus_vinculos()       to authenticated, service_role;

commit;
