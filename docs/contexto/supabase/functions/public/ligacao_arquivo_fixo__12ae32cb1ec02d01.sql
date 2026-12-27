CREATE OR REPLACE FUNCTION public.ligacao_arquivo_fixo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if coalesce(current_setting('role', true), '') in ('authenticated', 'anon')
     and coalesce(current_setting('app.arquivando_ligacao', true), '') <> new.id::text then
    if tg_op = 'INSERT' then
      new.arquivada_em := null; new.arquivada_por := null; new.arquivo_motivo := null;
    else
      new.arquivada_em := old.arquivada_em; new.arquivada_por := old.arquivada_por; new.arquivo_motivo := old.arquivo_motivo;
    end if;
  end if;
  return new;
end;
$function$
