-- A-373: dominio em call_quality_metrics.channel.
--
-- Medido em 2026-12-13 no banco oficial: a tabela tem 0 linhas, entao nao existe dado
-- legado a preservar e o CHECK entra sem risco de rejeitar linha ja gravada. A
-- normalizacao abaixo e defensiva para qualquer ambiente que ja tenha recebido metrica.
--
-- Por que agora: o padrao B6 (20261123002000) deixou esta coluna de fora porque os tres
-- produtores discordavam -- o front gravava 'sip'/'webrtc', a edge voip-load-test gravava
-- 'SIP' e existia 'SIP/test-trunk'. A mesma etapa corrigiu os produtores: a edge passou a
-- gravar 'sip' e o VoipQualityIndicator deixou de gravar (o monitor do useSipCall e o unico
-- que persiste, com 'sip'). Sem o dominio, o relatorio de qualidade separava a mesma
-- chamada em linhas de canais diferentes e a media saia por dois caminhos.

update public.call_quality_metrics
   set channel = split_part(lower(channel), '/', 1)
 where channel is distinct from split_part(lower(channel), '/', 1);

do $$
declare
  v_fora text;
begin
  select string_agg(distinct channel, ', ') into v_fora
    from public.call_quality_metrics
   where channel not in ('sip', 'webrtc');

  if v_fora is not null then
    raise exception 'call_quality_metrics.channel com valor fora do dominio (%): medir a origem antes de aplicar', v_fora;
  end if;
end $$;

alter table public.call_quality_metrics
  drop constraint if exists call_quality_metrics_channel_check;

alter table public.call_quality_metrics
  add constraint call_quality_metrics_channel_check
  check (channel in ('sip', 'webrtc'));