CREATE OR REPLACE FUNCTION public.rh_espelho_sincronizar()
 RETURNS TABLE(origem_total integer, gravados integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_total integer := 0;
  v_gravados integer := 0;
  v_origem_max timestamptz;
  v_aviso text;
begin
  -- Uma leitura so do DP: o dblink e o custo real desta rotina.
  create temp table rh_dp_colaboradores on commit drop as
    select * from public.dp_ler_colaboradores();

  select count(*), max(c.origem_atualizado_em)
    into v_total, v_origem_max
    from rh_dp_colaboradores c;

  insert into public.rh_colaboradores_espelho as e (
    origem_id, nome, nome_social, cargo, departamento, matricula, email, status,
    data_admissao, data_desligamento, cargo_nivel, cargo_cbo,
    origem_atualizado_em, sincronizado_em, sincronizacao_erro
  )
  select c.origem_id, c.nome, c.nome_social, c.cargo, c.departamento, c.matricula,
         c.email, c.status, c.data_admissao, c.data_desligamento, c.cargo_nivel,
         c.cargo_cbo, c.origem_atualizado_em, now(), null
  from rh_dp_colaboradores c
  on conflict (origem_id) do update set
    nome = excluded.nome,
    nome_social = excluded.nome_social,
    cargo = excluded.cargo,
    departamento = excluded.departamento,
    matricula = excluded.matricula,
    email = excluded.email,
    status = excluded.status,
    data_admissao = excluded.data_admissao,
    data_desligamento = excluded.data_desligamento,
    cargo_nivel = excluded.cargo_nivel,
    cargo_cbo = excluded.cargo_cbo,
    origem_atualizado_em = excluded.origem_atualizado_em,
    sincronizado_em = excluded.sincronizado_em,
    sincronizacao_erro = null;

  get diagnostics v_gravados = row_count;

  -- Falha aqui nao derruba o cadastro; fica escrita no estado que a tela mostra.
  begin
    update public.rh_colaboradores_espelho e
       set supervisor_origem_id = s.supervisor_origem_id
      from public.dp_ler_superiores() s
     where e.origem_id = s.origem_id
       and e.supervisor_origem_id is distinct from s.supervisor_origem_id;
  exception when others then
    v_aviso := left('superiores: ' || sqlerrm, 500);
  end;

  perform public.rh_espelho_registrar_sync(v_origem_max, v_total, null);
  if v_aviso is not null then
    update public.rh_colaboradores_espelho_estado set ultimo_erro = v_aviso where id;
  end if;

  return query select v_total, v_gravados;
exception
  when others then
    -- A tela mostra "ultima falha: ..." a partir de rh_colaboradores_espelho_estado,
    -- entao o erro fica gravado antes de subir para o cron.
    perform public.rh_espelho_registrar_sync(null, null, left(sqlerrm, 500));
    raise;
end;
$function$
