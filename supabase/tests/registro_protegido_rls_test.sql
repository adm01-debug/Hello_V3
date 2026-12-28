-- Guarda da 20261227090000: a trava do registro esta de pe, e nenhuma funcao do banco apaga registro.
--
-- So le o catalogo: roda no banco descartavel e tambem na producao (scripts/ci/testes-em-producao.txt).
-- Reprovou por funcao nova? Registro nao se apaga (regra do dono): mude a funcao, nao esta lista.
\set ON_ERROR_STOP on

do $teste$
declare
  v_registros constant text[] := array['login_attempts', 'account_lockouts', 'audit_logs', 'call_control_audit_logs',
    'security_alerts', 'password_reset_requests', 'rate_limit_logs'];
  v_faltam text;
begin
  if to_regprocedure('public.registro_recusa_apagar()') is null then
    raise notice 'PULADO: 20261227090000 ainda nao aplicada neste banco';
    return;
  end if;

  select string_agg(t || '.' || g, ', ') into v_faltam
    from unnest(v_registros) t, unnest(array['registro_nao_apaga', 'registro_nao_trunca']) g
   where not exists (select 1 from pg_trigger x where x.tgrelid = to_regclass('public.' || t) and x.tgname = g and x.tgenabled = 'A');
  if v_faltam is not null then raise exception 'FALHA 1: trava ausente ou desligada: %', v_faltam; end if;

  select string_agg(r || ' em ' || t, ', ') into v_faltam
    from unnest(v_registros) t, unnest(array['anon', 'authenticated', 'service_role']) r
   where has_table_privilege(r, 'public.' || t, 'delete') or has_table_privilege(r, 'public.' || t, 'truncate');
  if v_faltam is not null then raise notice 'AVISO: permissao de apagar sobrando (a trava recusa do mesmo jeito): %', v_faltam; end if;

  select string_agg(p.oid::regprocedure::text, ', ') into v_faltam
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg\_%'
     and p.prosrc ~* ('\m(delete\s+from|truncate(\s+table)?)\s+(only\s+)?("?public"?\s*\.\s*)?"?(' || array_to_string(v_registros, '|') || ')\M');
  if v_faltam is not null then raise exception 'FALHA 2: funcao que apaga registro: %', v_faltam; end if;

  select string_agg(conrelid::regclass || '.' || conname, ', ') into v_faltam
    from pg_constraint where contype = 'f' and confdeltype = 'c' and conrelid = any (select to_regclass('public.' || t) from unnest(v_registros) t);
  if v_faltam is not null then raise exception 'FALHA 3: chave que apaga registro em cascata (a exclusao da outra tabela passaria a falhar): %', v_faltam; end if;

  -- Desde a 20261227110000: alterar guarda o valor anterior.
  select string_agg(t, ', ') into v_faltam from unnest(v_registros) t
   where exists (select 1 from pg_trigger where tgname = 'registro_guarda_anterior')
     and not exists (select 1 from pg_trigger x where x.tgrelid = to_regclass('public.' || t) and x.tgname = 'registro_guarda_anterior' and x.tgenabled = 'A');
  if v_faltam is not null then raise exception 'FALHA 4: alterar nao guarda o valor anterior em: %', v_faltam; end if;

  raise notice 'OK registro_protegido: trava ligada, nenhuma funcao e nenhuma cascata apagam registro';
end
$teste$;
