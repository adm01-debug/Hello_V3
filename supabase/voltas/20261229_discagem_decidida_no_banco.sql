-- Volta da 20261229200000_discagem_decidida_no_banco.sql (etapa 424).
--
-- Devolve a reivindicacao de contato ao texto que estava no ar ANTES: sem a
-- consulta a `pode_discar`, sem o parametro `p_agora`. Conferido objeto por
-- objeto em 2026-12-31 contra pg_get_functiondef da producao.
--
-- A `check_calling_hours(text)` de um argumento volta identica ao texto
-- anterior; as demais funcoes criadas pela mudanca nao existiam antes e sao
-- removidas aqui. NAO remove tabela, coluna nem linha de historico.
BEGIN;

-- Reivindicacao: texto vigente antes da etapa 424.
DROP FUNCTION IF EXISTS public.claim_next_dialer_contact(uuid, timestamptz);

CREATE OR REPLACE FUNCTION public.claim_next_dialer_contact(p_campaign_id uuid)
RETURNS SETOF public.dialer_queue
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  update public.dialer_queue q
     set status = 'dialing',
         attempts = q.attempts + 1,
         last_attempt_at = now()
   where q.id = (
     select dq.id
       from public.dialer_queue dq
      where dq.campaign_id = p_campaign_id
        and dq.status = 'pending'
        and (dq.next_attempt_at is null or dq.next_attempt_at <= now())
        and auth.uid() is not null
      order by dq.priority desc, dq.created_at asc
        for update skip locked
      limit 1
   )
  returning q.*;
$function$;

-- A checagem de janela com data/hora recebidas (3 argumentos) nasceu nesta
-- mudanca; a de um argumento continua no ar, com o mesmo texto de antes.
DROP FUNCTION IF EXISTS public.check_calling_hours(text, date, time);

-- `pode_discar` e `telefone_normalizado` tambem nasceram nesta mudanca.
DROP FUNCTION IF EXISTS public.pode_discar(text, timestamptz);
DROP FUNCTION IF EXISTS public.pode_discar(text);
DROP FUNCTION IF EXISTS public.telefone_normalizado(text);

COMMIT;
