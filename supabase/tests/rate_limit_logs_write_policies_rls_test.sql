-- Gate da etapa 029 (achado A-065): o que o painel de rate limit oferece precisa existir de verdade.
--
-- RLS sem policy nao devolve erro: devolve 0 linhas afetadas, e a tela mostrava sucesso sem gravar nada.
-- Desbloquear IP existe. Apagar o contador deixou de existir em 27/12/2026 (20261227090000): ele e registro e fica.
--
-- Roda dentro de transacao revertida no fim (nada fica gravado no banco).
-- Rodar com: psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on
begin;

-- 1. As policies existem, no role certo e com o predicado de admin.
do $$
declare
  v_roles name[];
  v_qual text;
  v_check text;
begin
  select roles, qual, with_check into v_roles, v_qual, v_check
  from pg_policies
  where schemaname = 'public' and tablename = 'rate_limit_logs' and cmd = 'UPDATE';

  if not found then
    raise exception 'FALHA 1: nenhuma policy de UPDATE em rate_limit_logs (Desbloquear IP nao grava)';
  end if;
  if v_roles <> array['authenticated']::name[] then
    raise exception 'FALHA 1: policy de UPDATE vale para % e nao apenas para authenticated', v_roles;
  end if;
  if coalesce(v_qual, '') not like '%is_admin%' or coalesce(v_check, '') not like '%is_admin%' then
    raise exception 'FALHA 1: policy de UPDATE sem is_admin() (qual=%, check=%)', v_qual, v_check;
  end if;

  if exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'rate_limit_logs' and cmd in ('DELETE', 'ALL')) then
    raise exception 'FALHA 1: ha policy que deixa apagar rate_limit_logs pela tela';
  end if;
  raise notice 'OK 1: policy de UPDATE presente, TO authenticated, com is_admin(); nenhuma de DELETE';
end $$;

-- 2. Privilegio de tabela alcancavel pelo role da policy.
-- O grant global do seed/public vale para PUBLIC; `has_table_privilege` so conta
-- o privilegio do proprio role, entao o teste confere o ACL do catalogo: nenhum
-- item com grantee `anon`.
do $$
begin
  if not has_table_privilege('authenticated', 'public.rate_limit_logs', 'UPDATE') then
    raise exception 'FALHA 2: authenticated sem GRANT UPDATE (a policy de UPDATE fica inalcancavel)';
  end if;
  if exists (
    select 1
      from pg_class c,
           aclexplode(c.relacl) a
      join pg_roles r on r.oid = a.grantee
     where c.oid = 'public.rate_limit_logs'::regclass
       and ((r.rolname = 'anon' and a.privilege_type in ('UPDATE', 'DELETE'))
         or (r.rolname = 'authenticated' and a.privilege_type = 'DELETE'))
  ) then
    raise exception 'FALHA 2: anon com UPDATE/DELETE, ou authenticated com DELETE, em rate_limit_logs';
  end if;
  raise notice 'OK 2: authenticated so com UPDATE, anon sem nada';
end $$;

-- 3. Efeito real: admin desbloqueia, e nao apaga.
-- O filtro repete o que public.is_admin() exige (is_active e expires_at): um
-- papel vencido nao passa na policy, e usar um vencido aqui faria o passo 3
-- falhar com as policies corretas.
select user_id::text as admin_user_id
from public.user_roles
where role = 'admin'
  and coalesce(is_active, true)
  and (expires_at is null or expires_at > now())
order by user_id
limit 1 \gset

-- Banco vazio (CI) nao tem admin: sem candidato, `\gset` aborta o psql
-- com 'no rows returned' antes de qualquer teste falhar. Pula como os
-- demais gates que dependem de fixture.
\if :{?admin_user_id}
\else
  \echo 'PULADO: nao ha admin ativo em user_roles'
  rollback;
  \quit
\endif


\if :{?admin_user_id}
insert into public.rate_limit_logs (ip_address, endpoint, is_blocked, created_at)
values ('203.0.113.90', 'gate-etapa-029', true, now() - interval '30 days'),
       ('203.0.113.91', 'gate-etapa-029', true, now());

select set_config('request.jwt.claims', json_build_object('sub', :'admin_user_id')::text, true);
select set_config('request.jwt.claim.sub', :'admin_user_id', true);
set local role authenticated;

do $$
declare v_n integer;
begin
  update public.rate_limit_logs set is_blocked = false
  where ip_address = '203.0.113.90' and is_blocked = true;
  get diagnostics v_n = row_count;
  if v_n <> 1 then
    raise exception 'FALHA 3: o admin desbloqueou % linha(s); o esperado e 1 (RLS sem policy devolve 0 e a tela mente)', v_n;
  end if;

  begin
    delete from public.rate_limit_logs where endpoint = 'gate-etapa-029';
    get diagnostics v_n = row_count;
  exception when insufficient_privilege then
    v_n := 0;
  end;
  if v_n <> 0 then
    raise exception 'FALHA 3: o admin apagou % linha(s) do contador pela tela', v_n;
  end if;
  raise notice 'OK 3: admin desbloqueia IP e nao apaga o contador';
end $$;

reset role;
\else
\echo 'SKIP 3: nenhum admin no banco — passo de efeito real nao executado'
\endif

\echo '=== fim: nada foi gravado (rollback) ==='
rollback;
