CREATE OR REPLACE FUNCTION public.encerrar_sessoes_do_token()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_chave text;
  v_ref text;
begin
  -- So encerra em requisicao do app. Sem isto, manutencao que mexa em
  -- `active_sessions` (teste, correcao, limpeza) derrubaria login de usuario
  -- que o script nem estava vendo.
  if current_setting('request.jwt.claims', true) is null then
    return old;
  end if;

  -- Copia explicita: `old` muda de significado a cada linha que o gatilho
  -- dispara em cascata.
  v_chave := old.session_token;

  if length(coalesce(v_chave, '')) < 32 then
    return old;
  end if;

  -- Formato novo: `session_token` = prefixo do refresh_token = id da sessao
  -- do GoTrue. Confere o dono da sessao para nao apagar sessao de outro usuario
  -- (o prefixo e o unico dado confiavel: nao tem assinatura do servidor).
  select t.token into v_ref
    from auth.refresh_tokens t
   where t.user_id = old.user_id::text
     and t.token::text like v_chave || '.%'
   limit 1;

  if v_ref is null then
    return old;
  end if;

  update auth.refresh_tokens t
     set revoked = true, updated_at = now()
   where t.user_id = old.user_id::text
     and t.revoked is not true
     and t.token::text like v_chave || '.%';

  return old;
end;
$function$
