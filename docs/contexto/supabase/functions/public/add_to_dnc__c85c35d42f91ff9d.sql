CREATE OR REPLACE FUNCTION public.add_to_dnc(p_phone text, p_reason text DEFAULT 'manual'::text, p_source text DEFAULT 'manual'::text, p_notes text DEFAULT NULL::text, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_normalized text;
  v_id uuid;
  v_user_email text;
begin
  v_normalized := public.telefone_normalizado(p_phone);

  select email into v_user_email from public.user_profiles where id = auth.uid();

  insert into public.dnc_list (phone, phone_normalized, reason, source, notes, expires_at, added_by)
  values (p_phone, v_normalized, p_reason, p_source, p_notes, p_expires_at, v_user_email)
  on conflict (phone_normalized) do update
  set reason = excluded.reason,
      source = excluded.source,
      notes = coalesce(excluded.notes, dnc_list.notes),
      expires_at = excluded.expires_at,
      is_active = true,
      updated_at = now()
  returning id into v_id;

  return v_id;
end;
$function$
