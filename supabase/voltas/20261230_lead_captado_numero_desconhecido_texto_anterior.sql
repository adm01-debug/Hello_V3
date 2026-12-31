-- Texto ANTERIOR de 20261230153000_lead_captado_numero_desconhecido.sql (versao sem a protecao).
--
-- NAO e migration e nenhum workflow roda este arquivo: e para uma emergencia, com decisao do dono.
-- ATENCAO: devolve o defeito. A versao protegida poe a publicacao do barramento dentro de begin/exception;
-- aqui o aviso volta a derrubar o INSERT em call_sessions, e a LIGACAO se perde quando a publicacao falha.
-- So o corpo de publica_lead_captado muda; regra do numero desconhecido, gatilho, tipo e grants ficam.
--
-- Reverter com:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
--     -f supabase/voltas/20261230_lead_captado_numero_desconhecido_texto_anterior.sql
--
-- Para reaplicar a versao protegida, rode a propria migration (idempotente, usa create or replace):
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 \
--     -f supabase/migrations/20261230153000_lead_captado_numero_desconhecido.sql
--
-- Nao confundir com supabase/voltas/20261230_lead_captado_numero_desconhecido.sql, que DESMONTA a
-- feature inteira (tira gatilho, funcao e tipo do destino). Este aqui so troca o corpo da funcao.
--
-- Referencia cruzada: 20261230000_barramento_nao_derruba_gravacao.sql protege
-- publica_ligacao_registrada e publica_contato_registrado da mesma forma. As tres sao independentes:
-- desfazer uma nao mexe nas outras.

-- -----------------------------------------------------------------------------
-- E296 -- Ligacao de numero desconhecido vira lead para o Singu.
--
-- O que faltava: o Hello RECEBE ligacao de quem ele nao conhece (9.410 sessoes
-- inbound sem contact_id em 30/12) e nao avisava ninguem. O interessado ficava
-- so no Hello e o Singu -- dono do cadastro (DD-03) -- nunca ficava sabendo.
--
-- Contrato usado: `lead.captado@1`, cujo dono e literalmente "cada porta de
-- entrada publica o que captou: Zapp_Web_V2, Hello_V3, Fuxico_V2, ..." e cujo
-- destino e o Singu_V2. NAO se usa `lead.criado` / `contato.criado`: esses sao
-- do Singu (dono), e o Hello emiti-los seria atropelar o dono do dado.
--
-- Regras que este gatilho respeita:
--   * so ligacao RECEBIDA (direction = 'inbound'): quem ligou procurou a Promo;
--     ligacao feita pelo Hello nao e captacao;
--   * so numero DESCONHECIDO (contact_id nulo): contato que ja existe nao e
--     lead novo, e o Singu ja o conhece;
--   * telefone com ao menos 10 digitos (minLength do contrato) -- o DDD 55
--     entra normalmente, e so DDD + numero;
--   * chave de negocio `lead:<id da sessao>:captado`: a mesma ligacao reenviada
--     devolve o mesmo evento_id, sem duplicar no Singu;
--   * `aceita_contato` NAO vai no evento: ninguem perguntou nada ao ligante, e
--     mandar `true` seria consentimento inventado.
-- -----------------------------------------------------------------------------
create or replace function public.publica_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_telefone text := regexp_replace(coalesce(new.caller_phone, ''), '\D', '', 'g');
  v_ids      jsonb;
begin
  if new.direction is distinct from 'inbound'
     or new.contact_id is not null
     or length(v_telefone) < 10 then
    return new;
  end if;

  -- Idempotencia por ligacao: o mesmo telefone ligando de novo vira outra
  -- captacao (outra sessao), e o Singu decide se e o mesmo interessado.
  v_ids := jsonb_build_object(
    'lead_captado_id',     new.id::text,
    'hello_call_session_id', new.id::text
  );

  perform public.eventos_publicar(
    'lead.captado',
    'hello',
    jsonb_build_object(
      'captado_em',     to_char(new.started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'origem_sistema', 'hello',
      'canal',          'telefone',
      'telefone',       v_telefone,
      'campanha',       'ligacao-recebida',
      -- Nome que o discador mostrou, quando houver: ajuda o Singu a nao criar
      -- lead duplicado de quem ja e contato cadastrado.
      'nome',           nullif(btrim(coalesce(new.caller_name, '')), '')
    ),
    v_ids,
    'lead:' || new.id::text || ':captado',
    1
  );
  return new;
end;
$$;

revoke all on function public.publica_lead_captado() from public, anon, authenticated;

drop trigger if exists z_lead_captado_publica on public.call_sessions;
-- INSERT cobre a ligacao recebida que nasce ja encerrada (o Hello grava a sessao
-- no fim da chamada); UPDATE OF contact_id cobre a ligacao que comecou sem
-- contato e ganhou um no meio -- nesse caso o contact_id ja nao e nulo e o
-- proprio gatilho nao publica.
create trigger z_lead_captado_publica
  after insert or update of contact_id on public.call_sessions
  for each row
  when (new.direction = 'inbound' and new.contact_id is null)
  execute function public.publica_lead_captado();

-- O destino `singu` passa a assinar o tipo novo. Sem esta linha o evento cai em
-- `evento_publicacao_falha` com motivo `sem_destino_ativo` mesmo depois de o
-- HMAC ser ligado no Vault. `ativo` fica como esta: ligar o envio e decisao do dono.
update public.evento_destinos
   set tipos = array(select distinct unnest(tipos || 'lead.captado'::text) order by 1)
 where nome = 'singu'
   and not ('lead.captado' = any (tipos));

-- Conferencia: a transacao falha em vez de deixar a captacao pela metade.
do $conferencia$
begin
  if to_regprocedure('public.eventos_publicar(text,text,jsonb,jsonb,text,int)') is null then
    raise exception 'barramento ausente: eventos_publicar nao existe';
  end if;
  if to_regprocedure('public.publica_lead_captado()') is null then
    raise exception 'produtor ausente: publica_lead_captado nao foi criada';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_trigger
     where tgname = 'z_lead_captado_publica'
       and tgrelid = 'public.call_sessions'::regclass
       and not tgisinternal
  ) then
    raise exception 'produtor ausente: gatilho z_lead_captado_publica nao foi criado';
  end if;
end
$conferencia$;