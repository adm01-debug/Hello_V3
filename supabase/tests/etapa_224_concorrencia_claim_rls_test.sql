-- Etapa 224 (achado A-057): teste de CONCORRENCIA REAL do claim do discador.
--
-- A etapa 079 trocou leitura+escrita em duas idas ao banco por
-- public.claim_next_dialer_contact (UPDATE condicional com FOR UPDATE SKIP
-- LOCKED). A sonda claim_next_dialer_contact_rls_test.sql confere a
-- assinatura; nenhuma sonda provava que chamadores SIMULTANEOS recebem
-- contatos DIFERENTES — que e o sintoma real (mesmo cliente ligado duas vezes).
--
-- Concorrencia real: cada chamador e uma conexao propria aberta por dblink.
-- Dentro de uma unica sessao nao existe paralelismo — os FOR UPDATE SKIP
-- LOCKED seriam no-op e o teste passaria ate com o codigo antigo, que e
-- exatamente o defeito que a A-057 descreve.
--
-- O dblink abre N conexoes e dispara todas ANTES de esperar qualquer uma
-- (dblink_send_query); a espera vem depois, com dblink_get_result. Assim os
-- chamadores disputam a mesma fila ao mesmo tempo.
--
-- Tudo roda em transacao revertida: nada fica gravado no banco.
-- psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -f <este arquivo>

\set ON_ERROR_STOP on

begin;

-- A GUC e definida em nivel de sessao (is_local = false) para sobreviver ao
-- `begin` e chegar ao bloco.
select set_config('etapa224.dsn', :'conninfo', false);

do $etapa224$
declare
  v_campaign uuid;
  v_uid uuid;
  -- Segunda-feira 05/01/2026 10h, dentro da janela legal (sem feriado no
  -- calendario do banco descartavel). Fixa: o teste roda a qualquer hora.
  v_agora timestamptz := timestamptz '2026-01-05 10:00:00-03';
  -- DSN passa por fora do bloco: `:'conninfo'` nao interpola dentro de $$ (o
  -- delimitador desliga o psql), entao o bloco recebe o texto por uma GUC
  -- definida ANTES dele.
  v_dsn text := current_setting('etapa224.dsn', true);
  v_ok boolean;
  v_senha text;
  v_n int := 8;
  v_total int;
  v_reivindicados int;
  v_distintos int;
  v_duplicados int;
  v_pendentes int;
begin
  if not exists (select 1 from pg_extension where extname = 'dblink') then
    raise exception 'FALHA 0: dblink nao instalado: sem conexao paralela o teste nao prova atomicidade';
  end if;

  -- A URL que o CI passa (SUPABASE_DB_URL) e a publica do pooler; de dentro do
  -- banco ela nao abre conexao. Antes de montar a fila, prova que o dsn
  -- funciona; se nao funcionar, o teste para aqui em vez de falhar no meio
  -- (o seed ja teria commitado fora da transacao).
  begin
    perform dblink_connect('etapa224_probe', v_dsn);
    perform dblink_disconnect('etapa224_probe');
  exception when others then
    -- Mesmo banco, mesma sessao, sem rede: socket local e o database/usuario
    -- autenticados daqui. A concorrencia (que e o objeto do teste) nao muda.
    -- A senha sai do proprio conninfo: so e usada para abrir o socket local.
    -- A senha sai do proprio conninfo. Conninfo em pares chave=valor (o que
    -- scripts/ci/apply-migrations.sh usa no banco local) nao tem "://": aceitar
    -- as duas formas evita o teste falhar com "password is required".
    select coalesce(
             substring(v_dsn from '://[^:]+:([^@]*)@'),
             substring(v_dsn from '(?:^|\s)password=([^\s]+)')
           ) into v_senha;
    v_dsn := format('host=%s port=%s dbname=%s user=%s password=%s',
                    split_part(current_setting('unix_socket_directories'), ',', 1),
                    current_setting('port'), current_database(), current_user,
                    coalesce(v_senha, ''));
    begin
      perform dblink_connect('etapa224_probe', v_dsn);
      perform dblink_disconnect('etapa224_probe');
    exception when others then
      -- O postgres de um cluster local nao e superusuario e o dblink recusa
      -- metodo de autenticacao que nao pede senha (pg_hba trust). O superusuario
      -- da imagem supabase/postgres passa pelo socket local. Tenta ele antes de
      -- desistir: o dsn e montado aqui (usuario e senha vêm de duas GUCs) para
      -- nao carregar credencial no arquivo.
      if current_setting('etapa224.superuser', true) <> ''
         and current_setting('etapa224.superdsn', true) <> '' then
        begin
          v_dsn := format('host=%s port=%s dbname=%s user=%s password=%s',
                          split_part(current_setting('unix_socket_directories'), ',', 1),
                          current_setting('port'), current_database(),
                          current_setting('etapa224.superuser'),
                          current_setting('etapa224.superdsn'));
          perform dblink_connect('etapa224_probe', v_dsn);
          perform dblink_disconnect('etapa224_probe');
          v_ok := true;
        exception when others then
          v_ok := false;
        end;
      end if;
      -- Ultimo recurso: o proprio harness. Num cluster local que so autentica
      -- por socket (pg_hba peer/trust) o dblink recusa qualquer usuario sem
      -- senha. O usuario do harness (o que rodou apply-migrations.sh) e quem
      -- enxerga a fila, entao ele e o alvo certo das conexoes paralelas; a
      -- senha vem do ambiente, nunca do arquivo.
      if not coalesce(v_ok, false)
         and current_setting('etapa224.nouser', true) <> ''
         and current_setting('etapa224.senha', true) <> '' then
        begin
          -- host/porta vem do harness (o mesmo endereco que o apply usou, ja
          -- com o pg_hba ajustado); o fallback do socket fica para quem nao
          -- passa as GUCs.
          v_dsn := format('host=%s port=%s dbname=%s user=%s password=%s',
                          coalesce(nullif(current_setting('etapa224.nohost', true), ''),
                                   split_part(current_setting('unix_socket_directories'), ',', 1)),
                          coalesce(nullif(current_setting('etapa224.noporta', true), ''),
                                   current_setting('port')),
                          current_database(),
                          current_setting('etapa224.nouser'),
                          current_setting('etapa224.senha'));
          perform dblink_connect('etapa224_probe', v_dsn);
          perform dblink_disconnect('etapa224_probe');
          v_ok := true;
        exception when others then
          v_ok := false;
        end;
      end if;
      if not coalesce(v_ok, false) then
        raise exception 'FALHA 0: dblink nao abre conexao (%): sem conexao paralela o teste nao prova atomicidade', sqlerrm;
      end if;
    end;
  end;

  v_uid := gen_random_uuid();
  perform set_config('request.jwt.claims', json_build_object('sub', v_uid)::text, true);

  -- O seed precisa COMMITAR para as conexoes dblink enxergarem: uma transacao
  -- aberta aqui e invisivel aos outros backends. Por isso ele tambem vai por
  -- dblink, e a campanha de teste e apagada no final (cascade).
  perform dblink_connect('etapa224_seed', v_dsn);
  -- Janela legal aberta para o momento atual: sem ela a reivindicacao para
  -- (fail-closed) e o teste mediria o horario em vez da concorrencia. A janela
  -- tem sonda propria (calling_hours_fail_closed_rls_test.sql).
  perform dblink_exec('etapa224_seed', $sql$
    insert into public.calling_hours_config (
      region_code, region_name, timezone,
      weekday_start, weekday_end, saturday_start, saturday_end,
      sunday_allowed, sunday_start, sunday_end, holidays_allowed, is_active
    ) values (
      'BR', 'Brasil', 'America/Sao_Paulo',
      '00:00'::time, '23:59'::time, '00:00'::time, '23:59'::time,
      true, '00:00'::time, '23:59'::time, true, true
    )
    on conflict (region_code) do update
       set weekday_start = '00:00'::time, weekday_end = '23:59'::time,
           saturday_start = '00:00'::time, saturday_end = '23:59'::time,
           sunday_allowed = true, sunday_start = '00:00'::time, sunday_end = '23:59'::time,
           holidays_allowed = true, is_active = true
  $sql$);
  -- Feriado de hoje nao bloqueia a sonda.
  perform dblink_exec('etapa224_seed', $sql$
    delete from public.holidays where date = current_date
  $sql$);
  select (r).campaign_id into v_campaign
    from dblink('etapa224_seed', format($sql$
      insert into public.dialer_campaigns (id, name, status)
      values (gen_random_uuid(), 'teste concorrencia 224', 'active')
      returning id
    $sql$)) as r(campaign_id uuid)
    limit 1;

  perform dblink_exec('etapa224_seed', format($sql$
    insert into public.dialer_queue (campaign_id, phone, status, priority, next_attempt_at)
    select %L, '551190000' || lpad(g::text, 4, '0'), 'pending', 0, %L::timestamptz - interval '1 minute'
      from generate_series(1, %s) g
  $sql$, v_campaign, v_agora, v_n));
  perform dblink_disconnect('etapa224_seed');

  raise notice 'ETAPA_224 fila=% campanha=%', v_n, v_campaign;

  -- Os workers herdam a GUC da hora fixa da sessao do teste (os DSNs acima nao
  -- tem `options`, ela nao viaja sozinha). Sem isso todo worker consulta
  -- pode_discar com o horario real do banco e, fora da janela legal (o
  -- descartavel tambem roda de madrugada), a reivindicacao devolve vazio.
  for i in 1..v_n loop
    perform dblink_connect('etapa224_' || i, v_dsn);
    perform dblink_exec('etapa224_' || i,
      format('set request.jwt.claims = %L', json_build_object('sub', v_uid)::text));
    perform dblink_exec('etapa224_' || i,
      format('set etapa224.agora = %L', v_agora));
  end loop;

  -- Dispara TODAS antes de esperar: concorrencia de verdade.
  -- Horario fixo (terca 10h, dentro da janela legal): a reivindicacao so entrega
  -- contato quando a hora permite discar, e este teste roda no banco descartavel
  -- a qualquer hora do dia.
  for i in 1..v_n loop
    perform dblink_send_query('etapa224_' || i,
      format('select count(*) from public.claim_next_dialer_contact(%L, timestamptz %L)',
             v_campaign, v_agora));
  end loop;

  for i in 1..v_n loop
    begin
      perform * from dblink_get_result('etapa224_' || i) as r(n bigint);
    exception when others then
      raise notice 'ETAPA_224 worker % falhou: %', i, sqlerrm;
    end;
    perform dblink_disconnect('etapa224_' || i);
  end loop;

  select count(*) filter (where status = 'dialing'),
         count(distinct id) filter (where status = 'dialing'),
         count(*) filter (where status = 'pending'),
         coalesce(sum(attempts), 0)
    into v_reivindicados, v_distintos, v_pendentes, v_total
    from public.dialer_queue
   where campaign_id = v_campaign;

  select count(*) into v_duplicados
    from public.dialer_queue
   where campaign_id = v_campaign and attempts > 1;

  raise notice 'ETAPA_224 reivindicados=% distintos=% pendentes=% attempts_total=%',
    v_reivindicados, v_distintos, v_pendentes, v_total;

  if v_duplicados > 0 then
    raise exception 'FALHA 1: % contato(s) com attempts > 1: reivindicacao duplicada, o mesmo cliente pode receber duas ligacoes', v_duplicados;
  end if;
  if v_reivindicados <> v_distintos then
    raise exception 'FALHA 2: % linhas em dialing, % distintas', v_reivindicados, v_distintos;
  end if;
  if v_reivindicados = 0 then
    raise exception 'FALHA 3: nenhum contato reivindicado com % chamadores simultaneos', v_n;
  end if;
  if v_reivindicados > v_n then
    raise exception 'FALHA 4: % reivindicacoes para % contatos na fila', v_reivindicados, v_n;
  end if;
  if v_total <> v_reivindicados then
    raise exception 'FALHA 5: soma de attempts = % mas % linhas reivindicadas (perda de atualizacao)', v_total, v_reivindicados;
  end if;
  if v_pendentes + v_reivindicados <> v_n then
    raise exception 'FALHA 6: % pendentes + % reivindicados <> % (linha perdida)', v_pendentes, v_reivindicados, v_n;
  end if;

  -- Limpeza: o seed commitou fora desta transacao, logo o rollback nao o
  -- remove. Reabre a conexao para apagar a campanha de teste (cascade).
  perform dblink_connect('etapa224_clean', v_dsn);
  perform dblink_exec('etapa224_clean', $sql$
    delete from public.dialer_campaigns where name = 'teste concorrencia 224'
  $sql$);
  perform dblink_disconnect('etapa224_clean');

  raise notice 'ETAPA_224 OK: % chamadores simultaneos, % contatos reivindicados uma unica vez, 0 duplicados', v_n, v_reivindicados;
end $etapa224$;

rollback;
