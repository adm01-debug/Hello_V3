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
-- `get_call_history_with_summaries` passa a ser SECURITY INVOKER (era DEFINER, e por isso furava a
-- RLS) e e reescrita para ler as mesmas colunas de antes, sem mudar o formato da resposta JSON.
--
-- Producao em 31/12/2026: 0 ligacoes do Hello (as antigas do Bitrix nao entram na tabela, ja
-- fechadas pela 20261227010000). Roda igual com ou sem a migration anterior aplicada.
-- Volta: supabase/voltas/20261231_e039_historico_de_ligacoes_por_equipe.sql.

-- Quem pode ser dono de uma ligacao que EU enxergo, pela equipe do DP.
--
-- Nao da para reaproveitar `gravacao_atendentes_visiveis()` aqui: ele comeca com
-- `colaborador_origem_id in (select gravacao_colaboradores_visiveis())`, e `in (subconsulta
-- vazia)` vale FALSO, nunca nulo. O de baixo da cadeia (atendente sem ninguem abaixo, que e a
-- maioria) ficava de fora e so via a propria ligacao pelo `atendente_ref`. Aqui o conjunto tem
-- as linhas do `union` principal e tambem o "todo mundo enxerga a propria equipe" dos ramos de
-- baixo, que e o que o `gravacao_atendentes_visiveis()` faz pelo `when v_papel <> 'gestor'` --
-- ali as duas subconsultas vazias somam zero em vez de derrubar a linha.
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
    select ag.id
      from public.agents ag
     where ag.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
    union
    select b.id::uuid
      from public.bitrix_users b
     where b.colaborador_origem_id in (select public.gravacao_colaboradores_visiveis())
    union
    select ag.id
      from eu
      join public.agents ag on ag.colaborador_origem_id = eu.colaborador
     where eu.colaborador is not null
    union
    select ag.id
      from eu
     cross join lateral (
       select e.origem_id
         from public.rh_colaboradores_espelho e
        where e.origem_id = eu.colaborador
        union
       select e.origem_id
         from public.rh_colaboradores_espelho e
        where e.supervisor_origem_id = eu.colaborador) equipe
      join public.agents ag on ag.colaborador_origem_id = equipe.origem_id
     where eu.colaborador is not null
  )
  select 'agente:' || id::text from gente
  union
  select 'bitrix:' || id::text from gente
$fn$;

comment on function public.ligacao_meus_vinculos() is
  'E039: atendentes cujas ligacoes eu enxergo (eu, minha equipe, quem esta abaixo dela). Sempre inclui a propria pessoa, para a entrada de ligacao nova nunca ser recusada.';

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
  'E039: porta de leitura do historico. O filtro fica nas restrictivas historico_por_equipe e ligacoes_historico_por_equipe.';

-- A regra da 20261227040000 (restritiva `historico_por_equipe`) so olhava `atendente_ref` e
-- `criada_por`. A ligacao antiga gravada so com o nome do atendente (`atendente_ref` nulo) era
-- escondida de todos, inclusive do proprio dono. Aqui a mesma restritiva passa a aceitar tambem a
-- ligacao antiga sem id, pelo nome que a pessoa enxerga (os mesmos `ligacao_nomes_visiveis`), e a
-- mesma regra de equipe da leitura vale na hora de registrar (`with check`).
--
-- A tabela tem agora DUAS regras de leitura restritivas e o Postgres exige as duas:
--   * `historico_por_equipe` (dono e quem criou, agora com a equipe) vale para toda operacao. No
--     `with check` nao se repete a regra de leitura: quem registra a ligacao e a tela do atendente,
--     e quem fica em `criada_por` e o login que registrou (trigger `preenche_criada_por`). Sem isso,
--     a gestora sem vinculo no DP nao conseguia registrar;
--   * `ligacoes_historico_por_equipe` (equipe do DP) e so de SELECT. Uma restritiva de SELECT nao
--     aceita `with check` (erro "only USING expression allowed for SELECT, DELETE") e, quando ele
--     fica nulo, o Postgres usa o USING tambem como WITH CHECK do INSERT. Manter o filtro de equipe
--     aqui, separado, e o que impede a pessoa de continuar vendo a ligacao de quem o DP desligou: a
--     regra de dono e a de equipe tem de ser verdadeiras as duas.
drop policy if exists historico_por_equipe on public.call_sessions;
create policy historico_por_equipe on public.call_sessions
  as restrictive for all to authenticated
  using (
    (select public.ligacao_ve_tudo())
    or criada_por in (select public.logins_visiveis())
    or atendente_ref = (select public.ligacao_minha_ref())
    or (
      atendente_ref is not null
      and atendente_ref in (select public.ligacao_meus_vinculos())
    )
    or (atendente_ref is null and agent_name in (select public.ligacao_nomes_visiveis()))
  )
  with check (true);

drop policy if exists ligacoes_historico_por_equipe on public.call_sessions;
create policy ligacoes_historico_por_equipe on public.call_sessions
  as restrictive for select to authenticated
  using (
    (select public.ligacao_ve_tudo())
    or criada_por in (select public.logins_visiveis())
    or (
      atendente_ref is not null
      and atendente_ref in (select public.ligacao_meus_vinculos())
    )
    or (atendente_ref is null and agent_name in (select public.ligacao_nomes_visiveis()))
  );

-- A restrictiva anterior desta entrega (so SELECT, com o mesmo filtro) sai daqui. Producao nao a
-- tem; o banco de ensaio tem, e as duas juntas continuariam valendo.
drop policy if exists ligacoes_historico_por_equipe on public.call_sessions;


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
security invoker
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

comment on function public.get_call_history_with_summaries(integer, integer, text, text, text) is
  'Historico da tela. SECURITY INVOKER: devolve o que a RLS de call_sessions deixa a pessoa ver.';

revoke all on function public.get_call_history_with_summaries(integer, integer, text, text, text) from public, anon;
grant execute on function public.get_call_history_with_summaries(integer, integer, text, text, text) to authenticated, service_role;

revoke all on function public.ligacao_ve_tudo()                from public, anon;
revoke all on function public.ligacao_ve_equipe()              from public, anon;
revoke all on function public.ligacao_minha_ref()              from public, anon;
revoke all on function public.ligacao_nomes_visiveis()         from public, anon;
grant execute on function public.ligacao_ve_tudo()             to authenticated, service_role;
grant execute on function public.ligacao_ve_equipe()           to authenticated, service_role;
grant execute on function public.ligacao_minha_ref()           to authenticated, service_role;
grant execute on function public.ligacao_nomes_visiveis()      to authenticated, service_role;
