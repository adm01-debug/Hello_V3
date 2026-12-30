    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    select '00000000-0000-0000-0000-00000000f1f1'::uuid,
           '00000000-0000-0000-0000-000000000000'::uuid,
           'authenticated', 'authenticated', 'fixture-admin@local.invalid', 'x',
           now(), now(), now()
    where not exists (select 1 from auth.users);

    insert into auth.identities (id, user_id, provider_id, provider, identity_data,
                                 last_sign_in_at, created_at, updated_at)
    select gen_random_uuid(), u.id, u.id::text, 'email',
           jsonb_build_object('sub', u.id::text, 'email', u.email),
           now(), now(), now()
    from auth.users u
    where not exists (select 1 from auth.identities i where i.user_id = u.id);

    -- Esta passada roda antes das migrations (user_profiles ainda nao existe) e
    -- de novo depois da fila inteira; sem a guarda, a primeira aborta o bloco.
    do $fix$
    begin
      if to_regclass('public.user_profiles') is not null then
        insert into public.user_profiles (id, email)
        select u.id, u.email from auth.users u
        where u.email is not null
          and not exists (select 1 from public.user_profiles up where up.id = u.id);
      end if;
    end $fix$;

    -- current_stage tem CHECK de dominios (adoption/at_risk/expansion/growth);
    -- qualquer outro valor aborta a fixture inteira.
    insert into public.accounts (name, current_stage)
    select 'fixture conta', 'growth'
    where not exists (select 1 from public.accounts);

    -- Os testes de RLS que simulam admin leem public.user_roles da fixture.
    insert into public.user_roles (user_id, role, is_active)
    select u.id, r.role, true
    from auth.users u
    cross join (values ('admin'::public.app_role), ('supervisor'::public.app_role)) as r(role)
    where u.email = 'fixture-admin@local.invalid'
      and not exists (
        select 1 from public.user_roles ur
        where ur.user_id = u.id and ur.role = r.role and coalesce(ur.is_active, true));

    -- Segundo usuario sem papel: os testes de RLS comparam o que o admin ve com
    -- o que o usuario comum ve. Com um unico usuario eles abortam no \gset.
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, created_at, updated_at)
    select '00000000-0000-0000-0000-00000000f2f2'::uuid,
           '00000000-0000-0000-0000-000000000000'::uuid,
           'authenticated', 'authenticated', 'fixture-user@local.invalid', 'x',
           now(), now() + interval '1 second', now() + interval '1 second'
    where not exists (select 1 from auth.users where email = 'fixture-user@local.invalid');

    insert into auth.identities (id, user_id, provider_id, provider, identity_data,
                                 last_sign_in_at, created_at, updated_at)
    select gen_random_uuid(), u.id, u.id::text, 'email',
           jsonb_build_object('sub', u.id::text, 'email', u.email),
           now(), now(), now()
    from auth.users u
    where u.email = 'fixture-user@local.invalid'
      and not exists (select 1 from auth.identities i where i.user_id = u.id);

    -- Linha minima nas tabelas de cliente: os gates que comparam "o que o admin
    -- ve" com "o que o usuario comum ve" precisam de pelo menos 1 linha, senao
    -- o teste morre em 'leu 0 linhas' e nao prova nada sobre a policy.
    insert into public.contacts (name, phone, email)
    select 'Contato fixture', '+5500000000100', 'contato-fixture@local.invalid'
    where not exists (select 1 from public.contacts);

    insert into public.conversations (channel, status, subject)
    select 'whatsapp', 'open', 'Conversa fixture'
    where not exists (select 1 from public.conversations);

    insert into public.call_sessions (caller_name, agent_name, status)
    select 'Chamador fixture', 'Agente fixture', 'active'
    where not exists (select 1 from public.call_sessions);

    -- A stack real cria estes buckets pela API de Storage; as migrations so
    -- declaram as policies deles. Sem a linha do bucket o teste de policies
    -- falha na FK antes de exercitar a RLS.
    insert into storage.buckets (id, name, public)
    select b, b, false from unnest(array['queue-audio', 'data-lake-exports', 'virtual-fax-docs']) as b
    where not exists (select 1 from storage.buckets x where x.id = b);
