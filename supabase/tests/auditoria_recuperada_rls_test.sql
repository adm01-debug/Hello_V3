-- Gate de 20261227100000: a auditoria volta com id, data e marca, sem mexer no que esta no banco, e nao aceita conteudo novo.
--
-- Pessoas e linhas ficticias, revertidas no fim. As linhas de verdade nao passam por teste.
\set ON_ERROR_STOP on
begin;

create function pg_temp.cobrar(p_nome text, p_obtido anyelement, p_esperado anyelement) returns void language plpgsql as $$
begin
  if p_obtido is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, p_obtido;
  end if;
  raise notice 'OK %: %', p_nome, p_obtido;
end $$;
create function pg_temp.tentar(p_papel text, p_sql text) returns text language plpgsql as $$
declare v text := 'passou';
begin
  perform set_config('role', p_papel, true);
  begin
    execute p_sql;
  exception when others then v := sqlstate;
  end;
  perform set_config('role', 'none', true);
  return v;
end $$;

do $teste$
declare
  v_ana   constant uuid := gen_random_uuid();
  v_saiu  constant uuid := gen_random_uuid();
  v_id    uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), gen_random_uuid()];
  v_lote  jsonb;
  v_alertas bigint;
begin
  if to_regprocedure('public.auditoria_recuperar(text)') is null then
    raise notice 'PULADO: 20261227100000 ainda nao aplicada neste banco';
    return;
  end if;
  insert into auth.users (id, email, aud, role) values (v_ana, 'rec-ana@teste.local', 'authenticated', 'authenticated');
  insert into public.audit_logs (id, user_email, action, resource_type, details, created_at)
  values (v_id[4], 'rec-viva@teste.local', 'rec', 'system', '{"viva": true}', '2026-05-04 10:00+00');
  v_lote := jsonb_build_array(
    jsonb_build_object('id', v_id[1], 'user_id', v_ana, 'user_email', 'rec-ana@teste.local', 'action', 'rec', 'resource_type', 'system', 'details', '{"a": 1}', 'created_at', '2026-05-01 10:00:00.123456+00'),
    jsonb_build_object('id', v_id[2], 'user_id', v_saiu, 'user_email', 'rec-saiu@teste.local', 'action', 'rec', 'resource_type', 'system', 'details', '"texto solto"', 'created_at', '2026-05-02 10:00:00+00'),
    jsonb_build_object('id', v_id[3], 'user_id', null, 'action', 'rec', 'resource_type', 'SYSTEM', 'details', null, 'created_at', '2026-05-03 10:00:00+00'),
    jsonb_build_object('id', v_id[4], 'action', 'rec', 'resource_type', 'system', 'details', '{"viva": false}', 'created_at', '2020-01-01 10:00:00+00'));
  select count(*) into v_alertas from public.security_alerts;

  perform pg_temp.cobrar('conta do que voltou', public.auditoria_recuperar_linhas(v_lote, date '2026-12-01'),
    '{"recebidas": 4, "voltaram": 3, "ja_estavam": 1, "de_conta_excluida": 1}'::jsonb);
  perform pg_temp.cobrar('data original', (select created_at from public.audit_logs where id = v_id[1]), '2026-05-01 10:00:00.123456+00'::timestamptz);
  perform pg_temp.cobrar('login e conteudo de quem ainda tem conta', (select user_id::text || ' ' || (details - 'recuperado_em')::text from public.audit_logs where id = v_id[1]),
    v_ana::text || ' {"a": 1, "recuperado_da_copia": "2026-12-01"}');
  perform pg_temp.cobrar('conta excluida: login escrito na linha', (select coalesce(user_id::text, 'sem login') || ' ' || (details - 'recuperado_em')::text from public.audit_logs where id = v_id[2]),
    'sem login ' || jsonb_build_object('conteudo', 'texto solto', 'user_id_original', v_saiu, 'recuperado_da_copia', '2026-12-01')::text);
  perform pg_temp.cobrar('sem detalhe, e tipo em maiusculas', (select resource_type || ' ' || (details - 'recuperado_em')::text from public.audit_logs where id = v_id[3]),
    'system ' || jsonb_build_object('recuperado_da_copia', '2026-12-01', 'resource_type_original', 'SYSTEM')::text);
  perform pg_temp.cobrar('a que ja estava nao muda', (select details::text || ' ' || extract(year from created_at) from public.audit_logs where id = v_id[4]), '{"viva": true} 2026');
  perform pg_temp.cobrar('repetir nao duplica', public.auditoria_recuperar_linhas(v_lote, date '2026-12-01') ->> 'voltaram', '0');
  perform pg_temp.cobrar('linha antiga nao dispara alerta de agora', (select count(*) from public.security_alerts), v_alertas);
  perform pg_temp.cobrar('a que voltou nao se apaga', pg_temp.tentar('none', format('delete from public.audit_logs where id = %L', v_id[1])), '42501');

  perform pg_temp.cobrar('servidor nao cria auditoria por aqui', pg_temp.tentar('service_role', format('select public.auditoria_recuperar(%L)', v_lote::text)), '22023');
  perform pg_temp.cobrar('servidor nao chama a interna', pg_temp.tentar('service_role', 'select public.auditoria_recuperar_linhas(''[]'', current_date)'), '42501');
  perform pg_temp.cobrar('usuario nao chama', pg_temp.tentar('authenticated', 'select public.auditoria_recuperar(''[]'')'), '42501');
  perform pg_temp.cobrar('visitante nao chama', pg_temp.tentar('anon', 'select public.auditoria_recuperar(''[]'')'), '42501');
  raise notice 'OK auditoria_recuperada: todos os casos';
end
$teste$;

rollback;
