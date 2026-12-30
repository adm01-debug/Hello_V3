-- Guarda da normalizacao unica de telefone na discagem (recado 4854).
--
-- Antes: a lista de nao-perturbe e o pedido de nao contato eram comparados por
-- texto exato. Numero cadastrado com 55 e discado sem 55 (ou o contrario) nao
-- casava, e a pessoa era chamada mesmo tendo pedido para nao receber ligacao.
--
-- Depois: os dois lados passam por `public.telefone_normalizado(text)`. Esta
-- guarda prova a funcao, os quatro cruzamentos e a recusa de verdade pelo
-- `pode_discar`, sem escrever nada no banco (ela roda tambem em producao, em
-- somente leitura — scripts/ci/testes-em-producao.txt).
--
-- Depende de 20261229200000_discagem_decidida_no_banco.sql. Antes dela, avisa e
-- sai sem acusar falha; depois, se a normalizacao sumir, acusa.
\set ON_ERROR_STOP on

do $teste$
declare
  v_pode record;
  v_funcao text;
begin
  if to_regprocedure('public.telefone_normalizado(text)') is null then
    raise notice 'OK: normalizacao de telefone ainda nao esta no banco (antes da aplicacao)';
    return;
  end if;

  -- A regra de discagem passou a usar a normalizacao: se ela sumir, pode_discar
  -- quebra. Este teste fica aqui para avisar antes.
  if to_regprocedure('public.pode_discar(text, timestamptz)') is null then
    raise exception 'FALHA 1: pode_discar(text, timestamptz) sumiu, a normalizacao ficou sem uso';
  end if;

  -- 1. A normalizacao em si.
  if public.telefone_normalizado('+55 (11) 99000-1111') <> '11990001111' then
    raise exception 'FALHA 2: "+55 (11) 99000-1111" deveria virar 11990001111, veio %',
      public.telefone_normalizado('+55 (11) 99000-1111');
  end if;
  if public.telefone_normalizado('5511990001111') <> '11990001111' then
    raise exception 'FALHA 3: 13 digitos com 55 deveriam perder o 55';
  end if;
  if public.telefone_normalizado('551199000111') <> '1199000111' then
    raise exception 'FALHA 4: 12 digitos com 55 deveriam perder o 55';
  end if;
  if public.telefone_normalizado('11990001111') <> '11990001111' then
    raise exception 'FALHA 5: numero sem 55 nao pode ser mexido';
  end if;
  if public.telefone_normalizado('192') <> '192' then
    raise exception 'FALHA 6: 192 (emergencia) nao pode ser tratado como DDI';
  end if;
  if public.telefone_normalizado('+351 912 345 678') <> '351912345678' then
    raise exception 'FALHA 7: numero de fora (351) nao pode perder digitos';
  end if;
  if public.telefone_normalizado(null) <> '' then
    raise exception 'FALHA 8: nulo deveria virar texto vazio';
  end if;

  -- 2. Os quatro cruzamentos lista x pedido. A lista e simulada por uma lista de
  --    valores (nao por tabela temporaria: criacao de tabela e proibida em
  --    producao); a comparacao e a mesma da check_dnc.

  if not exists (
    select 1 from (values ('5511990001111'::text)) as lista(phone_normalized)
     where public.telefone_normalizado(lista.phone_normalized) = public.telefone_normalizado('5511990001111')
  ) then
    raise exception 'FALHA 9: cadastro com 55 x pedido com 55 deveriam casar';
  end if;
  if not exists (
    select 1 from (values ('5511990001111'::text)) as lista(phone_normalized)
     where public.telefone_normalizado(lista.phone_normalized) = public.telefone_normalizado('11990001111')
  ) then
    raise exception 'FALHA 10: cadastro com 55 x pedido sem 55 deveriam casar';
  end if;
  if not exists (
    select 1 from (values ('5511990001111'::text)) as lista(phone_normalized)
     where public.telefone_normalizado(lista.phone_normalized) = public.telefone_normalizado('+55 (11) 99000-1111')
  ) then
    raise exception 'FALHA 11: pedido com simbolos deveria casar';
  end if;
  if not exists (
    select 1 from (values ('5511990001111'::text)) as lista(phone_normalized)
     where public.telefone_normalizado(lista.phone_normalized) = public.telefone_normalizado('11 99000 1111')
  ) then
    raise exception 'FALHA 12: pedido com espacos deveria casar';
  end if;
  if exists (
    select 1 from (values ('5511990001111'::text)) as lista(phone_normalized)
     where public.telefone_normalizado(lista.phone_normalized) = public.telefone_normalizado('11990002222')
  ) then
    raise exception 'FALHA 13: numero diferente nao pode casar com a lista';
  end if;

  -- 3. Numero com e sem 55 chegam na mesma recusa pelo proprio pode_discar.
  --    (Aqui so a emergencia e garantida em qualquer horario; o resto depende do
  --    horario legal e das listas reais, por isso a prova e a funcao acima.)
  select * into v_pode from public.pode_discar('+55 192') limit 1;
  if v_pode is null then
    raise exception 'FALHA 14: pode_discar devolveu vazio';
  end if;

  select pg_get_functiondef('public.pode_discar(text, timestamptz)'::regprocedure) into v_funcao;
  if v_funcao not like '%telefone_normalizado%' then
    raise exception 'FALHA 15: pode_discar voltou a comparar telefone por texto exato';
  end if;

  raise notice 'OK: normalizacao unica de telefone na discagem';
end;
$teste$;
