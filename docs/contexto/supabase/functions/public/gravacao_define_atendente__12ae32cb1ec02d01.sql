CREATE OR REPLACE FUNCTION public.gravacao_define_atendente()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_api boolean := coalesce(current_setting('role', true), '') in ('authenticated', 'anon');
begin
  -- Quem registra pelo aplicativo tem de ter enviado exatamente aquele arquivo.
  if v_api and not exists (
       select 1 from storage.objects o
        where o.bucket_id = 'call-recordings' and o.name = new.file_path
          and o.owner_id = auth.uid()::text) then
    raise exception 'Arquivo da gravacao nao encontrado' using errcode = '42501';
  end if;

  if v_api or new.atendente_ref is null then
    select s.atendente_ref into new.atendente_ref
      from public.call_sessions s
     where s.id = new.call_session_id;
    -- Gravacao sem ligacao (conferencia): e de quem gravou.
    if new.call_session_id is null and public.get_user_agent_id() is not null then
      new.atendente_ref := 'agente:' || public.get_user_agent_id();
    end if;
  end if;
  return new;
end;
$function$
