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

do $$
declare
  v_campaign uuid;
  v_uid uuid;
  v_n int := 8;
  v_total int;
  v_reivindicados int;
  v_distintos int;
  v_duplicados int;
  v_pendentes int;
  v_dsn text;
begin
  if not exists (select 1 from pg_extension where extname = 'dblink') then
    raise exception 'FALHA 0: dblink nao instalado: sem conexao paralela o teste nao prova atomicidade';
  end if;

  v_uid := gen_random_uuid();
  perform set_config('request.jwt.claims', json_build_object('sub', v_uid)::text, true);

  insert into public.dialer_campaigns (id, name, status)
  values (gen_random_uuid(), 'teste concorrencia 224', 'running')
  returning id into v_campaign;

  insert into public.dialer_queue (campaign_id, phone, status, priority, next_attempt_at)
  select v_campaign, '551190000' || lpad(g::text, 4, '0'), 'pending', 0, now() - interval '1 minute'
    from generate_series(1, v_n) g;

  raise notice 'ETAPA_224 fila=% campanha=%', v_n, v_campaign;

  -- DSN do vault (ja mantido pelo trigger enforce_optimistic_lock): conexao
  -- autenticada sem senha no codigo. O dblink abre uma conexao de verdade.
  select decrypted_secret into v_dsn
    from vault.decrypted_secrets where name = 'optimistic_lock_dblink_dsn' limit 1;
  if v_dsn is null or v_dsn = '' then
    raise exception 'FALHA 0: DSN de dblink ausente no vault: sem conexao paralela o teste nao prova atomicidade';
  end if;

  for i in 1..v_n loop
    perform dblink_connect('etapa224_' || i, v_dsn);
    perform dblink_exec('etapa224_' || i,
      format('set request.jwt.claims = %L', json_build_object('sub', v_uid)::text));
  end loop;

  -- Dispara TODAS antes de esperar: concorrencia de verdade.
  for i in 1..v_n loop
    perform dblink_send_query('etapa224_' || i,
      format('select count(*) from public.claim_next_dialer_contact(%L)', v_campaign));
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

  raise notice 'ETAPA_224 OK: % chamadores simultaneos, % contatos reivindicados uma unica vez, 0 duplicados', v_n, v_reivindicados;
end $$;

rollback;