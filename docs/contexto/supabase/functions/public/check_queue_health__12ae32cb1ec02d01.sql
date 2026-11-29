CREATE OR REPLACE FUNCTION public.check_queue_health()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_row record;
  v_admin record;
  v_filas integer := 0;
  v_alertas integer := 0;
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
        AND created_at > now() + interval '1 second'
    );

    v_detalhe := CASE v_row.estado
      WHEN 'falhas_demais' THEN
        v_row.falhas || ' itens falharam de vez (tentativa maxima ' || v_row.tentativas_max || ').'
      WHEN 'enchendo' THEN
        v_row.pendentes || ' pendentes; o item mais antigo espera ha ' || v_row.mais_antigo_horas || 'h.'
      WHEN 'travada' THEN
        'O item mais antigo esta parado ha ' || v_row.mais_antigo_horas || ' horas — o processador pode ter parado.'
      ELSE 'Estado inesperado: ' || v_row.estado END;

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
  END LOOP;

  RETURN jsonb_build_object(
    'filas_com_problema', v_filas,
    'notificacoes_criadas', v_alertas,
    'verificado_em', now()
  );
END;
$function$
