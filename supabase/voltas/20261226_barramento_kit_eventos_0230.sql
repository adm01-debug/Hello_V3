-- Volta da 20261226220000_barramento_kit_eventos_0230.sql (barramento na 0.23.0 do kit).
--
-- O que o kit 0.23.0 ACRESCENTA: coluna evento_inbox.motivo, visao
-- evento_inbox_sem_tratador, funcoes eventos_reprocessar_sem_tratador /
-- eventos_rota_testar / eventos_reprocessar_entrada, gatilho
-- trg_evento_inbox_processar, tabelas evento_inbox_erros e contratos_produzidos,
-- e a prova final do arquivo.
--
-- O que esta volta desfaz: so esses objetos novos. O que ela NAO faz, de proposito:
--   - nao dropa tabela (regra do dono: nenhuma tabela e apagada);
--   - nao apaga linha nenhuma de evento_inbox_erros / contratos_produzidos;
--   - nao remove a coluna evento_inbox.motivo (nenhuma coluna e removida);
--   - nao mexe em RLS nem em grant: desligar protecao seria piorar;
--   - nao troca assinatura de eventos_publicar / eventos_receber: as duas
--     versoes convivem, o codigo antigo continua chamando as que conhece.
-- O resultado e o banco anterior a mudanca para efeito de uso, com o historico novo
-- preservado para conferencia.

BEGIN;

DROP TRIGGER IF EXISTS trg_evento_inbox_processar ON public.evento_inbox;
DROP VIEW  IF EXISTS public.evento_inbox_sem_tratador;
DROP FUNCTION IF EXISTS public.eventos_reprocessar_sem_tratador(text, timestamptz, integer);
DROP FUNCTION IF EXISTS public.eventos_rota_testar(text, text);
DROP FUNCTION IF EXISTS public.eventos_reprocessar_entrada(uuid);

COMMIT;