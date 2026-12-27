-- [NAO APLICAR AINDA] Depende de 20261227010000_gravacoes_acesso_por_papel.sql.
--
-- Uma entrada unica para ligar as tres pontas da mesma pessoa: login do Hello, ramal e colaborador
-- do Departamento Pessoal. O vinculo decide quem ouve qual gravacao, entao ele e gravado de uma vez
-- so (ou tudo, ou nada), com registro de auditoria na mesma transacao.
--
-- O DP e o dono da pessoa: aqui so se guarda o id dela, conferido no espelho somente leitura.
-- Volta: supabase/voltas/20261227_vinculos.sql. Idempotente.

create or replace function public.vincular_login_ramal_pessoa(
  p_login     uuid,
  p_ramal     uuid,
  p_pessoa    uuid,
  p_confirmar boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_ramal_antes  uuid;
  v_pessoa_antes uuid;
  v_ramal_pessoa uuid;
  v_gravacoes    bigint;
begin
  if not public.is_admin() then
    raise exception 'Somente administrador vincula login, ramal e pessoa' using errcode = '42501';
  end if;

  select p.agent_id, p.colaborador_origem_id into v_ramal_antes, v_pessoa_antes
    from public.user_profiles p where p.id = p_login for update;
  if not found then
    raise exception 'Login nao encontrado' using errcode = 'P0002';
  end if;

  if p_pessoa is not null then
    -- A trava na linha faz dois administradores esperarem um pelo outro.
    perform 1 from public.rh_colaboradores_espelho e where e.origem_id = p_pessoa for update;
    if not found then
      raise exception 'Pessoa nao encontrada no espelho do Departamento Pessoal' using errcode = 'P0002';
    end if;
    -- Quem ja estava ligado e foi desligado depois pode ficar como esta: perde o acesso pelo status.
    if p_pessoa is distinct from v_pessoa_antes and exists (
         select 1 from public.rh_colaboradores_espelho e
          where e.origem_id = p_pessoa and lower(e.status) ~ '^(deslig|inativ|demit)') then
      raise exception 'Pessoa desligada no Departamento Pessoal nao recebe vinculo' using errcode = '22023';
    end if;
    if exists (select 1 from public.user_profiles p
                where p.colaborador_origem_id = p_pessoa and p.id <> p_login) then
      raise exception 'Esta pessoa ja esta ligada a outro login' using errcode = '23505';
    end if;
  end if;

  if p_ramal is not null then
    select a.colaborador_origem_id into v_ramal_pessoa
      from public.agents a where a.id = p_ramal for update;
    if not found then
      raise exception 'Ramal nao encontrado' using errcode = 'P0002';
    end if;
    if exists (select 1 from public.user_profiles p where p.agent_id = p_ramal and p.id <> p_login) then
      raise exception 'Este ramal ja esta ligado a outro login' using errcode = '23505';
    end if;
    -- A gravacao acompanha o ramal: trocar o dono dele muda quem ouve o que ja foi gravado.
    if not coalesce(p_confirmar, false)
       and (p_ramal is distinct from v_ramal_antes or p_pessoa is distinct from v_ramal_pessoa) then
      select count(*) into v_gravacoes
        from public.call_recordings r where r.atendente_ref = 'agente:' || p_ramal;
      if v_gravacoes > 0 then
        raise exception 'Este ramal ja tem % gravacao(oes)', v_gravacoes
          using errcode = 'VG001', hint = 'Confirme: quem ficar ligado ao ramal passa a ouvi-las.';
      end if;
    end if;
  end if;

  update public.user_profiles
     set agent_id = p_ramal, colaborador_origem_id = p_pessoa
   where id = p_login
     and (agent_id is distinct from p_ramal or colaborador_origem_id is distinct from p_pessoa);

  -- O ramal aponta para a mesma pessoa do login: e por ele que o gestor enxerga a equipe.
  update public.agents set colaborador_origem_id = p_pessoa
   where id = p_ramal and colaborador_origem_id is distinct from p_pessoa;

  perform public.log_audit_event('login_vinculado', 'user_profile', p_login::text, jsonb_build_object(
    'ramal_antes', v_ramal_antes, 'ramal', p_ramal,
    'pessoa_antes', v_pessoa_antes, 'pessoa', p_pessoa,
    'confirmou_gravacoes', coalesce(p_confirmar, false)));
end;
$fn$;

comment on function public.vincular_login_ramal_pessoa(uuid, uuid, uuid, boolean) is
  'Liga login, ramal e colaborador do DP numa transacao. So administrador. VG001 = ramal com gravacao, pede confirmacao.';

revoke all on function public.vincular_login_ramal_pessoa(uuid, uuid, uuid, boolean) from public, anon;
grant execute on function public.vincular_login_ramal_pessoa(uuid, uuid, uuid, boolean) to authenticated;
