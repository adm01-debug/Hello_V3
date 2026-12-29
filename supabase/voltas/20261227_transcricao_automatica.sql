-- Volta de 20261227070000_transcricao_automatica.sql: as tres funcoes voltam a versao da 20261227010000, sem teto.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: sem teto, cada clique em transcrever gasta sem limite. Para so parar a automatica, ponha
-- `automatica_desde` nulo em system_settings (`transcricao_teto_mensal`); para parar tudo, `usd` zero.
-- Ficam as tabelas de gasto, as situacoes `sem_texto` e `sem_fala` e a configuracao: nada e apagado.
-- A versao nova da `transcribe-recording` nao funciona com esta volta: publique antes a anterior.
begin;
do $cron$
begin
  if to_regclass('cron.job') is not null and exists (select 1 from cron.job where jobname = 'transcrever-novas') then
    perform cron.unschedule('transcrever-novas');
  end if;
end
$cron$;
drop function if exists public.transcricao_concluir(uuid, uuid, jsonb, numeric);
drop function if exists public.transcricao_falhar(uuid, uuid, text, numeric);

create or replace function public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_reserva uuid;
  v_situacao text;
begin
  insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por)
  values (p_gravacao, 'enviando', p_usuario)
  on conflict (gravacao_id) do update
    set situacao = 'enviando', reserva = gen_random_uuid(), pedida_por = excluded.pedida_por,
        pedida_em = now(), concluida_em = null
    where t.situacao = 'falhou'
       or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes')
  returning t.reserva into v_reserva;
  if v_reserva is not null then
    return jsonb_build_object('situacao', 'reservada', 'reserva', v_reserva);
  end if;
  select t.situacao into v_situacao from public.gravacao_transcricoes t where t.gravacao_id = p_gravacao;
  return jsonb_build_object('situacao', v_situacao);
end;
$fn$;

-- Texto e situacao na mesma transacao. Falso = a reserva ja nao e desta chamada: nada e gravado.
create or replace function public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if jsonb_array_length(p_trechos) = 0 then
    raise exception 'transcricao sem texto' using errcode = '22023';
  end if;
  update public.gravacao_transcricoes
     set situacao = 'pronta', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando';
  if not found then
    return false;
  end if;
  insert into public.call_transcriptions (gravacao_id, call_session_id, speaker, text, start_time, end_time)
  select r.id, r.call_session_id, t.speaker, t.text, t.start_time, t.end_time
    from public.call_recordings r,
         jsonb_to_recordset(p_trechos) as t(speaker text, text text, start_time numeric, end_time numeric)
   where r.id = p_gravacao;
  return true;
end;
$fn$;

create or replace function public.transcricao_falhar(p_gravacao uuid, p_reserva uuid)
returns void
language sql
security definer
set search_path = ''
as $fn$
  update public.gravacao_transcricoes set situacao = 'falhou', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando'
$fn$;

revoke all on function public.transcricao_reservar(uuid, uuid)        from public, anon, authenticated;
revoke all on function public.transcricao_concluir(uuid, uuid, jsonb) from public, anon, authenticated;
revoke all on function public.transcricao_falhar(uuid, uuid)          from public, anon, authenticated;
grant execute on function public.transcricao_reservar(uuid, uuid), public.transcricao_concluir(uuid, uuid, jsonb),
                          public.transcricao_falhar(uuid, uuid) to service_role;
commit;
