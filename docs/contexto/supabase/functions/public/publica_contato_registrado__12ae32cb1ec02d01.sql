CREATE OR REPLACE FUNCTION public.publica_contato_registrado()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_telefone text := regexp_replace(coalesce(nullif(btrim(new.phone), ''), ''), '\D', '', 'g');
begin
  -- Sem telefone nao ha como o outro sistema reconhecer a pessoa: fica so aqui.
  if length(v_telefone) < 8 then
    return new;
  end if;

  perform public.eventos_publicar(
    'contato.criado',
    'hello',
    jsonb_strip_nulls(jsonb_build_object(
      'telefone',  v_telefone,
      'nome',      nullif(btrim(coalesce(new.name, '')), ''),
      'email',     nullif(btrim(coalesce(new.email, '')), ''),
      'empresa',   nullif(btrim(coalesce(new.company, '')), ''),
      'cargo',     nullif(btrim(coalesce(new.position, '')), ''),
      'origem',    'hello',
      'criado_em', to_char(new.created_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')
    )),
    jsonb_build_object('hello_contact_id', new.id::text),
    -- Chave por contato: se o telefone for editado depois, o mesmo contato nao vira
    -- dois cadastros no destino.
    'contato:' || new.id::text,
    1
  );
  return new;
end;
$function$
