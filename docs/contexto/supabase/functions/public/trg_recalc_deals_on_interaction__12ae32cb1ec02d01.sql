CREATE OR REPLACE FUNCTION public.trg_recalc_deals_on_interaction()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_deal_id uuid;
begin
  for v_deal_id in
    select id from public.deals
     where contact_id = new.contact_id and status = 'open'
  loop
    perform public.recalc_deal_health(v_deal_id);
  end loop;
  return new;
end;
$function$
