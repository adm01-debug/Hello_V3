CREATE OR REPLACE FUNCTION public.rh_espelho_registrar_sync(p_origem_max timestamp with time zone DEFAULT NULL::timestamp with time zone, p_total integer DEFAULT NULL::integer, p_erro text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  INSERT INTO public.rh_colaboradores_espelho_estado AS e
    (id, origem_max_atualizado_em, origem_total, sincronizado_em, verificado_em, ultimo_erro)
  VALUES (
    true,
    p_origem_max,
    p_total,
    CASE WHEN p_erro IS NULL THEN now() END,
    now(),
    p_erro
  )
  ON CONFLICT (id) DO UPDATE SET
    origem_max_atualizado_em = COALESCE(EXCLUDED.origem_max_atualizado_em, e.origem_max_atualizado_em),
    origem_total = COALESCE(EXCLUDED.origem_total, e.origem_total),
    sincronizado_em = COALESCE(EXCLUDED.sincronizado_em, e.sincronizado_em),
    verificado_em = EXCLUDED.verificado_em,
    ultimo_erro = EXCLUDED.ultimo_erro;
$function$
