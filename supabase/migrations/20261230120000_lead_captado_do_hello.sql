-- E296 — ligacao de numero desconhecido vira lead no Singu.
--
-- Antes: quem ligava para o Hello e nao estava na agenda nao existia em lugar
-- nenhum. A ligacao ficava so aqui (`call_sessions.contact_id` nulo) e o Singu,
-- dono do cadastro (DD-03), nunca sabia que alguem novo procurou a Promo.
--
-- Agora: toda ligacao de ENTRADA que termina sem contato conhecido publica
-- `lead.captado` v1 na outbox, na mesma transacao. O contrato e do Singu
-- (contratos.gerado.ts, chave de negocio `lead:{lead_captado_id}:captado`):
-- ele confere se a pessoa ja existe, cria o lead e publica `lead.criado`.
-- NAO se usa `contato.criado` aqui: fora do Singu, quem cadastra e o Singu.
--
-- O que NAO vira lead: ligacao de saida (quem ligou foi a Promo), ligacao que ja
-- tem `contact_id` (a pessoa ja e conhecida e o `contato.criado` cuida dela) e
-- numero com menos de 10 digitos (o contrato exige DDD; dado incompleto nao
-- ajuda ninguem e voltaria como reprovacao de formato).
--
-- Dado pessoal: vai so o telefone e, quando existir, o nome que o discador
-- mostrou. Conversa, transcricao e documento nunca vao aqui.
--
-- Destino: `lead.captado` entra na lista do destino `singu`, que continua
-- DESLIGADO (segredo do HMAC nao existe no Vault deste projeto). Ate ligarem,
-- o evento fica em `evento_publicacao_falha` com motivo 'sem_destino' e volta
-- com `eventos_republicar_sem_destino('lead.captado')` -- nada se perde.
--
-- Reverter: supabase/voltas/20261230_lead_captado_do_hello.sql

create or replace function public.publica_lead_captado()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_telefone text := regexp_replace(coalesce(new.caller_phone, ''), '\D', '', 'g');
  v_falhou boolean := false;
  v_erro text;
  v_sqlstate text;
begin
  if lower(coalesce(new.direction, '')) <> 'inbound'
     or new.contact_id is not null
     or length(v_telefone) < 10 then
    return new;
  end if;

  -- A ligacao e o que nao pode se perder: se a publicacao falhar (outbox
  -- indisponivel, destino quebrado, dado recusado), registra e segue. O
  -- INSERT em call_sessions nunca e derrubado por causa do aviso ao Singu.
  begin
    perform public.eventos_publicar(
      'lead.captado',
      'hello',
      jsonb_strip_nulls(jsonb_build_object(
        'captado_em',     to_char(new.started_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
        'origem_sistema', 'hello',
        'canal',          'telefone',
        'telefone',       v_telefone,
        'nome',           nullif(btrim(coalesce(new.caller_name, '')), '')
      )),
      jsonb_build_object(
        'lead_captado_id',     new.id::text,
        'hello_call_session_id', new.id::text
      ),
      -- Uma ligacao de entrada = um aviso. Republicar a mesma ligacao (chamada
      -- repetida do gatilho, fila reenviada) nao cria lead em dobro.
      'lead:' || new.id::text || ':captado',
      1
    );
  exception when others then
    v_falhou := true;
    v_erro := sqlerrm;
    v_sqlstate := sqlstate;
    raise warning 'lead.captado nao publicado para call_session %: % (%)',
      new.id, sqlerrm, sqlstate;
  end;

  -- Registro da falha fora do bloco acima: se ate o registro quebrar, a ligacao
  -- continua gravando (o warning vai para o log) -- nunca um erro em cascata.
  if v_falhou then
    begin
      insert into public.evento_publicacao_falha (tipo, origem, chave_negocio, motivo, dados, ids)
      values ('lead.captado', 'hello',
              'lead:' || new.id::text || ':captado',
              'gatilho_falhou',
              jsonb_build_object('erro', v_erro, 'sqlstate', v_sqlstate),
              jsonb_build_object('lead_captado_id', new.id::text,
                                 'hello_call_session_id', new.id::text));
    exception when others then
      raise warning 'nao foi possivel registrar falha do lead.captado %: %', new.id, sqlerrm;
    end;
  end if;
  return new;
end;
$$;

revoke all on function public.publica_lead_captado() from public, anon, authenticated;
grant execute on function public.publica_lead_captado() to service_role;

drop trigger if exists z_lead_captado_publica on public.call_sessions;
create trigger z_lead_captado_publica
  after insert on public.call_sessions
  for each row
  execute function public.publica_lead_captado();

-- O destino `singu` passa a assinar o tipo novo. `ativo` fica como esta.
update public.evento_destinos
   set tipos = array(select distinct unnest(tipos || 'lead.captado'::text) order by 1)
 where nome = 'singu'
   and not ('lead.captado' = any (tipos));
