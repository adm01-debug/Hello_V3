-- Porta `indicadores-360` do Hello V3: quem pode e quem nao pode.
--
-- Roda no job "Banco descartavel - apply + RLS". Auto-pula se a migration
-- ainda nao estiver registrada (o job de apply roda antes do de verificar).
begin;

do $$
begin
  if not exists (
    select 1 from supabase_migrations.schema_migrations
     where version like '20261229180000%'
  ) then
    raise notice 'FALHA 0: migration da porta ainda nao registrada; nada a conferir';
  end if;
end $$;

-- 1. A tabela de chaves nao e legivel pelo cliente.
do $$
begin
  if has_table_privilege('anon', 'public.indicadores_360_chaves', 'SELECT') then
    raise exception 'FALHA 1: anon consegue ler a tabela de chaves';
  end if;
  if has_table_privilege('authenticated', 'public.indicadores_360_chaves', 'SELECT') then
    raise exception 'FALHA 2: usuario logado consegue ler a tabela de chaves';
  end if;
  if not has_table_privilege('anon', 'public.indicadores_360_hello(text)', 'EXECUTE') then
    raise exception 'FALHA 3: a porta nao esta liberada para a chave publica do projeto (o Promo 360 nao conseguiria chamar)';
  end if;
end $$;

-- 2. Sem chave, sem dado: chave vazia e chave inventada recusam.
do $$
declare v_ok boolean;
begin
  begin
    perform public.indicadores_360_hello('');
    raise exception 'FALHA 4: chave vazia foi aceita';
  exception when insufficient_privilege then
    null;  -- esperado
  end;

  begin
    perform public.indicadores_360_hello('chave-que-nao-existe');
    raise exception 'FALHA 5: chave inventada foi aceita';
  exception when insufficient_privilege then
    null;  -- esperado
  end;

  -- 3. Chave valida responde o contrato; sem dado no recorte, itens vazio.
  insert into public.indicadores_360_chaves (nome, chave_hash)
  values ('promo-360 (teste)', encode(extensions.digest('chave-de-teste', 'sha256'), 'hex'));

  select public.indicadores_360_hello('chave-de-teste') ? 'itens'
     and public.indicadores_360_hello('chave-de-teste') ->> 'fonte' = 'hello'
     and public.indicadores_360_hello('chave-de-teste') ->> 'contrato_versao' = '1'
    into v_ok;
  if not v_ok then
    raise exception 'FALHA 6: chave valida nao devolveu o contrato (itens/fonte/contrato_versao)';
  end if;

  -- 4. Chave desativada para de funcionar na hora.
  update public.indicadores_360_chaves set ativo = false where nome = 'promo-360 (teste)';
  begin
    perform public.indicadores_360_hello('chave-de-teste');
    raise exception 'FALHA 7: chave desativada continuou aceita';
  exception when insufficient_privilege then
    null;  -- esperado
  end;
end $$;

rollback;
