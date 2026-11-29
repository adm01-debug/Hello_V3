CREATE OR REPLACE FUNCTION public.webhook_inbox_receive(p_provider text, p_event_id text, p_event_type text, p_payload jsonb, p_crm_action text DEFAULT NULL::text)
 RETURNS TABLE(inbox_id uuid, created boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
#variable_conflict use_column
DECLARE
  v_id uuid;
  v_created boolean := false;
BEGIN
  IF p_provider IS NULL OR length(trim(p_provider)) = 0 THEN
    RAISE EXCEPTION 'webhook_inbox_receive: provider obrigatorio';
  END IF;
  IF p_event_id IS NULL OR length(trim(p_event_id)) = 0 THEN
    RAISE EXCEPTION 'webhook_inbox_receive: event_id obrigatorio (chave de idempotencia)';
  END IF;

  INSERT INTO public.webhook_inbox (provider, event_id, event_type, payload)
  VALUES (p_provider, p_event_id, p_event_type, COALESCE(p_payload, '{}'::jsonb))
  ON CONFLICT (provider, event_id) DO NOTHING
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    SELECT i.id INTO v_id FROM public.webhook_inbox i
     WHERE i.provider = p_provider AND i.event_id = p_event_id;
    RETURN QUERY SELECT v_id, false;
    RETURN;
  END IF;

  v_created := true;

  IF p_crm_action IS NOT NULL THEN
    INSERT INTO public.crm_sync_queue (action, payload, status)
    VALUES (
      p_crm_action,
      jsonb_build_object('event_id', p_event_id, 'event_type', p_event_type, 'data', p_payload),
      'pending'
    );
    UPDATE public.webhook_inbox SET status = 'queued' WHERE id = v_id;
  ELSE
    UPDATE public.webhook_inbox SET status = 'ignored' WHERE id = v_id;
  END IF;

  RETURN QUERY SELECT v_id, v_created;
END;
$function$
