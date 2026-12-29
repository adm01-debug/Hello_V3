-- Porta `indicadores-360` do Hello V3: quem pode e quem nao pode.
--
-- Roda no job "Banco descartavel - apply + RLS". Auto-pula se a migration ainda
-- nao estiver registrada no livro de migrations.
-- Tudo que escreve fica dentro de transacao revertida: o teste nao deixa rastro.
begin;

do $$
begin
  if not exists (
    select 1 from public.schema_migrations where version = '20261229180000'
  ) then
    raise notice 'porta indicadores-360 ainda nao registrada; nada a conferir';
    return;
  end if;

  -- 1. A tabela de chaves nao e legivel pelo cliente; a porta e chamavel pela chave publica.
  if has_table_privilege('anon', 'public.indicadores_360_chaves', 'SELECT') then
    raise exception 'FALHA 1: anon consegue ler a tabela de chaves';
  end if;
  if has_table_privilege('authenticated', 'public.indicadores_360_chaves', 'SELECT') then
    raise exception 'FALHA 2: usuario logado consegue ler a tabela de chaves';
  end if;
  if not has_function_privilege('anon', 'public.indicadores_360_hello(text)', 'EXECUTE') then
    raise exception 'FALHA 3: a porta nao esta liberada para a chave publica do projeto';
  end if;

  -- 2. Chave vazia e chave inventada recusam.
  begin
    perform public.indicadores_360_hello('');
    raise exception 'FALHA 4: chave vazia foi aceita';
  exception when insufficient_privilege then
    null;
  end;
  begin
    perform public.indicadores_360_hello('chave-que-nao-existe');
    raise exception 'FALHA 5: chave inventada foi aceita';
  exception when insufficient_privilege then
    null;
  end;

  -- 3. Chave valida devolve o contrato e o item aparece quando ha dado.
  insert into public.indicadores_360_chaves (nome, chave_hash)
  values ('promo-360 (teste)', encode(extensions.digest('chave-de-teste', 'sha256'), 'hex'));

  if (public.indicadores_360_hello('chave-de-teste') ->> 'contrato_versao') is distinct from '1' then
    raise exception 'FALHA 6: a resposta nao trouxe contrato_versao = 1';
  end if;
  if (public.indicadores_360_hello('chave-de-teste') ->> 'fonte') is distinct from 'hello' then
    raise exception 'FALHA 7: a resposta nao se identifica como fonte hello';
  end if;
  if jsonb_typeof(public.indicadores_360_hello('chave-de-teste') -> 'itens') is distinct from 'array' then
    raise exception 'FALHA 8: itens nao e uma lista';
  end if;

  -- Antes da data de estreia (Q51/Q55) a porta nao serve dado: itens vazio.
  if jsonb_array_length(public.indicadores_360_hello('chave-de-teste') -> 'itens') <> 0
     and (public.indicadores_360_hello('chave-de-teste') ->> 'data_de_estreia')::date > (now() AT TIME ZONE 'America/Sao_Paulo')::date then
    raise exception 'FALHA 9: a porta serviu dado antes da data de estreia';
  end if;

  -- Depois da estreia, ligacao perdida aparece. Grava no dia de referencia da porta
  -- (nunca antes da estreia) para o teste valer sem depender do calendario.
  -- call_sessions recusa delete por regra do dono; a transacao revertida desfaz o insert.
  insert into public.call_sessions (status, direction, started_at)
  values ('missed', 'inbound',
          GREATEST((now() AT TIME ZONE 'America/Sao_Paulo')::date, DATE '2027-01-05')::timestamp AT TIME ZONE 'America/Sao_Paulo');

  if not exists (
    select 1
      from jsonb_array_elements(public.indicadores_360_hello('chave-de-teste') -> 'itens') as i
     where i ->> 'codigo' = 'P09.F1.I05'
       and (i ->> 'valor')::numeric >= 1
  ) then
    raise exception 'FALHA 10: ligacao perdida gravada nao apareceu na porta';
  end if;

  -- 4. Chave desativada e chave vencida param de funcionar.
  update public.indicadores_360_chaves set ativo = false where nome = 'promo-360 (teste)';
  begin
    perform public.indicadores_360_hello('chave-de-teste');
    raise exception 'FALHA 11: chave desativada continuou aceita';
  exception when insufficient_privilege then
    null;
  end;

  update public.indicadores_360_chaves
     set ativo = true, expira_em = now() - interval '1 day'
   where nome = 'promo-360 (teste)';
  begin
    perform public.indicadores_360_hello('chave-de-teste');
    raise exception 'FALHA 12: chave vencida continuou aceita';
  exception when insufficient_privilege then
    null;
  end;
end $$;

rollback;
