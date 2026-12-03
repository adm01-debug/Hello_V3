-- Etapa 207: reordenação atômica dos favoritos do discador.
-- Antes: o cliente disparava N updates em paralelo; se um falhasse, os demais
-- já estavam aplicados (ordem no banco diferente da tela). Agora é uma única
-- transação: ou todas as posições mudam, ou nenhuma.

CREATE OR REPLACE FUNCTION public.reorder_dialer_favorites(p_changes jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_total integer := 0;
  v_updated integer := 0;
  v_item jsonb;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;

  IF p_changes IS NULL OR jsonb_typeof(p_changes) <> 'array' THEN
    RAISE EXCEPTION 'p_changes precisa ser um array JSON' USING ERRCODE = '22023';
  END IF;

  v_total := jsonb_array_length(p_changes);
  IF v_total = 0 THEN
    RETURN 0;
  END IF;
  IF v_total > 50 THEN
    RAISE EXCEPTION 'reordenação limitada a 50 itens' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_changes) LOOP
    IF jsonb_typeof(v_item -> 'position') <> 'number' OR (v_item ->> 'position')::int < 0 THEN
      RAISE EXCEPTION 'position inválida' USING ERRCODE = '22023';
    END IF;

    UPDATE public.dialer_favorites
       SET position = (v_item ->> 'position')::int
     WHERE id = (v_item ->> 'id')::uuid
       AND user_id = v_user_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'favorito % não pertence ao usuário', (v_item ->> 'id')
        USING ERRCODE = '42501';
    END IF;

    v_updated := v_updated + 1;
  END LOOP;

  -- O UPDATE em itens inexistentes/de outro usuário cai no RAISE acima; a
  -- transação inteira é desfeita e o cliente recebe erro para fazer rollback.
  RETURN v_updated;
END;
$$;

COMMENT ON FUNCTION public.reorder_dialer_favorites(jsonb) IS
  'Reordena os favoritos do discador do usuário autenticado em uma única transação (etapa 207).';

REVOKE ALL ON FUNCTION public.reorder_dialer_favorites(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reorder_dialer_favorites(jsonb) TO authenticated, service_role;
