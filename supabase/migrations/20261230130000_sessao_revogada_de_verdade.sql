-- E195 — "revogar sessao" apagava uma linha que ninguem consultava.
--
-- Antes: a tela de Sessoes Ativas marcava `active_sessions.is_active = false`
-- e dizia "Sessao revogada". O `is_active` so servia para ESCONDER a linha na
-- propria lista: o access_token e o refresh_token daquele aparelho continuavam
-- valendo, e a pessoa seguia entrando e operando. Revogacao de mentira. Pior:
-- os avisos do sistema vao para todos os aparelhos do usuario, entao ele tambem
-- nao percebia.
--
-- Agora: quem apaga a sessao e o BANCO, por gatilho. Encerrar a linha em
-- `active_sessions` apaga as sessoes do GoTrue cujo `refresh_token` confere com
-- o HMAC guardado em `session_token`. Na proxima troca de token o aparelho cai
-- (o access_token vale no maximo 1 hora e o app renova a cada minuto).
--
-- Por que apagar em vez de checar em cada requisicao: uma politica que
-- consultasse `active_sessions` (via `gravacao_ve_todas` ou equivalente) passaria
-- a ler `auth.sessions`, e toda consulta de qualquer tabela viraria consulta as
-- sessoes em subconsulta por linha -- o sistema ficaria lento para todos.
--
-- Fazer a propria sessao sair continua no navegador (`signOut`): apagar pelo
-- servidor deixaria os dois lados sem o token para confirmar a saida.
--
-- Reverter: supabase/voltas/20261230_sessao_revogada_de_verdade.sql

create extension if not exists pgcrypto with schema extensions;

-- O token do GoTrue e `<id da sessao>.<hmac>`. Encerrar e revogar os refresh
-- tokens que casam com o HMAC guardado aqui; apagar `auth.sessions` e o passo
-- final, quando a tabela existe (no banco de ensaio so `refresh_tokens` vem).
-- Token revogado, e nao apagado, na proxima troca o GoTrue recusa: o aparelho
-- cai com "sessao encerrada" em vez de erro interno.
create or replace function public.encerrar_sessoes_do_token()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  -- Copia explicita: dentro do gatilho, ler `old.session_token` a cada linha
  -- de `refresh_tokens` nao devolve o mesmo valor (medido no banco de ensaio).
  -- So encerra em requisicao do app. Sem isto, qualquer manutencao que mexa em
  -- `active_sessions` (teste, correcao, rotina de limpeza) derrubaria o login de
  -- quem o script nem estava vendo.
  if current_setting('request.jwt.claims', true) is null then
    return old;
  end if;

  v_token := old.session_token;

  -- Token com menos de 32 digitos e registro antigo ou de teste: nao casa.
  if length(coalesce(v_token, '')) < 32 then
    return old;
  end if;

  update auth.refresh_tokens t
     set revoked = true, updated_at = now()
   where t.user_id = old.user_id::text
     and t.revoked is not true
     and encode(extensions.hmac(t.token::text, v_token, 'sha256'), 'hex')
         = v_token;

  -- `to_regclass` enxerga a tabela mesmo sem permissao; o catalogo so mostra o
  -- que esta acessivel de fato (banco de ensaio nao traz `auth.sessions`).
  if exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
              where n.nspname = 'auth' and c.relname = 'sessions') then
    execute $sql$
      delete from auth.sessions s
       using auth.refresh_tokens t
       where t.session_id = s.id
         and t.user_id = $1::text
         and t.revoked
         and encode(extensions.hmac(t.token::text, $2, 'sha256'), 'hex') = $2
    $sql$ using old.user_id::text, v_token;
  end if;

  return old;
end;
$$;

revoke all on function public.encerrar_sessoes_do_token() from public, anon, authenticated;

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
