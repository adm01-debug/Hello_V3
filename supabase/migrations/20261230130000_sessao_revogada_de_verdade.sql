-- E195 — "revogar sessao" apagava uma linha que ninguem consultava.
--
-- Antes: a tela de Sessoes Ativas apagava a linha em `active_sessions` e dizia
-- "Sessao revogada". Nada no banco nem nas edges lia `active_sessions`, entao o
-- access_token e o refresh_token daquele aparelho continuavam valendo: a pessoa
-- seguia entrando e operando. Revogacao de mentira. Pior: os avisos do sistema
-- vao para todos os aparelhos do usuario, entao ele tambem nao percebia.
--
-- Agora: a sessao do GoTrue e realmente apagada (`auth.sessions` e o
-- `refresh_token` correspondente). Sem registro de refresh, o aparelho nao
-- renova o login; ele cai no proximo refresh (no maximo 1 hora).
--
-- Como o app aponta a sessao do GoTrue (medido em producao, 30/12):
--   * `session_token` guardava os 32 primeiros caracteres do JWT — o MESMO
--     prefixo em qualquer login, porque e o cabecalho `{"alg":"ES256",...}`.
--     Nao servia para identificar sessao.
--   * O prefixo do `refresh_token` E o id da sessao do GoTrue (`<id>.<hmac>`), e
--     `auth.refresh_tokens.session_id` aponta para `auth.sessions` (21 de 21 do
--     usuario medido). Entao a chave de identificacao e o prefixo do refresh.
--
-- Por isso o app passa a gravar esse prefixo em `session_token`
-- (`useSessionManager.ts`, o unico lugar que insere nesta tabela). Linha que nao
-- casa com nenhum refresh do usuario (registro antigo) nao derruba nada:
-- derrubar todos os aparelhos por causa de um registro ruim e pior do que nao
-- derrubar, porque a pessoa perde o trabalho e nao sabe por que.
--
-- Apagar em vez de checar em cada requisicao: uma politica que consultasse
-- `auth.sessions` em toda query tornaria qualquer consulta lenta para todos.
--
-- Fazer a propria sessao sair continua no navegador (`signOut`): apagar pelo
-- servidor deixaria os dois lados sem o token para confirmar a saida.
--
-- Reverter: supabase/voltas/20261230_sessao_revogada_de_verdade.sql

create or replace function public.encerrar_sessoes_do_token()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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

  perform public.apagar_sessao_do_gotrue(old.user_id::text, v_chave);

  return old;
end;
$$;

-- `EXECUTE` e analisado quando o comando roda, nao na criacao: por isso os
-- comandos em `auth.sessions` ficam em `EXECUTE` dentro de um `IF`. O ramo sem
-- a tabela nao executa e nao e analisado (medido no banco de ensaio), o que
-- mantem a migracao aplicavel em banco que nao traz as tabelas do GoTrue.
create or replace function public.apagar_sessao_do_gotrue(p_user text, p_sessao text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'auth' and c.relname = 'sessions') then
    execute 'delete from auth.sessions s
              where s.user_id::text = $1
                and ($2 is null or s.id::text = $2)' using p_user, p_sessao;
  end if;
end;
$$;

-- `revoke ... from public` nao basta: anon e authenticated herdam o EXECUTE
-- padrao pelos papeis que possuem. Sem o revoke nomeado, os dois continuam
-- chamando as funcoes (provado no banco de ensaio).
revoke all on function public.encerrar_sessoes_do_token() from public, anon, authenticated;
revoke all on function public.apagar_sessao_do_gotrue(text, text) from public, anon, authenticated;
grant execute on function public.encerrar_sessoes_do_token() to postgres, service_role;
grant execute on function public.apagar_sessao_do_gotrue(text, text) to postgres, service_role;

drop trigger if exists z_sessao_encerrada_no_gotrue on public.active_sessions;
create trigger z_sessao_encerrada_no_gotrue
  after update of is_active on public.active_sessions
  for each row
  when (old.is_active and not new.is_active)
  execute function public.encerrar_sessoes_do_token();

drop trigger if exists z_sessao_apagada_no_gotrue on public.active_sessions;
create trigger z_sessao_apagada_no_gotrue
  after delete on public.active_sessions
  for each row
  execute function public.encerrar_sessoes_do_token();
