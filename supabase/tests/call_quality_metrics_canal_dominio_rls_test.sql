-- Gate da etapa 327 (achado A-373): call_quality_metrics.channel tinha tres grafias
-- conviventes ('SIP' da edge voip-load-test, 'sip'/'webrtc' do front e o legado
-- 'SIP/test-trunk'), e o mesmo RTCPeerConnection era gravado duas vezes -- uma pelo
-- monitor do useSipCall (canal 'sip') e outra pelo VoipQualityIndicator (canal padrao).
--
-- Depois da 20261213160000: channel tem dominio fechado e o VoipQualityIndicator e
-- apenas exibicao.
--
-- Roda nos dois lugares: no banco descartavel (fila inteira aplicada, cobra o estado
-- final) e em producao, onde a migration so entra por `Aplicar migration (manual)`.
-- Para nao ficar vermelho antes do apply, pula quando o ledger de producao existe, tem
-- historico e ainda nao registra a 20261213160000.
--
-- Transacao revertida no fim: nada fica gravado.

\set ON_ERROR_STOP on
begin;

do $$
declare
  v_ledger boolean := false;
  v_linhas bigint := 0;
  v_registrada boolean := false;
  v_def text;
  v_recusou boolean := false;
  v_codigo text;
  v_padrao text;
begin
  if to_regclass('supabase_migrations.schema_migrations') is not null then
    v_ledger := true;
    execute 'select count(*) from supabase_migrations.schema_migrations' into v_linhas;
    execute 'select exists (select 1 from supabase_migrations.schema_migrations where version = ''20261213160000'')' into v_registrada;
  end if;
  if v_ledger and v_linhas > 0 and not v_registrada then
    raise notice 'pulado: a 20261213160000 ainda nao foi aplicada neste banco (ledger com % linha(s))', v_linhas;
    return;
  end if;

  select pg_get_constraintdef(oid) into v_def
    from pg_constraint
   where conrelid = 'public.call_quality_metrics'::regclass
     and conname = 'call_quality_metrics_channel_check';
  if v_def is null then
    raise exception 'FALHA 1: call_quality_metrics_channel_check nao existe';
  end if;
  if v_def not like '%sip%' or v_def not like '%webrtc%' then
    raise exception 'FALHA 1: dominio do canal nao lista sip e webrtc (def: %)', v_def;
  end if;
  raise notice 'OK 1: channel com dominio fechado (%)', v_def;

  begin
    insert into public.call_quality_metrics (channel) values ('SIP');
  exception when check_violation then
    get stacked diagnostics v_codigo = returned_sqlstate;
    v_recusou := true;
    raise notice 'OK 2: grafia maiuscula recusada (%)', v_codigo;
  end;
  if not v_recusou then
    raise exception 'FALHA 2: channel aceitou SIP maiusculo';
  end if;

  insert into public.call_quality_metrics (channel) values ('sip');
  insert into public.call_quality_metrics (channel) values ('webrtc');
  raise notice 'OK 3: sip e webrtc aceitos';

  select column_default into v_padrao
    from information_schema.columns
   where table_schema = 'public' and table_name = 'call_quality_metrics' and column_name = 'channel';
  if v_padrao is null or v_padrao not like '%webrtc%' then
    raise exception 'FALHA 4: channel perdeu o padrao webrtc (%)', v_padrao;
  end if;
  raise notice 'OK 4: chamada sem channel continua caindo em webrtc';
end $$;

\echo '=== fim: nada foi gravado (rollback) ==='
rollback;