-- Volta da 20261231163000_e424_dnc_confere_normalizado.sql: devolve check_dnc e add_to_dnc
-- ao corpo que esta no ar hoje. Texto copiado do proprio banco de producao
-- (pg_get_functiondef), nao reescrito de memoria:
--   check_dnc   -> 1 comparacao (phone_normalized = public.telefone_normalizado(p_phone))
--   add_to_dnc  -> v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g')
-- A volta e exatamente o corpo do ar: o check_dnc de hoje ja normaliza o pedido;
-- o que a entrega muda e o lado da lista e a gravacao.
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- Roda com: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f supabase/voltas/20261231_20261231163000_dnc_confere_normalizado.sql
-- Para reaplicar a entrega, rode a propria migration (create or replace):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/20261231163000_e424_dnc_confere_normalizado.sql
BEGIN;
CREATE OR REPLACE FUNCTION public.check_dnc(p_phone text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_in_dnc boolean;
begin
  select exists (
    select 1 from public.dnc_list
     where phone_normalized = public.telefone_normalizado(p_phone)
       and is_active = true
       and (expires_at is null or expires_at > now())
  ) into v_in_dnc;

  return v_in_dnc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.add_to_dnc(p_phone text, p_reason text DEFAULT 'manual'::text, p_source text DEFAULT 'manual'::text, p_notes text DEFAULT NULL::text, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_normalized TEXT;
  v_id UUID;
  v_user_email TEXT;
BEGIN
  -- Normaliza o telefone
  v_normalized := regexp_replace(p_phone, '[^0-9]', '', 'g');
  
  -- Pega email do usuário atual
  SELECT email INTO v_user_email FROM public.user_profiles WHERE id = auth.uid();
  
  -- Insere ou atualiza
  INSERT INTO public.dnc_list (phone, phone_normalized, reason, source, notes, expires_at, added_by)
  VALUES (p_phone, v_normalized, p_reason, p_source, p_notes, p_expires_at, v_user_email)
  ON CONFLICT (phone_normalized) DO UPDATE
  SET reason = EXCLUDED.reason,
      source = EXCLUDED.source,
      notes = COALESCE(EXCLUDED.notes, dnc_list.notes),
      expires_at = EXCLUDED.expires_at,
      is_active = true,
      updated_at = now()
  RETURNING id INTO v_id;
  
  RETURN v_id;
END;
$function$;

revoke all on function public.check_dnc(text) from public, anon;
grant execute on function public.check_dnc(text) to authenticated, service_role;

revoke all on function public.add_to_dnc(text, text, text, text, timestamp with time zone) from public, anon;
grant execute on function public.add_to_dnc(text, text, text, text, timestamp with time zone) to authenticated, service_role;

COMMIT;