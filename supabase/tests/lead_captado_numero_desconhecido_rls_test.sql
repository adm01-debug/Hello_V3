-- E296 â€” ligacao de numero desconhecido vira `lead.captado` para o Singu.
-- Prova contra o banco:
--   1. authenticated nao chama o produtor nem le o outbox;
--   2. ligacao RECEBIDA de numero desconhecido publica `lead.captado` com o
--      payload do contrato v1 (origem 'hello', canal 'telefone', telefone so
--      digitos) e ids.lead_captado_id = id da sessao;
--   3. a mesma ligacao gravada duas vezes nao duplica (chave de negocio);
--   4. ligacao de contato CONHECIDO nao publica (nao e lead novo);
--   5. ligacao FEITA pelo Hello (outbound) nao publica;
--   6. telefone com menos de 10 digitos nao publica (contrato recusaria);
--   7. numero com DDD 55 entra inteiro, sem cortar o pais.

\set ON_ERROR_STOP on
BEGIN;

DO $lead$
DECLARE
  v_evento   record;
  v_n        integer;
  v_ids      jsonb;
  v_dados    jsonb;
  v_nome     text;
BEGIN
  -- (1) o produtor nao e do app
  IF has_function_privilege('authenticated', 'public.publica_lead_captado()', 'EXECUTE') THEN
    RAISE EXCEPTION 'E296: authenticated chama o produtor do lead';
  END IF;
  IF has_table_privilege('authenticated', 'public.outbox', 'SELECT') THEN
    RAISE EXCEPTION 'E296: authenticated le o outbox';
  END IF;

  -- Destino do Singu cadastrado para lead.captado: sem destino o barramento
  -- registra a falha 'sem_destino_ativo' e nao ha entrega para conferir.
  -- O INSERT sai no ROLLBACK, entao nada fica cadastrado.
  UPDATE public.evento_destinos
     SET tipos = (SELECT ARRAY(SELECT DISTINCT unnest(tipos || 'lead.captado'::text))), ativo = true
   WHERE nome = 'singu';

  -- (2) recebida de desconhecido publica
  INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at)
  VALUES ('e296aaaa-0000-4000-8000-000000000001', '(11) 98888-7777', 'Sonda', 'completed',
          'inbound', now() - interval '3 min');

  SELECT o.evento_id, o.tipo, o.dados, o.ids, o.chave_unica
    INTO v_evento
    FROM public.outbox o
   WHERE o.chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000001:captado';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'E296: ligacao de desconhecido nao publicou lead.captado';
  END IF;
  IF v_evento.tipo <> 'lead.captado' THEN
    RAISE EXCEPTION 'E296: publicou % em vez de lead.captado', v_evento.tipo;
  END IF;

  v_dados := v_evento.dados;
  v_ids   := v_evento.ids;
  IF v_dados ->> 'origem_sistema' <> 'hello' THEN
    RAISE EXCEPTION 'E296: origem_sistema = %', v_dados ->> 'origem_sistema';
  END IF;
  IF v_dados ->> 'canal' <> 'telefone' THEN
    RAISE EXCEPTION 'E296: canal = %', v_dados ->> 'canal';
  END IF;
  IF v_dados ->> 'telefone' <> '11988887777' THEN
    RAISE EXCEPTION 'E296: telefone = % (esperado so digitos)', v_dados ->> 'telefone';
  END IF;
  IF v_ids ->> 'lead_captado_id' <> 'e296aaaa-0000-4000-8000-000000000001' THEN
    RAISE EXCEPTION 'E296: lead_captado_id = %', v_ids ->> 'lead_captado_id';
  END IF;
  -- consentimento inventado jamais
  IF v_dados ? 'aceita_contato' THEN
    RAISE EXCEPTION 'E296: publicou aceita_contato sem ter perguntado nada';
  END IF;

  -- (3) reenviar o mesmo fato nao duplica
  UPDATE public.call_sessions SET status = 'completed'
   WHERE id = 'e296aaaa-0000-4000-8000-000000000001';
  SELECT count(*) INTO v_n FROM public.outbox
   WHERE chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000001:captado';
  IF v_n <> 1 THEN
    RAISE EXCEPTION 'E296: duplicou o lead (% linhas)', v_n;
  END IF;

  -- (4) contato conhecido nao e lead novo
  INSERT INTO public.call_sessions (id, caller_phone, contact_id, agent_name, status, direction, started_at)
  SELECT 'e296aaaa-0000-4000-8000-000000000002', '(11) 97777-6666', c.id, 'Sonda', 'completed',
         'inbound', now() - interval '4 min'
    FROM public.contacts c LIMIT 1;
  IF EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000002:captado') THEN
    RAISE EXCEPTION 'E296: contato conhecido virou lead';
  END IF;

  -- (5) ligacao feita nao e captacao
  INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at)
  VALUES ('e296aaaa-0000-4000-8000-000000000003', '(11) 96666-5555', 'Sonda', 'completed',
          'outbound', now() - interval '5 min');
  IF EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000003:captado') THEN
    RAISE EXCEPTION 'E296: ligacao feita virou lead';
  END IF;

  -- (6) numero curto nao passa no contrato
  INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at)
  VALUES ('e296aaaa-0000-4000-8000-000000000004', '123456', 'Sonda', 'completed',
          'inbound', now() - interval '6 min');
  IF EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000004:captado') THEN
    RAISE EXCEPTION 'E296: numero curto virou lead';
  END IF;

  -- (7) DDD 55 entra inteiro
  INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at)
  VALUES ('e296aaaa-0000-4000-8000-000000000005', '+55 55 99999-1234', 'Sonda', 'completed',
          'inbound', now() - interval '7 min');
  SELECT dados ->> 'telefone' INTO v_dados
    FROM public.outbox WHERE chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000005:captado';
  IF v_dados IS NULL OR v_dados <> '5555999991234' THEN
    RAISE EXCEPTION 'E296: telefone com DDD 55 = %', coalesce(v_dados, 'nada');
  END IF;

  -- (8) Destino singu assina lead.captado: sem isso o evento cai em
  --     `sem_destino_ativo` mesmo com o HMAC ligado no Vault.
  IF NOT EXISTS (
    SELECT 1 FROM public.evento_destinos
     WHERE nome = 'singu' AND 'lead.captado' = ANY (tipos)
  ) THEN
    RAISE EXCEPTION 'E296: destino singu nao assina lead.captado';
  END IF;

  -- (9) Nome que o discador mostrou vai no evento; sem nome, a chave nao aparece.
  INSERT INTO public.call_sessions (id, caller_phone, caller_name, agent_name, status, direction, started_at)
  VALUES ('e296aaaa-0000-4000-8000-000000000006', '(11) 98888-7777', '  Maria Souza ',
          'Sonda', 'completed', 'inbound', now() - interval '8 min');
  SELECT dados ->> 'nome' INTO v_nome
    FROM public.outbox WHERE chave_unica = 'lead:e296aaaa-0000-4000-8000-000000000006:captado';
  IF v_nome IS DISTINCT FROM 'Maria Souza' THEN
    RAISE EXCEPTION 'E296: nome do chamador = %', coalesce(v_nome, 'nada');
  END IF;

  -- (10) Barramento QUEBRADO de proposito: a ligacao continua sendo gravada.
  --      Era o defeito da #1014: sem o begin/exception, a falha em
  --      eventos_publicar derrubava o INSERT em call_sessions e a ligacao
  --      se perdia. Quebramos pela outbox: um gatilho recusa a escrita nela.
  CREATE OR REPLACE FUNCTION public.e296_recusa_outbox() RETURNS trigger
    LANGUAGE plpgsql AS $e296$
  BEGIN
    IF new.tipo = 'lead.captado' THEN
      RAISE EXCEPTION 'barramento fora do ar (teste E296)' USING ERRCODE = '08006';
    END IF;
    RETURN new;
  END;
  $e296$;
  CREATE TRIGGER e296_recusa BEFORE INSERT ON public.outbox
    FOR EACH ROW EXECUTE FUNCTION public.e296_recusa_outbox();

  BEGIN
    INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at)
    VALUES ('e296aaaa-0000-4000-8000-000000000007', '(11) 95555-4444', 'Sonda', 'ringing',
            'inbound', now() - interval '9 min');
  EXCEPTION WHEN others THEN
    RAISE EXCEPTION 'E296: publicacao quebrada derrubou a ligacao: %', SQLERRM;
  END;

  DROP TRIGGER e296_recusa ON public.outbox;
  DROP FUNCTION public.e296_recusa_outbox();

  IF NOT EXISTS (SELECT 1 FROM public.call_sessions WHERE id = 'e296aaaa-0000-4000-8000-000000000007') THEN
    RAISE EXCEPTION 'E296: a ligacao nao foi gravada quando a publicacao falhou';
  END IF;

  -- A falha precisa ficar registrada, nao sumir calada.
  IF NOT EXISTS (
    SELECT 1 FROM public.evento_publicacao_falha
     WHERE tipo = 'lead.captado'
       AND chave_negocio = 'lead:e296aaaa-0000-4000-8000-000000000007:captado'
       AND motivo = 'gatilho_falhou'
  ) THEN
    RAISE EXCEPTION 'E296: a falha da publicacao nao foi registrada em evento_publicacao_falha';
  END IF;

  RAISE NOTICE 'E296 OK: lead.captado publicado so para recebida de desconhecido, sem duplicar.';
END
$lead$;

ROLLBACK;