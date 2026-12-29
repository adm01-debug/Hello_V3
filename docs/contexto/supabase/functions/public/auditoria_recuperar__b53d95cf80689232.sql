CREATE OR REPLACE FUNCTION public.auditoria_recuperar(p_linhas text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if encode(sha256(convert_to(p_linhas, 'UTF8')), 'hex') is distinct from '2e13e1300df4e35a1c5d3f8254e7d8ff8e49bf968d23cc738df7df75a733b5ee' then
    raise exception 'auditoria_recuperar: o conteudo nao e o da copia de 01/12/2026' using errcode = '22023';
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgrelid = 'public.audit_logs'::regclass and tgname = 'registro_nao_apaga' and tgenabled = 'A') then
    raise exception 'auditoria_recuperar: a trava que impede apagar auditoria precisa estar ligada antes' using errcode = '55000';
  end if;
  return public.auditoria_recuperar_linhas(p_linhas::jsonb, date '2026-12-01');
end;
$function$
