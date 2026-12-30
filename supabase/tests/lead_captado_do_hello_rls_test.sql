-- E296 — ligacao de numero desconhecido vira `lead.captado` para o Singu.
-- Prova contra o banco:
--   1. ligacao de entrada sem contato publica `lead.captado` v1, com os campos
--      que o contrato do Singu exige (ids.lead_captado_id, captado_em em UTC,
--      origem_sistema, canal, telefone so digitos);
--   2. o destino `singu` assina o tipo novo;
--   3. o mesmo id nao publica duas vezes (chave de negocio);
--   4. ligacao de saida nao publica;
--   5. ligacao de entrada que ja tem contact_id nao publica;
--   6. numero com menos de 10 digitos nao publica;
--   7. authenticated nao executa o produtor;
--   8. sem destino ativo o evento nao se perde: fica em evento_publicacao_falha.

\set ON_ERROR_STOP on
BEGIN;

DO $lead$
DECLARE
  v_evento record;
  v_linhas integer;
  v_falha  record;
BEGIN
  -- (7) o produtor nao e do app
  IF has_function_privilege('authenticated', 'public.publica_lead_captado()', 'EXECUTE') THEN
    RAISE EXCEPTION 'LEAD: authenticated chama o produtor do lead';
  END IF;
  IF has_function_privilege('anon', 'public.publica_lead_captado()', 'EXECUTE') THEN
    RAISE EXCEPTION 'LEAD: anon chama o produtor do lead';
  END IF;

  -- (2) o destino singu assina o tipo
  -- Banco sem o destino (recriar, banco de ensaio): a sonda cadastra a mesma
  -- linha da 20261221201000 dentro da transacao e o ROLLBACK desfaz.
  INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env, nome_chave, ativo)
  VALUES ('singu', 'https://pgxfvjmuubtbowutlide.supabase.co/functions/v1/eventos-inbox',
          ARRAY['ligacao.registrada'], 'PROMO_EVENTOS_HMAC_SINGU', 'ativa', false)
  ON CONFLICT (nome) DO NOTHING;

  IF NOT EXISTS (SELECT 1 FROM public.evento_destinos
                  WHERE nome = 'singu' AND 'lead.captado' = ANY (tipos)) THEN
    RAISE EXCEPTION 'LEAD: destino singu nao assina lead.captado';
  END IF;

  -- (8) sem destino ativo, o rastro fica em evento_publicacao_falha
  UPDATE public.evento_destinos SET ativo = false WHERE '*' = ANY (tipos);
  UPDATE public.evento_destinos SET ativo = false WHERE 'lead.captado' = ANY (tipos);

  INSERT INTO public.call_sessions (id, caller_phone, caller_name, status, direction, started_at)
  VALUES ('bbbbbbb2-0000-4000-8000-000000000001', '5511955554444', 'Sonda Lead', 'completed', 'inbound', now());
  SELECT * INTO v_falha FROM public.evento_publicacao_falha
   WHERE chave_negocio = 'lead:bbbbbbb2-0000-4000-8000-000000000001:captado';
  IF v_falha IS NULL OR v_falha.motivo <> 'sem_destino' THEN
    RAISE EXCEPTION 'LEAD: ligacao sem destino nao deixou rastro (motivo %)', coalesce(v_falha.motivo, '(sem linha)');
  END IF;
  IF v_falha.dados->>'telefone' <> '5511955554444' THEN
    RAISE EXCEPTION 'LEAD: telefone nao normalizado: %', v_falha.dados->>'telefone';
  END IF;

  -- (1) com destino ativo: publica e gera entrega
  UPDATE public.evento_destinos SET ativo = true WHERE nome = 'singu';

  INSERT INTO public.call_sessions (id, caller_phone, caller_name, status, direction, started_at)
  VALUES ('bbbbbbb2-0000-4000-8000-000000000002', '+55 (11) 94444-3333', 'Fulano Novo', 'missed', 'inbound', now());

  SELECT * INTO v_evento FROM public.outbox
   WHERE chave_unica = 'lead:bbbbbbb2-0000-4000-8000-000000000002:captado';
  IF v_evento IS NULL THEN
    RAISE EXCEPTION 'LEAD: ligacao de entrada sem contato nao publicou lead.captado';
  END IF;
  IF v_evento.tipo <> 'lead.captado' OR v_evento.versao <> 1 OR v_evento.origem <> 'hello' THEN
    RAISE EXCEPTION 'LEAD: envelope errado: % v% de %', v_evento.tipo, v_evento.versao, v_evento.origem;
  END IF;
  IF v_evento.ids->>'lead_captado_id' <> 'bbbbbbb2-0000-4000-8000-000000000002'
     OR v_evento.ids->>'hello_call_session_id' <> 'bbbbbbb2-0000-4000-8000-000000000002' THEN
    RAISE EXCEPTION 'LEAD: ids fora do contrato: %', v_evento.ids;
  END IF;
  IF v_evento.dados->>'origem_sistema' <> 'hello' OR v_evento.dados->>'canal' <> 'telefone' THEN
    RAISE EXCEPTION 'LEAD: origem/canal fora do contrato: %', v_evento.dados;
  END IF;
  IF v_evento.dados->>'telefone' <> '5511944443333' THEN
    RAISE EXCEPTION 'LEAD: telefone fora do contrato: %', v_evento.dados->>'telefone';
  END IF;
  IF v_evento.dados->>'nome' <> 'Fulano Novo' THEN
    RAISE EXCEPTION 'LEAD: nome se perdeu: %', v_evento.dados->>'nome';
  END IF;
  IF (v_evento.dados->>'captado_em') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$' THEN
    RAISE EXCEPTION 'LEAD: captado_em fora do formato UTC: %', v_evento.dados->>'captado_em';
  END IF;
  IF v_evento.dados ? 'empresa' OR v_evento.dados ? 'cnpj' THEN
    RAISE EXCEPTION 'LEAD: mandou campo que o contrato nao pede: %', v_evento.dados;
  END IF;

  SELECT count(*) INTO v_linhas FROM public.outbox_entregas
   WHERE evento_id = v_evento.evento_id AND destino = 'singu' AND status = 'pendente';
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'LEAD: esperava 1 entrega pendente para o singu, achei %', v_linhas;
  END IF;

  -- (3) idempotencia por chave de negocio
  UPDATE public.call_sessions SET status = 'missed' WHERE id = 'bbbbbbb2-0000-4000-8000-000000000002';
  SELECT count(*) INTO v_linhas FROM public.outbox
   WHERE chave_unica = 'lead:bbbbbbb2-0000-4000-8000-000000000002:captado';
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'LEAD: duplicou o mesmo lead: % linhas', v_linhas;
  END IF;

  -- (4) ligacao de saida nao publica
  INSERT INTO public.call_sessions (id, caller_phone, status, direction, started_at)
  VALUES ('bbbbbbb2-0000-4000-8000-000000000003', '5511933332222', 'completed', 'outbound', now());
  IF EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica like 'lead:bbbbbbb2-0000-4000-8000-000000000003%') THEN
    RAISE EXCEPTION 'LEAD: ligacao de saida virou lead';
  END IF;

  -- (5) pessoa ja conhecida nao vira lead
  INSERT INTO public.contacts (id, name, phone)
  VALUES ('bbbbbbb2-c000-4000-8000-000000000001', 'Ja Conhecido', '5511922221111');
  INSERT INTO public.call_sessions (id, caller_phone, status, direction, started_at, contact_id)
  VALUES ('bbbbbbb2-0000-4000-8000-000000000004', '5511922221111', 'completed', 'inbound', now(),
          'bbbbbbb2-c000-4000-8000-000000000001');
  IF EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica like 'lead:bbbbbbb2-0000-4000-8000-000000000004%') THEN
    RAISE EXCEPTION 'LEAD: contato conhecido virou lead novo';
  END IF;

  -- (6) numero incompleto nao publica
  INSERT INTO public.call_sessions (id, caller_phone, status, direction, started_at)
  VALUES ('bbbbbbb2-0000-4000-8000-000000000005', '2001', 'missed', 'inbound', now());
  IF EXISTS (SELECT 1 FROM public.outbox WHERE chave_unica like 'lead:bbbbbbb2-0000-4000-8000-000000000005%') THEN
    RAISE EXCEPTION 'LEAD: ramal incompleto virou lead';
  END IF;

  -- (9) publicacao quebrada de proposito: a LIGACAO grava de qualquer jeito.
  -- Este e o ponto que o coordenador cobrou: aviso ao Singu nao pode derrubar
  -- o INSERT em call_sessions. Quebra a funcao real por dentro desta transacao.
  ALTER FUNCTION public.eventos_publicar(text, text, jsonb, jsonb, text, integer)
    RENAME TO eventos_publicar_intacto;
  CREATE FUNCTION public.eventos_publicar(text, text, jsonb, jsonb, text, integer)
  RETURNS void LANGUAGE plpgsql AS 'BEGIN RAISE EXCEPTION ''outbox fora do ar (teste)''; END';

  INSERT INTO public.call_sessions (id, caller_phone, status, direction, started_at)
  VALUES ('bbbbbbb2-0000-4000-8000-000000000009', '5511944443333', 'completed', 'inbound', now());
  IF NOT EXISTS (SELECT 1 FROM public.call_sessions
                  WHERE id = 'bbbbbbb2-0000-4000-8000-000000000009') THEN
    RAISE EXCEPTION 'LEAD: publicacao quebrada derrubou a ligacao (perda de chamada)';
  END IF;
  SELECT count(*) INTO v_linhas FROM public.evento_publicacao_falha
   WHERE chave_negocio = 'lead:bbbbbbb2-0000-4000-8000-000000000009:captado';
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'LEAD: falha do gatilho nao foi registrada (% linhas)', v_linhas;
  END IF;

  DROP FUNCTION public.eventos_publicar(text, text, jsonb, jsonb, text, integer);
  ALTER FUNCTION public.eventos_publicar_intacto(text, text, jsonb, jsonb, text, integer)
    RENAME TO eventos_publicar;

  RAISE NOTICE 'LEAD: ok (contrato, destino, idempotencia, saida, conhecido, curto, permissao, sem_destino, publicacao_quebrada)';
END
$lead$;

ROLLBACK;
