-- Transcricao automatica das ligacoes novas, com teto de gasto por mes.
--
-- Decisao do dono (27/12/2026): transcrever toda ligacao nova com audio, ate US$ 15 por mes, com aviso aos
-- administradores aos 80%. Passou do teto, a ligacao fica marcada `sem_texto` e pode ser transcrita com um clique no
-- mes seguinte. Vale tambem para quem clica: o teto e do mes, nao do robo.
--
-- Configuracao: system_settings, chave `transcricao_teto_mensal`, que so administrador altera:
--   usd               teto do mes; zero desliga
--   preco_hora        US$ por hora de audio, para a conta
--   aviso_percentual  quando avisar
--   automatica_desde  ligacoes gravadas antes disso so se transcrevem com um clique; nulo desliga a automatica
-- Configuracao invalida nao gasta, avisa uma vez por dia e nao marca nada: as ligacoes esperam na fila ate o conserto.
--
-- Depende da 20261227010000. As tres funcoes de reserva continuam aceitando a chamada da versao no ar da
-- `transcribe-recording`; a tarefa agendada so tem o que fazer depois que a versao nova for publicada.
-- Nada e apagado. Idempotente. Volta: supabase/voltas/20261227_transcricao_automatica.sql.

-- ---------------------------------------------------------------------------
-- 1. Situacoes novas e o que cada envio custou
-- ---------------------------------------------------------------------------
alter table public.gravacao_transcricoes drop constraint if exists gravacao_transcricoes_situacao_check;
alter table public.gravacao_transcricoes add constraint gravacao_transcricoes_situacao_check
  check (situacao in ('enviando', 'pronta', 'falhou', 'sem_texto', 'sem_fala'));
comment on column public.gravacao_transcricoes.situacao is
  'sem_texto = o teto do mes nao deixou; um clique no mes seguinte transcreve. sem_fala = o servico ouviu e nao achou fala.';

-- A tela mostra a situacao de quem ela ja deixa ouvir. A subconsulta passa pela regra de call_recordings.
grant select (gravacao_id, situacao) on public.gravacao_transcricoes to authenticated;
drop policy if exists transcricao_situacao_de_quem_ouve on public.gravacao_transcricoes;
create policy transcricao_situacao_de_quem_ouve on public.gravacao_transcricoes
  for select to authenticated
  using (exists (select 1 from public.call_recordings r where r.id = gravacao_transcricoes.gravacao_id));

create table if not exists public.transcricao_gastos (
  reserva     uuid primary key,
  gravacao_id uuid not null references public.call_recordings(id) on delete restrict,
  mes         date not null check (mes = date_trunc('month', mes)::date),
  segundos    numeric not null check (segundos >= 0),
  custo_usd   numeric(12, 6) not null check (custo_usd >= 0),
  -- reservado: em curso, ou parou no meio · incerto: pode ter sido cobrado sem devolver texto
  -- nao_cobrado: o problema e desta gravacao · servico_recusou: chave, credito ou limite; nao conta como tentativa
  situacao    text not null default 'reservado'
              check (situacao in ('reservado', 'cobrado', 'incerto', 'nao_cobrado', 'servico_recusou')),
  criado_em   timestamptz not null default now()
);
comment on table public.transcricao_gastos is
  'Um registro por envio ao servico de transcricao. Reservado e incerto contam no teto do mes: na duvida, foi cobrado.';
create index if not exists idx_transcricao_gastos_mes on public.transcricao_gastos (mes);
create index if not exists idx_transcricao_gastos_gravacao on public.transcricao_gastos (gravacao_id);

create table if not exists public.transcricao_meses (
  mes                date primary key check (mes = date_trunc('month', mes)::date),
  avisado_perto_em   timestamptz,
  avisado_teto_em    timestamptz,
  avisado_servico_em timestamptz,
  avisado_config_em  timestamptz,
  avisado_desistiu_em timestamptz
);
comment on table public.transcricao_meses is
  'Avisos de transcricao ja enviados. Um por mes: perto do teto e no teto. Um por dia: servico recusando, teto mal configurado e ligacao que falhou tres vezes.';

do $acesso$
declare
  v_tabela text;
begin
  foreach v_tabela in array array['transcricao_gastos', 'transcricao_meses'] loop
    execute format('alter table public.%I enable row level security', v_tabela);
    execute format('revoke all on public.%I from public, anon, authenticated, service_role', v_tabela);
    execute format('grant select on public.%I to authenticated, service_role', v_tabela);
    execute format('drop policy if exists so_admin_le on public.%I', v_tabela);
    execute format('create policy so_admin_le on public.%I for select to authenticated using ((select public.is_admin()))', v_tabela);
    execute format('drop trigger if exists nao_apaga on public.%I', v_tabela);
    execute format('create trigger nao_apaga before delete on public.%I for each row execute function public.gravacao_recusa_apagar()', v_tabela);
    execute format('drop trigger if exists nao_trunca on public.%I', v_tabela);
    execute format('create trigger nao_trunca before truncate on public.%I for each statement execute function public.gravacao_recusa_apagar()', v_tabela);
  end loop;
end
$acesso$;

-- ---------------------------------------------------------------------------
-- 2. Configuracao
-- ---------------------------------------------------------------------------
insert into public.system_settings (key, value, description)
values ('transcricao_teto_mensal',
        jsonb_build_object('usd', 15, 'preco_hora', 0.20, 'aviso_percentual', 80, 'automatica_desde', now()),
        'Teto mensal da transcricao de ligacoes, em US$. Zero desliga. automatica_desde nulo desliga so a automatica.')
on conflict (key) do nothing;

create or replace function public.transcricao_config()
returns table (usd numeric, preco_hora numeric, aviso_percentual numeric, automatica_desde timestamptz, valida boolean)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v jsonb;
begin
  select s.value into v from public.system_settings s where s.key = 'transcricao_teto_mensal';
  if jsonb_typeof(v) = 'object' and jsonb_typeof(v -> 'usd') = 'number' and jsonb_typeof(v -> 'preco_hora') = 'number'
     and (v ->> 'usd')::numeric >= 0 and (v ->> 'preco_hora')::numeric > 0 then
    usd := (v ->> 'usd')::numeric;
    preco_hora := (v ->> 'preco_hora')::numeric;
    valida := true;
  else
    usd := 0; preco_hora := 0; valida := false;
  end if;
  aviso_percentual := case when jsonb_typeof(v -> 'aviso_percentual') = 'number' then (v ->> 'aviso_percentual')::numeric else 80 end;
  begin
    automatica_desde := (v ->> 'automatica_desde')::timestamptz;
  exception when others then
    automatica_desde := null;
  end;
  return next;
end;
$fn$;
revoke all on function public.transcricao_config() from public, anon, authenticated;
grant execute on function public.transcricao_config() to service_role;

-- ---------------------------------------------------------------------------
-- 3. Avisos: os do teto, um por mes; os de problema, um por dia
-- ---------------------------------------------------------------------------
create or replace function public.transcricao_avisar(p_tipo text, p_titulo text, p_mensagem text)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_mes constant date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
begin
  insert into public.transcricao_meses (mes) values (v_mes) on conflict do nothing;
  update public.transcricao_meses
     set avisado_perto_em   = case when p_tipo = 'perto'   then now() else avisado_perto_em end,
         avisado_teto_em    = case when p_tipo = 'teto'    then now() else avisado_teto_em end,
         avisado_servico_em = case when p_tipo = 'servico' then now() else avisado_servico_em end,
         avisado_config_em  = case when p_tipo = 'config'  then now() else avisado_config_em end,
         avisado_desistiu_em = case when p_tipo = 'desistiu' then now() else avisado_desistiu_em end
   where mes = v_mes
     and case p_tipo when 'perto'   then avisado_perto_em is null and avisado_teto_em is null
                     when 'teto'    then avisado_teto_em is null
                     when 'servico' then avisado_servico_em is null or avisado_servico_em < now() - interval '1 day'
                     when 'config'  then avisado_config_em is null or avisado_config_em < now() - interval '1 day'
                     when 'desistiu' then avisado_desistiu_em is null or avisado_desistiu_em < now() - interval '1 day' end;
  if not found then return; end if;
  insert into public.notifications (user_id, title, message, type, category, severity, source_type, source_id, action_url, action_label)
  select distinct ur.user_id, p_titulo, p_mensagem, 'warning', 'system', 'warning', 'system',
         format('transcricao_%s:%s', p_tipo, to_char(v_mes, 'YYYY-MM')), '/recordings', 'Ver gravações'
    from public.user_roles ur
   where ur.role = 'admin' and coalesce(ur.is_active, true) and (ur.expires_at is null or ur.expires_at > now());
exception when others then
  -- O bloco inteiro volta atras, inclusive a marca de avisado: a proxima reserva tenta de novo.
  raise warning 'transcricao: aviso nao gravado: %', sqlerrm;
end;
$fn$;
revoke all on function public.transcricao_avisar(text, text, text) from public, anon, authenticated, service_role;

-- Verdadeiro se a configuracao vale; se nao, avisa. A tarefa agendada tambem chama: sem isso, uma configuracao que
-- esvazia a fila pararia tudo em silencio.
create or replace function public.transcricao_conferir_config()
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_valida boolean := (select c.valida from public.transcricao_config() c);
begin
  if not v_valida then
    perform public.transcricao_avisar('config', 'Transcrição parada: teto mal configurado',
      'O valor de transcricao_teto_mensal não é válido. As ligações esperam na fila até ele ser corrigido, e nada é cobrado.');
  end if;
  return v_valida;
end;
$fn$;
revoke all on function public.transcricao_conferir_config() from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Reservar, concluir e falhar, agora com a conta
-- ---------------------------------------------------------------------------
create or replace function public.transcricao_reservar(p_gravacao uuid, p_usuario uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_mes      constant date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_cfg      record;
  v_segundos numeric;
  v_custo    numeric;
  v_gasto    numeric;
  v_situacao text;
  v_reserva  uuid;
begin
  -- Uma reserva por vez no sistema inteiro: a soma do mes e a vaga da gravacao sao conferidas juntas.
  perform pg_advisory_xact_lock(hashtext('transcricao_teto_mensal'));

  select t.situacao into v_situacao from public.gravacao_transcricoes t where t.gravacao_id = p_gravacao
     and not (t.situacao in ('falhou', 'sem_texto') or (t.situacao = 'enviando' and t.pedida_em < now() - interval '5 minutes'));
  if found then
    return jsonb_build_object('situacao', v_situacao);
  end if;

  -- Sem a duracao, supoe o som mais leve que o navegador grava (16 kbps): erra para mais. Zero e negativo sao "nao sei".
  select case when r.duration_seconds > 0 then r.duration_seconds
              when r.file_size_bytes > 0 then ceil(r.file_size_bytes / 2000.0)
              else 1800 end into v_segundos
    from public.call_recordings r where r.id = p_gravacao;
  if not found then
    return jsonb_build_object('situacao', null);
  end if;

  if not public.transcricao_conferir_config() then
    return jsonb_build_object('situacao', 'configuracao_invalida');
  end if;
  select * into v_cfg from public.transcricao_config();
  v_custo := round(v_segundos * v_cfg.preco_hora / 3600, 6);
  select coalesce(sum(g.custo_usd), 0) into v_gasto from public.transcricao_gastos g where g.mes = v_mes;

  if v_cfg.usd = 0 or v_gasto + v_custo > v_cfg.usd then
    insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por, concluida_em)
    values (p_gravacao, 'sem_texto', p_usuario, now())
    on conflict (gravacao_id) do update set situacao = 'sem_texto', pedida_por = excluded.pedida_por, pedida_em = now(), concluida_em = now();
    -- Zero e desligar de proposito: nao avisa.
    if v_cfg.usd > 0 then
      perform public.transcricao_avisar('teto', 'Teto de transcrição do mês atingido',
        format('O limite de US$ %s foi usado. As próximas ligações do mês ficam sem texto e podem ser transcritas com um clique no mês que vem.', v_cfg.usd));
    end if;
    return jsonb_build_object('situacao', 'sem_texto');
  end if;

  insert into public.gravacao_transcricoes as t (gravacao_id, situacao, pedida_por)
  values (p_gravacao, 'enviando', p_usuario)
  on conflict (gravacao_id) do update
    set situacao = 'enviando', reserva = gen_random_uuid(), pedida_por = excluded.pedida_por, pedida_em = now(), concluida_em = null
  returning t.reserva into v_reserva;
  insert into public.transcricao_gastos (reserva, gravacao_id, mes, segundos, custo_usd) values (v_reserva, p_gravacao, v_mes, v_segundos, v_custo);

  if v_gasto + v_custo >= v_cfg.usd * v_cfg.aviso_percentual / 100 then
    perform public.transcricao_avisar('perto', format('Transcrição do mês em %s%% do limite', floor((v_gasto + v_custo) * 100 / v_cfg.usd)),
      format('Já foram usados US$ %s de US$ %s neste mês. Ao chegar no limite, as próximas ligações ficam sem texto.', round(v_gasto + v_custo, 2), v_cfg.usd));
  end if;
  return jsonb_build_object('situacao', 'reservada', 'reserva', v_reserva);
end;
$fn$;

-- As duas ganham um parametro opcional. Sem o `drop`, a versao antiga continuaria existindo ao lado e a chamada sem o
-- parametro ficaria ambigua.
drop function if exists public.transcricao_concluir(uuid, uuid, jsonb);
create or replace function public.transcricao_concluir(p_gravacao uuid, p_reserva uuid, p_trechos jsonb, p_segundos numeric default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_valeu boolean;
begin
  if jsonb_array_length(p_trechos) = 0 then
    raise exception 'transcricao sem texto' using errcode = '22023';
  end if;
  update public.gravacao_transcricoes
     set situacao = 'pronta', concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando';
  v_valeu := found;
  -- Reserva perdida tambem foi paga: o gasto fecha dos dois jeitos.
  perform public.transcricao_fechar_gasto(p_reserva, 'cobrado', p_segundos);
  if not v_valeu then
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

create or replace function public.transcricao_fechar_gasto(p_reserva uuid, p_situacao text, p_segundos numeric)
returns void
language sql
security definer
set search_path = ''
as $fn$
  update public.transcricao_gastos g
     set situacao = p_situacao,
         custo_usd = case when p_situacao in ('nao_cobrado', 'servico_recusou') then 0
                          when p_segundos > 0 and g.segundos > 0 then round(g.custo_usd * p_segundos / g.segundos, 6)
                          else g.custo_usd end,
         segundos = case when p_segundos > 0 then p_segundos else g.segundos end
   where g.reserva = p_reserva and g.situacao = 'reservado'
$fn$;

-- `p_desfecho`: incerto (padrao: pode ter sido cobrado) · nao_cobrado · servico_recusou · sem_fala (cobrado, e nao
-- adianta repetir).
drop function if exists public.transcricao_falhar(uuid, uuid);
create or replace function public.transcricao_falhar(p_gravacao uuid, p_reserva uuid, p_desfecho text default 'incerto', p_segundos numeric default null)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if p_desfecho not in ('incerto', 'nao_cobrado', 'servico_recusou', 'sem_fala') then
    raise exception 'desfecho invalido: %', p_desfecho using errcode = '22023';
  end if;
  update public.gravacao_transcricoes
     set situacao = case when p_desfecho = 'sem_fala' then 'sem_fala' else 'falhou' end, concluida_em = now()
   where gravacao_id = p_gravacao and reserva = p_reserva and situacao = 'enviando';
  perform public.transcricao_fechar_gasto(p_reserva, case when p_desfecho = 'sem_fala' then 'cobrado' else p_desfecho end, p_segundos);
  if p_desfecho = 'servico_recusou' then
    perform public.transcricao_avisar('servico', 'Transcrição parada: o serviço recusou',
      'O serviço de transcrição recusou o pedido. Confira a chave e o crédito. As ligações esperam na fila e nada foi cobrado.');
  elsif p_desfecho <> 'sem_fala' and (select count(*) from public.transcricao_gastos g
                                       where g.gravacao_id = p_gravacao and g.situacao <> 'servico_recusou') >= 3 then
    perform public.transcricao_avisar('desistiu', 'Ligação sem texto depois de três tentativas',
      'O serviço de transcrição falhou três vezes na mesma ligação, em cerca de sete horas. Um clique em transcrever tenta de novo.');
  end if;
end;
$fn$;

-- ---------------------------------------------------------------------------
-- 5. Fila da automatica
-- ---------------------------------------------------------------------------
create or replace function public.transcricao_pendentes(p_limite integer default 5)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $fn$
  select r.id
    from public.transcricao_config() c
    join public.call_recordings r on r.created_at >= c.automatica_desde and coalesce(r.file_path, '') <> ''
    left join public.call_sessions cs on cs.id = r.call_session_id
    left join public.gravacao_transcricoes t on t.gravacao_id = r.id
   where cs.origem_sistema is distinct from 'bitrix'
     and cs.arquivada_em is null
     and (t.gravacao_id is null
          or ((t.situacao = 'falhou' or (t.situacao = 'enviando' and t.pedida_em < now() - interval '15 minutes'))
              -- Espaca as tentativas para atravessar uma queda de horas: a segunda 1 h depois da primeira, a terceira
              -- 6 h depois da segunda.
              and (select case count(*) when 0 then true
                                        when 1 then max(g.criado_em) < now() - interval '1 hour'
                                        when 2 then max(g.criado_em) < now() - interval '6 hours'
                                        else false end
                     from public.transcricao_gastos g where g.gravacao_id = r.id and g.situacao <> 'servico_recusou')))
     -- Servico recusando: espera meia hora em vez de insistir a cada rodada.
     and not exists (select 1 from public.transcricao_gastos g
                      where g.situacao = 'servico_recusou' and g.criado_em > now() - interval '30 minutes')
   order by r.created_at
   limit least(greatest(p_limite, 0), 50)
$fn$;
comment on function public.transcricao_pendentes(integer) is
  'Gravacoes novas que a automatica ainda deve transcrever, da mais antiga para a mais nova. Desiste depois de 3 envios, espacados em 7 horas.';

revoke all on function public.transcricao_reservar(uuid, uuid), public.transcricao_concluir(uuid, uuid, jsonb, numeric),
  public.transcricao_fechar_gasto(uuid, text, numeric), public.transcricao_falhar(uuid, uuid, text, numeric),
  public.transcricao_pendentes(integer) from public, anon, authenticated;
revoke all on function public.transcricao_fechar_gasto(uuid, text, numeric) from service_role;
grant execute on function public.transcricao_reservar(uuid, uuid), public.transcricao_concluir(uuid, uuid, jsonb, numeric),
  public.transcricao_falhar(uuid, uuid, text, numeric), public.transcricao_pendentes(integer) to service_role;

-- ---------------------------------------------------------------------------
-- 6. A cada 5 minutos, se houver o que transcrever
-- ---------------------------------------------------------------------------
do $cron$
begin
  if to_regclass('cron.job') is null or to_regclass('vault.secrets') is null then
    return; -- banco sem agendador
  end if;
  if not exists (select 1 from vault.secrets where name = 'transcricao_cron_token') then
    perform vault.create_secret(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''),
      'transcricao_cron_token', 'Token da tarefa que transcreve as ligacoes novas pela transcribe-recording');
  end if;
  if exists (select 1 from cron.job where jobname = 'transcrever-novas') then
    perform cron.unschedule('transcrever-novas');
  end if;
  perform cron.schedule('transcrever-novas', '*/5 * * * *', $job$
    select public.transcricao_conferir_config();
    select net.http_post(
      url := public.edge_function_url('transcribe-recording'),
      headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets where name = 'transcricao_cron_token')),
      body := jsonb_build_object('trigger', 'cron'))
    where exists (select 1 from public.transcricao_pendentes(1))
  $job$);
end
$cron$;
