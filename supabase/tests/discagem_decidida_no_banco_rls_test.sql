-- Guarda da 20261229200000: a decisao de discar e tomada no banco (etapa 424).
--
-- Roda no banco descartavel e na producao (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on

do $teste$
declare
  v_ok boolean;
  v_emergencia boolean;
  v_funcao text;
begin
  -- Este teste tambem roda na main, antes de a regra existir. La ele nao pode
  -- acusar falha: apenas diz que a regra ainda nao esta no banco. Depois de
  -- aplicada, prova que esta e como se comporta.
  if to_regprocedure('public.pode_discar(text, timestamptz)') is null then
    raise notice 'OK: regra de discagem ainda nao esta no banco (antes da aplicacao)';
    return;
  end if;

  if to_regprocedure('public.claim_next_dialer_contact(uuid, timestamptz)') is null then
    raise exception 'FALHA 2: public.claim_next_dialer_contact(uuid, timestamptz) nao existe';
  end if;

  -- Emergencia passa direto, sem consultar lista nem horario. Horario fixo:
  -- a regra depende do relogio e o teste roda a qualquer hora.
  select (public.pode_discar('192', timestamptz '2026-01-06 10:00:00-03') ->> 'can_dial')::boolean into v_emergencia;
  if v_emergencia is not true then
    raise exception 'FALHA 3: 192 (emergencia) deveria estar liberado';
  end if;

  -- Numero vazio nunca pode.
  select (public.pode_discar('', timestamptz '2026-01-06 10:00:00-03') ->> 'can_dial')::boolean into v_ok;
  if v_ok is not false then
    raise exception 'FALHA 4: numero vazio deveria ser recusado';
  end if;

  -- A reivindicacao tem de passar pela regra: o codigo da funcao cita pode_discar.
  -- Pela assinatura: o banco pode guardar tambem a versao antiga, de um argumento.
  select prosrc into v_funcao
    from pg_proc
   where oid = 'public.claim_next_dialer_contact(uuid,timestamptz)'::regprocedure;
  if v_funcao is null or position('pode_discar' in v_funcao) = 0 then
    raise exception 'FALHA 5: claim_next_dialer_contact nao consulta pode_discar';
  end if;

  -- anon nao executa a regra.
  if has_function_privilege('anon', 'public.pode_discar(text, timestamptz)', 'execute') then
    raise exception 'FALHA 6: anon pode executar pode_discar';
  end if;

  -- Fora da janela legal a campanha inteira espera: a fila nao pode ser mexida.
  -- Dentro da janela, quem consulta a regra precisa ver o motivo da recusa
  -- (`motivo`) para separar bloqueio do contato de espera de horario.
  if (public.pode_discar('5511990001111', timestamptz '2026-01-06 10:00:00-03') ->> 'motivo') is null
     and (public.pode_discar('5511990001111', timestamptz '2026-01-06 10:00:00-03') ->> 'can_dial') is distinct from 'true' then
    raise exception 'FALHA 7: recusa sem motivo: nao da para distinguir bloqueio do contato de espera de horario';
  end if;

  raise notice 'OK: discagem decidida no banco';
end;
$teste$;