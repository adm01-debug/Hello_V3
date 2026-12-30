-- Guarda da normalizacao unica de telefone (etapa 424, recado 4854).
--
-- Antes: a lista de nao-perturbe e o pedido de nao contato eram comparados por
-- texto exato. Numero cadastrado com 55 e discado sem 55 (ou o contrario) nao
-- casava e a pessoa era chamada mesmo tendo pedido para nao receber ligacao.
-- Agora os dois lados passam por `public.telefone_normalizado(text)`.
--
-- Roda no banco descartavel e na producao (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on

do $teste$
declare
begin
  if to_regprocedure('public.telefone_normalizado(text)') is null then
    raise notice 'OK: normalizacao de telefone ainda nao esta no banco (antes da aplicacao)';
    return;
  end if;

  -- 1. A normalizacao em si: simbolos saem, o 55 do pais sai quando sobram
  --    10 ou 11 digitos, emergencia e numero internacional ficam como estao.
  if public.telefone_normalizado('+55 (11) 99000-1111') <> '11990001111' then
    raise exception 'FALHA 1: +55 (11) 99000-1111 deveria virar 11990001111, veio %',
      public.telefone_normalizado('+55 (11) 99000-1111');
  end if;
  if public.telefone_normalizado('5511990001111') <> '11990001111' then
    raise exception 'FALHA 2: 5511990001111 (13 digitos) deveria perder o 55';
  end if;
  if public.telefone_normalizado('551199000111') <> '1199000111' then
    raise exception 'FALHA 3: 551199000111 (12 digitos) deveria perder o 55';
  end if;
  if public.telefone_normalizado('11990001111') <> '11990001111' then
    raise exception 'FALHA 4: numero sem 55 nao pode ser mexido';
  end if;
  if public.telefone_normalizado('192') <> '192' then
    raise exception 'FALHA 5: emergencia 192 nao pode ser tratada como DDI';
  end if;
  if public.telefone_normalizado('+351 912 345 678') <> '351912345678' then
    raise exception 'FALHA 6: numero de fora (351) nao pode perder digitos';
  end if;
  if public.telefone_normalizado(null) <> '' then
    raise exception 'FALHA 7: nulo deveria virar texto vazio';
  end if;

  -- 2. Os quatro cruzamentos lista x pedido, sem escrever nada no banco
  --    (este arquivo roda tambem em producao, em somente leitura): a lista e
  --    simulada numa tabela temporaria com a mesma comparacao da check_dnc.
  create temporary table tmp_dnc (phone_normalized text) on commit drop;
  insert into tmp_dnc (phone_normalized) values ('5511990001111');

  if not exists (
    select 1 from tmp_dnc d
     where public.telefone_normalizado(d.phone_normalized) = public.telefone_normalizado('5511990001111')
  ) then
    raise exception 'FALHA 8: cadastro com 55 e pedido com 55 deveriam casar';
  end if;
  if not exists (
    select 1 from tmp_dnc d
     where public.telefone_normalizado(d.phone_normalized) = public.telefone_normalizado('11990001111')
  ) then
    raise exception 'FALHA 9: cadastro com 55 e pedido sem 55 deveriam casar';
  end if;
  if not exists (
    select 1 from tmp_dnc d
     where public.telefone_normalizado(d.phone_normalized) = public.telefone_normalizado('+55 (11) 99000-1111')
  ) then
    raise exception 'FALHA 10: pedido com simbolos deveria casar';
  end if;
  if not exists (
    select 1 from tmp_dnc d
     where public.telefone_normalizado(d.phone_normalized) = public.telefone_normalizado('11 99000 1111')
  ) then
    raise exception 'FALHA 11: pedido com espacos deveria casar';
  end if;

  -- Numero diferente nao pode casar (a normalizacao nao pode ser "curinga").
  if exists (
    select 1 from tmp_dnc d
     where public.telefone_normalizado(d.phone_normalized) = public.telefone_normalizado('11990002222')
  ) then
    raise exception 'FALHA 12: numero diferente nao pode casar com a lista';
  end if;

  drop table tmp_dnc;

  raise notice 'OK: normalizacao unica de telefone na discagem';
end;
$teste$;
