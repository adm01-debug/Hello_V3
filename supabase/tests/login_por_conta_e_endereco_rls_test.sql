-- Gate de 20261227120000: quem erra a senha trava so o proprio endereco, ninguem trava a conta alheia com cinco erros, e
-- pedidos ao mesmo tempo nao passam do limite.
--
-- E-mails e enderecos ficticios, revertidos no fim. Escreve: roda so no banco descartavel (scripts/ci/testes-em-producao.txt).
\set ON_ERROR_STOP on
begin;

create function pg_temp.cobrar(p_nome text, p_obtido anyelement, p_esperado anyelement) returns void language plpgsql as $$
begin
  if p_obtido is distinct from p_esperado then
    raise exception 'FALHA %: esperado %, obtido %', p_nome, p_esperado, p_obtido;
  end if;
  raise notice 'OK %: %', p_nome, p_obtido;
end $$;
-- Tenta a senha e diz o resultado. Devolve 'erradas/faltam', ou por que nem tentou.
create function pg_temp.tentar(p_conta text, p_endereco text, p_resultado text default 'errada') returns text language plpgsql as $$
declare v jsonb := public.login_reservar(p_conta || '@teste.local', p_endereco, 'teste');
begin
  if not (v ->> 'permitido')::boolean then return 'parou: ' || (v ->> 'motivo') || coalesce(' ' || (v ->> 'remaining_seconds'), ''); end if;
  v := public.login_concluir((v ->> 'reserva')::uuid, p_resultado);
  return (v ->> 'attempts') || '/' || coalesce(v ->> 'remaining_attempts', 'bloqueou ' || (v ->> 'motivo') || ' ' || (v ->> 'remaining_seconds'));
end $$;
-- `now()` nao anda dentro da transacao: quem anda para tras sao as tentativas.
create function pg_temp.passou(p interval) returns void language sql volatile as $$ update public.login_attempts set created_at = created_at - p where email like '%@teste.local' $$;
create function pg_temp.quinto(p_conta text, p_endereco text) returns text language plpgsql as $$
declare v text;
begin
  for i in 1..5 loop v := pg_temp.tentar(p_conta, p_endereco); end loop; return v;
end $$;

do $teste$
declare
  v    text;
  v_id uuid;
  v_n  bigint;
begin
  if to_regprocedure('public.login_reservar(text,text,text)') is null then
    raise notice 'PULADO: 20261227120000 ainda nao aplicada neste banco';
    return;
  end if;

  -- ---- 1. conta + endereco ------------------------------------------------------------------
  perform pg_temp.cobrar('primeiro erro', pg_temp.tentar('ana', '192.0.2.1'), '1/4');
  perform pg_temp.tentar('ana', '192.0.2.1'); perform pg_temp.tentar('ana', '192.0.2.1');
  perform pg_temp.cobrar('quarto erro', pg_temp.tentar(' ANA', '192.0.2.1'), '4/1');
  perform pg_temp.cobrar('quinto bloqueia 1 minuto', pg_temp.tentar('ana', '192.0.2.1'), '5/bloqueou conta_e_endereco 60');
  perform pg_temp.cobrar('bloqueado nem tenta, nem conta', pg_temp.tentar('ana', '192.0.2.1'), 'parou: conta_e_endereco 60');
  perform pg_temp.cobrar('a dona entra do endereco dela', pg_temp.tentar('ana', '192.0.2.2', 'certa'), '0/5');
  perform pg_temp.cobrar('o acerto dela nao solta quem errou', pg_temp.tentar('ana', '192.0.2.1'), 'parou: conta_e_endereco 60');
  perform pg_temp.cobrar('o mesmo endereco segue nas outras contas', pg_temp.tentar('bia', '192.0.2.1'), '1/4');
  perform pg_temp.passou('61 seconds');
  perform pg_temp.cobrar('vencido o minuto, o erro seguinte dobra', pg_temp.tentar('ana', '192.0.2.1'), '6/bloqueou conta_e_endereco 120');
  for i in 1..6 loop perform pg_temp.passou('31 minutes'); v := pg_temp.tentar('ana', '192.0.2.1'); end loop;
  perform pg_temp.cobrar('o maximo e meia hora', v, '12/bloqueou conta_e_endereco 1800');
  perform pg_temp.passou('31 minutes');
  perform pg_temp.cobrar('acertou: volta ao zero', pg_temp.tentar('ana', '192.0.2.1', 'certa') || ' ' || pg_temp.tentar('ana', '192.0.2.1'), '0/5 1/4');

  -- ---- 2. a conta inteira, so com 20 erros de varios enderecos em 15 minutos ----------------------
  for i in 11..13 loop perform pg_temp.quinto('caio', '192.0.2.' || i); end loop;
  perform pg_temp.cobrar('15 erros de 3 enderecos nao travam a conta', pg_temp.tentar('caio', '192.0.2.99'), '1/4');
  for i in 14..14 loop for j in 1..3 loop perform pg_temp.tentar('caio', '192.0.2.' || i); end loop; end loop;
  perform pg_temp.cobrar('o vigesimo trava a conta toda', pg_temp.tentar('caio', '192.0.2.14'), '4/bloqueou conta 900');
  perform pg_temp.cobrar('de qualquer endereco', pg_temp.tentar('caio', '192.0.2.200'), 'parou: conta 900');
  perform pg_temp.cobrar('fica registrado que a conta foi bloqueada', (select failed_attempts || ' ' || (locked_until > now()) from public.account_lockouts where email = 'caio@teste.local'), '20 true');
  perform pg_temp.passou('16 minutes');
  perform pg_temp.cobrar('a janela anda e a conta solta', pg_temp.tentar('caio', '192.0.2.200', 'certa'), '0/5');

  -- ---- 3. o endereco, em qualquer conta ---------------------------------------------------------------
  for i in 1..30 loop perform pg_temp.tentar('x' || i, '192.0.2.50'); end loop;
  perform pg_temp.cobrar('trinta erros do mesmo endereco param o endereco', pg_temp.tentar('nova', '192.0.2.50'), 'parou: endereco');
  perform pg_temp.cobrar('e so ele', pg_temp.tentar('nova', '192.0.2.51'), '1/4');

  -- ---- 3a. de onde a conta ja entrou, valem so os cinco erros dali -----------------------------------------
  perform pg_temp.cobrar('hugo entra de casa', pg_temp.tentar('hugo', '192.0.2.70', 'certa'), '0/5');
  for i in 71..74 loop v := pg_temp.quinto('hugo', '192.0.2.' || i); end loop;
  perform pg_temp.cobrar('ataque de fora fecha a conta', v, '5/bloqueou conta 900');
  perform pg_temp.cobrar('para quem chega de lugar novo', pg_temp.tentar('hugo', '192.0.2.75'), 'parou: conta 900');
  perform pg_temp.cobrar('de casa, ela ve a conta aberta', public.login_situacao('hugo@teste.local', '192.0.2.70') - 'attempts', '{"locked": false, "remaining_attempts": 5}'::jsonb);
  perform pg_temp.cobrar('de casa, errar continua contando', pg_temp.quinto('hugo', '192.0.2.70'), '5/bloqueou conta_e_endereco 60');
  perform pg_temp.passou('61 seconds');
  perform pg_temp.cobrar('de casa, ela entra', pg_temp.tentar('hugo', '192.0.2.70', 'certa'), '0/5');

  perform pg_temp.tentar('iris', '192.0.2.80', 'certa');
  for i in 1..30 loop perform pg_temp.tentar('y' || i, '192.0.2.80'); end loop;
  perform pg_temp.cobrar('escritorio com trinta erros: conta sem historico ali para', pg_temp.tentar('novata', '192.0.2.80'), 'parou: endereco');
  perform pg_temp.cobrar('quem entra sempre dali entra', pg_temp.tentar('iris', '192.0.2.80', 'certa'), '0/5');
  perform pg_temp.cobrar('com os cinco erros de sempre', pg_temp.quinto('iris', '192.0.2.80') || ' ' || pg_temp.tentar('iris', '192.0.2.80'), '5/bloqueou conta_e_endereco 60 parou: conta_e_endereco 60');

  insert into public.login_attempts (email, ip_address, success) values ('julia@teste.local', '2001:db8:7:7::5', true);
  perform pg_temp.cobrar('acerto antigo, sem rede gravada, conta pela rede do endereco', (select string_agg(public.login_rede_conhecida('julia@teste.local', x)::text, ' ' order by n)
    from unnest(array['2001:db8:7:7::/64', '2001:db8:7:8::/64']) with ordinality t(x, n)), 'true false');
  perform pg_temp.tentar('julia', '0.0.0.0', 'certa'); perform pg_temp.tentar('julia', null, 'certa');
  perform pg_temp.cobrar('sem saber de onde veio, nao e conhecido', public.login_rede_conhecida('julia@teste.local', '0.0.0.0') or public.login_rede_conhecida('julia@teste.local', 'desconhecido'), false);
  perform pg_temp.passou('31 days');
  perform pg_temp.cobrar('depois de trinta dias deixa de valer', public.login_rede_conhecida('julia@teste.local', '2001:db8:7:7::/64') or public.login_rede_conhecida('iris@teste.local', '192.0.2.80'), false);

  -- ---- 3b. IPv6: trocar de endereco dentro da mesma rede nao escapa nem trava a conta alheia ---------------
  perform pg_temp.cobrar('o que e o mesmo endereco', (select string_agg(coalesce(public.login_rede(x), 'nulo'), ' ' order by n) from unnest(array['192.0.2.1', '::ffff:192.0.2.1', '2001:db8:1:2::1', '2001:DB8:1:2:ffff:1:2:3', '2001:db8:1:3::1', 'nao-e-ip', '', null]) with ordinality t(x, n)),
    '192.0.2.1 192.0.2.1 2001:db8:1:2::/64 2001:db8:1:2::/64 2001:db8:1:3::/64 nao-e-ip desconhecido desconhecido');
  for i in 1..5 loop v := pg_temp.tentar('gil', '2001:db8:1:2::' || i); end loop;
  perform pg_temp.cobrar('cinco enderecos da mesma rede sao um so', v, '5/bloqueou conta_e_endereco 60');
  for i in 6..40 loop v := pg_temp.tentar('gil', '2001:db8:1:2::' || i); end loop;
  perform pg_temp.cobrar('insistir trocando de endereco continua parado', v, 'parou: conta_e_endereco 60');
  perform pg_temp.cobrar('e a dona entra da rede dela', pg_temp.tentar('gil', '2001:db8:9:9::1', 'certa'), '0/5');
  perform pg_temp.cobrar('o endereco completo fica no registro', (select count(distinct ip_address) from public.login_attempts where email = 'gil@teste.local' and not success), 5::bigint);

  -- ---- 4. Auth fora do ar, reserva sem conclusao e conclusao repetida ------------------------------------
  for i in 1..8 loop v := pg_temp.tentar('davi', '192.0.2.60', 'indisponivel'); end loop;
  perform pg_temp.cobrar('Auth fora do ar nao conta', v, '0/5');
  for i in 1..5 loop v_id := (public.login_reservar('eva@teste.local', '192.0.2.61') ->> 'reserva')::uuid; end loop;
  perform pg_temp.cobrar('cinco em curso ja ocupam o limite', pg_temp.tentar('eva', '192.0.2.61'), 'parou: conta_e_endereco 60');
  perform pg_temp.cobrar('a que estava certa entra e libera', public.login_concluir(v_id, 'certa') ->> 'attempts', '0');
  begin
    perform public.login_concluir(v_id, 'errada');
    raise exception 'FALHA: concluiu a mesma reserva duas vezes';
  exception when no_data_found then raise notice 'OK reserva se conclui uma vez so';
  end;
  begin
    perform public.login_concluir(gen_random_uuid(), 'conferindo');
    raise exception 'FALHA: aceitou situacao invalida';
  exception when invalid_parameter_value then raise notice 'OK situacao invalida recusada';
  end;

  -- ---- 5. registro, trilha e acesso -------------------------------------------------------------------------
  perform pg_temp.cobrar('acerto e erro no registro', (select string_agg(success || ':' || situacao, ' ' order by situacao) from (select distinct success, situacao from public.login_attempts where email = 'eva@teste.local') t),
    'true:certa false:conferindo');
  select count(*) into v_n from public.call_control_audit_logs where details ->> 'table' = 'login_attempts' and details -> 'old_data' ->> 'email' = 'eva@teste.local';
  perform pg_temp.cobrar('concluir nao enche a trilha', v_n, 0::bigint);
  update public.login_attempts set success = false where id = v_id;
  select count(*) into v_n from public.call_control_audit_logs where details ->> 'table' = 'login_attempts' and details -> 'old_data' ->> 'email' = 'eva@teste.local';
  perform pg_temp.cobrar('reescrever depois fica na trilha', v_n, 1::bigint);
  perform pg_temp.cobrar('so o servidor chama', (select string_agg(r || ':' || has_function_privilege(r, f, 'execute'), ' ' order by r, f) from unnest(array['anon', 'authenticated', 'service_role']) r,
    unnest(array['public.login_reservar(text,text,text)', 'public.login_concluir(uuid,text)', 'public.login_situacao(text,text)']) f),
    'anon:false anon:false anon:false authenticated:false authenticated:false authenticated:false service_role:true service_role:true service_role:true');
  perform pg_temp.cobrar('ninguem de fora pergunta de onde a conta entra', has_function_privilege('anon', 'public.login_rede_conhecida(text,text)', 'execute') or has_function_privilege('authenticated', 'public.login_rede_conhecida(text,text)', 'execute'), false);

  raise notice 'OK login_por_conta_e_endereco: todos os casos';
end
$teste$;

rollback;
