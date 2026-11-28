-- Etapa 091 — medicao (somente leitura) de quem usa o papel `viewer`.
-- Roda no modo=verificar do migrations.yml. Nao altera nada: so SELECT no catalogo
-- e em user_roles. A saida alimenta a decisao de (a) implementar o papel no banco
-- ou (b) remover o papel do enum e da interface.
\echo 'probe_091: distribuicao de papeis ativos em user_roles'
SELECT role::text AS papel, count(*) AS total
FROM public.user_roles
WHERE is_active
GROUP BY 1
ORDER BY 2 DESC;

\echo 'probe_091: quantos usuarios tem viewer ATIVO (a decisao depende deste numero)'
SELECT count(DISTINCT user_id) AS usuarios_viewer_ativo
FROM public.user_roles
WHERE is_active AND role::text = 'viewer';

\echo 'probe_091: usuarios cujo UNICO papel ativo e viewer (esses so leem, hoje)'
SELECT count(*) AS somente_viewer
FROM (
  SELECT user_id
  FROM public.user_roles
  WHERE is_active
  GROUP BY user_id
  HAVING bool_and(role::text = 'viewer')
) s;

\echo 'probe_091: policies que mencionam viewer e o que elas fazem'
SELECT tablename, policyname, cmd,
       array_to_string(roles, ',') AS papeis_da_policy,
       (coalesce(qual, '') LIKE '%viewer%') AS no_using,
       (coalesce(with_check, '') LIKE '%viewer%') AS no_check
FROM pg_policies
WHERE schemaname = 'public' AND (coalesce(qual, '') || coalesce(with_check, '')) LIKE '%viewer%'
ORDER BY tablename, policyname;

\echo 'probe_091: funcoes public que mencionam viewer (esperado: 0 antes da etapa)'
SELECT count(*) AS funcoes_com_viewer
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.prosrc LIKE '%viewer%';
