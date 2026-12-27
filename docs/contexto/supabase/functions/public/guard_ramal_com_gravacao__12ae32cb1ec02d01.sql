CREATE OR REPLACE FUNCTION public.guard_ramal_com_gravacao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if exists (select 1 from public.call_recordings r where r.atendente_ref = 'agente:' || old.id) then
    raise exception 'Ramal com gravacao nao se apaga nem troca de id; deixe-o offline' using errcode = '42501';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$function$
