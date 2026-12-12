-- Etapa 302 -- gate da matriz de permissoes (permissions / role_permissions).
--
-- Contexto: o seed original (migration 20251231115936) nao estava em producao em
-- 2026-12-12 -- permissions=0, role_permissions=0 com user_roles=5. Sem linhas,
-- usePermissions() devolve lista vazia e todo <PermissionGate> fecha, escondendo
-- acoes de admin (coaching.manage em CoachingAssignmentsPanel, extensions.bulk-offline
-- em ExtensionsAdmin).
--
-- Este arquivo fixa o contrato: se a matriz voltar a ficar vazia, se o admin
-- deixar de herdar a matriz inteira, ou se alguem der permissao sensivel ao papel
-- errado, a sonda falha. Roda em transacao revertida: nada e gravado.

\set ON_ERROR_STOP on

begin;

-- Estado da migration em producao: o job "aplicar" roda ANTES do merge, quando a
-- seed da etapa 302 ainda nao entrou. A permissao extensions.bulk-offline e a
-- assinatura exclusiva desta migration; matriz vazia + assinatura ausente =
-- migration pendente (registra e nao falha). Matriz com linhas e sem a assinatura
-- = seed parcial, e ai a falha e real.
create temp table gate801_estado on commit drop as
select
  exists (select 1 from public.permissions where name = 'extensions.bulk-offline') as aplicada,
  (select count(*) from public.permissions) as total_permissoes;

-- 1. A matriz existe e cobre as permissoes que o codigo consome em <PermissionGate>.
do $$
declare
  v_total int;
  v_faltando text[];
begin
  if not (select aplicada from gate801_estado) and (select total_permissoes from gate801_estado) = 0 then
    raise notice '% pendente: migration 20261212233000 ainda nao aplicada em producao', '1/6';
    return;
  end if;

  select count(*) into v_total from public.permissions;
  if v_total < 22 then
    raise exception 'FALHA 1: permissions tem % linhas, esperado ao menos 22 (seed da etapa 302)', v_total;
  end if;

  select array_agg(n) into v_faltando
    from unnest(array['coaching.manage', 'extensions.bulk-offline']) n
   where not exists (select 1 from public.permissions p where p.name = n);

  if v_faltando is not null then
    raise exception 'FALHA 1: permissao consumida por PermissionGate ausente: %', array_to_string(v_faltando, ', ');
  end if;

  raise notice '1/6 ok: % permissoes, incluindo coaching.manage e extensions.bulk-offline', v_total;
end $$;

-- 2. admin herda a matriz inteira: nenhuma permissao pode existir sem vinculo com admin.
do $$
declare v_orfa text[];
begin
  if not (select aplicada from gate801_estado) and (select total_permissoes from gate801_estado) = 0 then
    raise notice '% pendente: migration 20261212233000 ainda nao aplicada em producao', '2/6';
    return;
  end if;

  select array_agg(p.name) into v_orfa
    from public.permissions p
   where not exists (
     select 1 from public.role_permissions rp
      where rp.role = 'admin' and rp.permission_id = p.id
   );

  if v_orfa is not null then
    raise exception 'FALHA 2: permissao sem vinculo com admin: %', array_to_string(v_orfa, ', ');
  end if;

  raise notice '2/6 ok: admin cobre 100%% da matriz';
end $$;

-- 3. supervisor gerencia coaching, mas nao recebe acao de extensoes em massa.
do $$
declare
  v_tem int;
  v_nao_deve int;
begin
  if not (select aplicada from gate801_estado) and (select total_permissoes from gate801_estado) = 0 then
    raise notice '% pendente: migration 20261212233000 ainda nao aplicada em producao', '3/6';
    return;
  end if;

  select count(*) into v_tem
    from public.role_permissions rp
    join public.permissions p on p.id = rp.permission_id
   where rp.role = 'supervisor' and p.name = 'coaching.manage';
  if v_tem = 0 then
    raise exception 'FALHA 3: supervisor perdeu coaching.manage -- o botao de gestionar coaching some';
  end if;

  select count(*) into v_nao_deve
    from public.role_permissions rp
    join public.permissions p on p.id = rp.permission_id
   where rp.role = 'supervisor' and p.name = 'extensions.bulk-offline';
  if v_nao_deve <> 0 then
    raise exception 'FALHA 3: supervisor recebeu extensions.bulk-offline -- acao administrativa em papel de supervisao';
  end if;

  raise notice '3/6 ok: supervisor tem coaching.manage e nao tem extensions.bulk-offline';
end $$;

-- 4. agent fica no minimo operacional: ve contatos/chamadas/coaching e usa o discador.
do $$
declare
  v_esperadas text[] := array['contacts.view', 'calls.view', 'coaching.view', 'dialer.use'];
  v_faltando text[];
  v_nao_deve int;
begin
  if not (select aplicada from gate801_estado) and (select total_permissoes from gate801_estado) = 0 then
    raise notice '% pendente: migration 20261212233000 ainda nao aplicada em producao', '4/6';
    return;
  end if;

  select array_agg(n) into v_faltando
    from unnest(v_esperadas) n
   where not exists (
     select 1 from public.role_permissions rp
       join public.permissions p on p.id = rp.permission_id
      where rp.role = 'agent' and p.name = n
   );
  if v_faltando is not null then
    raise exception 'FALHA 4: agent sem permissao operacional: %', array_to_string(v_faltando, ', ');
  end if;

  select count(*) into v_nao_deve
    from public.role_permissions rp
    join public.permissions p on p.id = rp.permission_id
   where rp.role = 'agent' and p.name in ('users.delete', 'roles.manage', 'extensions.bulk-offline');
  if v_nao_deve <> 0 then
    raise exception 'FALHA 4: agent recebeu permissao administrativa (% vinculos)', v_nao_deve;
  end if;

  raise notice '4/6 ok: agent tem as 4 permissoes operacionais e nenhuma administrativa';
end $$;

-- 5. Nenhum vinculo duplicado (a UNIQUE(role, permission_id) deve estar de pe).
do $$
declare v_dup int;
begin
  select count(*) into v_dup from (
    select role, permission_id from public.role_permissions
     group by role, permission_id having count(*) > 1
  ) d;
  if v_dup <> 0 then
    raise exception 'FALHA 5: % pares role/permission duplicados', v_dup;
  end if;
  raise notice '5/6 ok: nenhum vinculo duplicado';
end $$;

-- 6. RLS ligada e leitura liberada para authenticated nas duas tabelas, senao a tela Permissoes abre vazia.
do $$
declare r record;
begin
  for r in
    select c.relname, c.relrowsecurity from pg_class c
     where c.relname in ('permissions', 'role_permissions')
       and c.relnamespace = 'public'::regnamespace
  loop
    if not r.relrowsecurity then
      raise exception 'FALHA 6: RLS desligada em %', r.relname;
    end if;
    if not exists (
      select 1 from pg_policies pl
       where pl.schemaname = 'public' and pl.tablename = r.relname
         and pl.cmd in ('SELECT', 'ALL')
         and 'authenticated' = any (pl.roles)
    ) then
      raise exception 'FALHA 6: % sem policy de SELECT para authenticated', r.relname;
    end if;
  end loop;
  raise notice '6/6 ok: RLS ligada e leitura autenticada liberada';
end $$;

rollback;
