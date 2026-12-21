-- Barramento de eventos (kit promo-tarefas 0.19.22) — sonda da fila de saida.
-- Prova contra o banco:
--   1. anon/authenticated nao leem nem escrevem nenhuma das 5 tabelas do kit;
--   2. RLS esta ligada nas 5;
--   3. authenticated nao chama eventos_publicar nem o produtor da ligacao;
--   4. a ligacao de deep link que termina publica `ligacao.registrada` com o
--      payload do contrato v1 e gera a entrega para o destino;
--   5. o mesmo fechamento publicado duas vezes nao duplica (chave de negocio);
--   6. ligacao sem deep link publica com origem 'hello'; ramal e sessao de teste nao;
--   7. sem destino cadastrado o evento nao se perde: fica em
--      evento_publicacao_falha com motivo 'sem_destino'.

\set ON_ERROR_STOP on
BEGIN;

DO $barramento$
DECLARE
  v_t        text;
  v_evento   record;
  v_linhas   integer;
  v_falha    record;
BEGIN
  -- (1) e (2): permissao e RLS antes de tudo
  FOREACH v_t IN ARRAY ARRAY['evento_destinos','outbox','outbox_entregas','evento_inbox','evento_publicacao_falha'] LOOP
    IF has_table_privilege('anon', 'public.' || v_t, 'SELECT') THEN
      RAISE EXCEPTION 'BARRAMENTO: anon le public.%', v_t;
    END IF;
    IF has_table_privilege('authenticated', 'public.' || v_t, 'SELECT') THEN
      RAISE EXCEPTION 'BARRAMENTO: authenticated le public.%', v_t;
    END IF;
    IF has_table_privilege('authenticated', 'public.' || v_t, 'INSERT') THEN
      RAISE EXCEPTION 'BARRAMENTO: authenticated escreve em public.%', v_t;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                    WHERE n.nspname = 'public' AND c.relname = v_t AND c.relrowsecurity) THEN
      RAISE EXCEPTION 'BARRAMENTO: RLS desligada em public.%', v_t;
    END IF;
  END LOOP;

  -- (3) os RPCs da fila nao sao do app
  IF has_function_privilege('authenticated', 'public.eventos_publicar(text,text,jsonb,jsonb,text,int)', 'EXECUTE') THEN
    RAISE EXCEPTION 'BARRAMENTO: authenticated publica evento direto';
  END IF;
  IF has_function_privilege('authenticated', 'public.publica_ligacao_registrada()', 'EXECUTE') THEN
    RAISE EXCEPTION 'BARRAMENTO: authenticated chama o produtor da ligacao';
  END IF;

  -- (7) sem destino: o evento e registrado como falha, nao sumido.
  -- Destinos reais de ligacao (ex.: champions) ficam inativos so dentro desta
  -- transacao, que termina em ROLLBACK: a sonda precisa partir de "nenhum destino".
  UPDATE public.evento_destinos SET ativo = false
   WHERE 'ligacao.registrada' = ANY (tipos) OR '*' = ANY (tipos);

  INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at, origem_sistema, origem_ref)
  VALUES ('aaaaaaa1-0000-4000-8000-000000000001', '(11) 99999-8888', 'Sonda', 'active', 'outbound',
          now() - interval '2 min', 'singu', 'contato-sonda-1');
  UPDATE public.call_sessions SET status = 'completed', ended_at = now(), duration_seconds = 97
   WHERE id = 'aaaaaaa1-0000-4000-8000-000000000001';

  SELECT * INTO v_falha FROM public.evento_publicacao_falha
   WHERE chave_negocio = 'ligacao:aaaaaaa1-0000-4000-8000-000000000001';
  IF v_falha IS NULL THEN
    RAISE EXCEPTION 'BARRAMENTO: ligacao sem destino nao deixou rastro em evento_publicacao_falha';
  END IF;
  IF v_falha.motivo <> 'sem_destino' THEN
    RAISE EXCEPTION 'BARRAMENTO: motivo inesperado na falha: %', v_falha.motivo;
  END IF;
  IF v_falha.dados->>'telefone' <> '11999998888' THEN
    RAISE EXCEPTION 'BARRAMENTO: telefone nao foi normalizado para digitos: %', v_falha.dados->>'telefone';
  END IF;

  -- (4) com destino: publica e gera entrega
  INSERT INTO public.evento_destinos (nome, url, tipos, segredo_env)
  VALUES ('sonda-barramento', 'https://sonda.invalid/functions/v1/eventos-inbox',
          ARRAY['ligacao.registrada'], 'PROMO_EVENTOS_SONDA');

  INSERT INTO public.call_sessions (id, caller_phone, agent_name, status, direction, started_at, origem_sistema, origem_ref)
  VALUES ('aaaaaaa1-0000-4000-8000-000000000002', '5511977776666', 'Sonda', 'active', 'inbound',
          now() - interval '1 min', 'supply', 'OS-4412');
  UPDATE public.call_sessions SET status = 'missed', ended_at = now(), duration_seconds = 0
   WHERE id = 'aaaaaaa1-0000-4000-8000-000000000002';

  SELECT * INTO v_evento FROM public.outbox
   WHERE chave_unica = 'ligacao:aaaaaaa1-0000-4000-8000-000000000002';
  IF v_evento IS NULL THEN
    RAISE EXCEPTION 'BARRAMENTO: ligacao de deep link nao publicou na outbox';
  END IF;
  IF v_evento.tipo <> 'ligacao.registrada' OR v_evento.versao <> 1 OR v_evento.origem <> 'hello' THEN
    RAISE EXCEPTION 'BARRAMENTO: envelope errado: % v% de %', v_evento.tipo, v_evento.versao, v_evento.origem;
  END IF;
  -- payload conforme contratos/eventos/ligacao.registrada/v1.json
  IF v_evento.dados->>'origem_sistema' <> 'supply'
     OR v_evento.dados->>'status' <> 'missed'
     OR v_evento.dados->>'telefone' <> '5511977776666'
     OR v_evento.dados->>'direcao' <> 'inbound' THEN
    RAISE EXCEPTION 'BARRAMENTO: dados fora do contrato: %', v_evento.dados;
  END IF;
  IF v_evento.ids->>'hello_call_session_id' <> 'aaaaaaa1-0000-4000-8000-000000000002'
     OR v_evento.ids->>'origem_registro_id' <> 'OS-4412' THEN
    RAISE EXCEPTION 'BARRAMENTO: ids fora do contrato: %', v_evento.ids;
  END IF;

  SELECT count(*) INTO v_linhas FROM public.outbox_entregas
   WHERE evento_id = v_evento.evento_id AND destino = 'sonda-barramento' AND status = 'pendente';
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'BARRAMENTO: esperava 1 entrega pendente, achei %', v_linhas;
  END IF;

  -- (5) idempotencia: republicar o mesmo fechamento nao duplica
  UPDATE public.call_sessions SET status = 'missed' WHERE id = 'aaaaaaa1-0000-4000-8000-000000000002';
  SELECT count(*) INTO v_linhas FROM public.outbox
   WHERE chave_unica = 'ligacao:aaaaaaa1-0000-4000-8000-000000000002';
  IF v_linhas <> 1 THEN
    RAISE EXCEPTION 'BARRAMENTO: chave de negocio nao segurou a duplicata: % linhas', v_linhas;
  END IF;

  -- (6) ligacao sem deep link tambem publica, com origem 'hello': recebida e perdida.
  -- A sonda roda em producao antes de a migration 20261221201000 ser aplicada (migrations.yml em
  -- pull_request); sem o destino que ela cadastra, esta parte ainda nao tem o que provar.
  IF NOT EXISTS (SELECT 1 FROM public.evento_destinos WHERE nome = 'singu') THEN
    RAISE NOTICE 'BARRAMENTO: ok ate (5); (6) pulada, 20261221201000 ainda nao aplicada';
    RETURN;
  END IF;
  INSERT INTO public.call_sessions (id, caller_phone, status, direction, started_at)
  VALUES ('aaaaaaa1-0000-4000-8000-000000000003', '5511966665555', 'missed', 'inbound', now());
  SELECT * INTO v_evento FROM public.outbox
   WHERE chave_unica = 'ligacao:aaaaaaa1-0000-4000-8000-000000000003';
  IF v_evento IS NULL THEN
    RAISE EXCEPTION 'BARRAMENTO: chamada perdida sem deep link nao publicou';
  END IF;
  IF v_evento.dados->>'origem_sistema' <> 'hello' OR v_evento.dados->>'status' <> 'missed'
     OR v_evento.dados->>'direcao' <> 'inbound' OR v_evento.ids ? 'origem_registro_id' THEN
    RAISE EXCEPTION 'BARRAMENTO: chamada perdida fora do contrato: % %', v_evento.ids, v_evento.dados;
  END IF;

  -- (6b) ramal e botao de alerta de teste nao publicam
  INSERT INTO public.call_sessions (id, caller_phone, status, direction, started_at) VALUES
    ('aaaaaaa1-0000-4000-8000-000000000004', '2001', 'completed', 'outbound', now()),
    ('aaaaaaa1-0000-4000-8000-000000000005', '+55 11 99999-9999', 'completed', 'outbound', now());
  SELECT count(*) INTO v_linhas FROM public.outbox;
  IF v_linhas <> 2 THEN
    RAISE EXCEPTION 'BARRAMENTO: ramal ou sessao de teste publicou evento (outbox com % linhas)', v_linhas;
  END IF;

  RAISE NOTICE 'BARRAMENTO: ok (RLS, grants, produtor, contrato, idempotencia, sem_destino)';
END
$barramento$;

ROLLBACK;
