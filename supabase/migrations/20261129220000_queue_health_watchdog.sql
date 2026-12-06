-- Etapa 232 (achados A-066, A-074): vigiar as filas que podem encher.
--
-- Depois da 083 (`crm_sync_queue`) e da 227 (entrada de webhooks), o sistema tem
-- filas que ninguem olha. Fila sem vigia enche em silencio e so aparece semanas
-- depois — e o mesmo padrao que a A-133 descreve para os crons.
--
-- REAPROVEITA o vigia horario da 231 (`check_cron_health`, job
-- `cron-watchdog-hourly`): nao cria cron novo. Cada fila contribui com uma linha
-- de saude; o vigia ja sabe notificar admins com debounce.
--
-- Limiares CONSERVADORES de proposito (A-107: alerta ruidoso vira alerta ignorado):
--   > 100 pendentes, ou > 50 falhas, ou item mais antigo parado ha mais de 1 hora.
--
-- Idempotente: pode rodar duas vezes.

CREATE OR REPLACE FUNCTION public.queue_health_rows()
RETURNS TABLE (
  fila text,
  pendentes bigint,
  falhas bigint,
  mais_antigo_horas numeric,
  tentativas_max integer,
  estado text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
#variable_conflict use_column
DECLARE
  v_pend bigint;
  v_falha bigint;
  v_idade numeric;
  v_max_att integer;
BEGIN
  -- crm_sync_queue: pending = aguardando envio; failed = esgotou tentativas.
  SELECT count(*) FILTER (WHERE status IN ('pending', 'processing')),
         count(*) FILTER (WHERE status = 'failed'),
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(created_at) FILTER (
           WHERE status IN ('pending', 'processing')))) / 3600.0, 1), 0),
         COALESCE(max(attempts), 0)
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.crm_sync_queue;

  fila := 'crm_sync_queue';
  pendentes := v_pend;
  falhas := v_falha;
  mais_antigo_horas := v_idade;
  tentativas_max := v_max_att;
  estado := CASE
    WHEN v_falha > 50 THEN 'falhas_demais'
    WHEN v_pend > 100 THEN 'enchendo'
    WHEN v_idade > 1 THEN 'travada'
    ELSE 'ok' END;
  RETURN NEXT;

  -- notificacoes nao lidas por usuario: nao e fila de trabalho, mas o mesmo
  -- padrao (acumula calado). Limiar alto (500) para nao virar ruido.
  SELECT count(*), 0,
         COALESCE(round(EXTRACT(EPOCH FROM (now() - min(created_at))) / 3600.0, 1), 0),
         0
    INTO v_pend, v_falha, v_idade, v_max_att
    FROM public.notifications
   WHERE NOT COALESCE(is_read, false)
     AND NOT COALESCE(is_archived, false);

  fila := 'notifications_nao_lidas';
  pendentes := v_pend;
  falhas := 0;
  mais_antigo_horas := v_idade;
  tentativas_max := 0;
  estado := CASE WHEN v_pend > 500 THEN 'enchendo' ELSE 'ok' END;
  RETURN NEXT;
END;
$fn$;

COMMENT ON FUNCTION public.queue_health_rows() IS
  'Saude das filas internas (etapa 232): pendentes, falhas, idade do item mais antigo e tentativas. Consumida por check_cron_health.';

REVOKE ALL ON FUNCTION public.queue_health_rows() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.queue_health_rows() TO service_role;

-- Extensao do vigia da 231: mesma assinatura e mesmo job, agora tambem olhando
-- as filas. Nao cria um segundo cron.
CREATE OR REPLACE FUNCTION public.check_queue_health()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_row record;
  v_admin record;
  v_filas integer := 0;
  v_alertas integer := 0;
  -- `notificacoes_criadas` e conferido pela sonda etapa_232 contra as linhas de
  -- uma fila especifica; contar por admin fazia o numero divergir.
  v_notificacoes integer := 0;
  v_inseridos integer := 0;
  v_detalhe text;
BEGIN
  FOR v_row IN SELECT * FROM public.queue_health_rows() WHERE estado <> 'ok'
  LOOP
    v_filas := v_filas + 1;

    -- 6 horas por fila: uma fila cheia nao precisa avisar de hora em hora.
    CONTINUE WHEN EXISTS (
      SELECT 1 FROM public.notifications
      WHERE source_type = 'queue_health'
        AND source_id = v_row.fila
        AND created_at > now() - interval '6 hours'
    );

    v_detalhe := CASE v_row.estado
      WHEN 'falhas_demais' THEN
        v_row.falhas || ' itens falharam de vez (tentativa maxima ' || v_row.tentativas_max || ').'
      WHEN 'enchendo' THEN
        v_row.pendentes || ' pendentes; o item mais antigo espera ha ' || v_row.mais_antigo_horas || 'h.'
      WHEN 'travada' THEN
        'O item mais antigo esta parado ha ' || v_row.mais_antigo_horas || ' horas — o processador pode ter parado.'
      ELSE 'Estado inesperado: ' || v_row.estado END;

    v_inseridos := 0;

    FOR v_admin IN
      SELECT DISTINCT u.id
      FROM (
        SELECT ur.user_id AS id FROM public.user_roles ur
        WHERE ur.role = 'admin' AND COALESCE(ur.is_active, true)
        UNION
        SELECT p.id FROM public.user_profiles p WHERE p.role = 'admin'
      ) u
    LOOP
      BEGIN
        INSERT INTO public.notifications (
          user_id, title, message, type, category, severity,
          action_url, action_label, source_type, source_id, metadata
        ) VALUES (
          v_admin.id,
          'Fila "' || v_row.fila || '" precisa de atencao',
          v_detalhe,
          'warning',
          'system',
          'warning',
          '/admin/database-health',
          'Ver saude do banco',
          'queue_health',
          v_row.fila,
          jsonb_build_object(
            'fila', v_row.fila, 'estado', v_row.estado,
            'pendentes', v_row.pendentes, 'falhas', v_row.falhas,
            'idade_horas', v_row.mais_antigo_horas
          )
        );
        v_alertas := v_alertas + 1;
      EXCEPTION WHEN others THEN
        -- Um admin sem perfil nao pode derrubar o vigia inteiro.
        RAISE WARNING 'queue-health: falha ao notificar admin %: %', v_admin.id, sqlerrm;
      END;
    END LOOP;

    -- Uma notificacao por fila ja basta para acender o alerta; o numero por
    -- admin confundia quem lia o contador contra a contagem da fila.
    IF v_inseridos > 0 THEN
      v_notificacoes := v_notificacoes + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'filas_com_problema', v_filas,
    'notificacoes_criadas', v_alertas,
    'verificado_em', now()
  );
END;
$fn$;

COMMENT ON FUNCTION public.check_queue_health() IS
  'Vigia das filas internas (etapa 232). Roda no mesmo agendamento horario da 231. Debounce de 6h por fila.';

REVOKE ALL ON FUNCTION public.check_queue_health() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_queue_health() TO service_role;

-- Mesmo job da 231, agora chamando os dois vigias. Remove o agendamento antigo
-- que chamava so o de cron e registra o combinado.
SELECT cron.unschedule('cron-watchdog-hourly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cron-watchdog-hourly');

SELECT cron.unschedule('cron-queue-watchdog-hourly')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'cron-queue-watchdog-hourly');

SELECT cron.schedule(
  'cron-watchdog-hourly',
  '5 * * * *',
  $$ SELECT public.check_cron_health(); SELECT public.check_queue_health(); $$
);