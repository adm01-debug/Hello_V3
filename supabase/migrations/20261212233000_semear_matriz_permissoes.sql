-- Etapa 302 -- semear a matriz de permissoes (permissions / role_permissions).
--
-- Causa: o seed da migration 20251231115936 nao esta em producao. Medido em
-- 2026-12-12: public.permissions = 0 linhas e public.role_permissions = 0 linhas,
-- embora public.user_roles tenha 5 vinculos ativos. Efeito funcional:
-- usePermissions() devolve lista vazia e todo <PermissionGate> fecha, escondendo
-- acoes reais de admin -- "coaching.manage" em CoachingAssignmentsPanel e
-- "extensions.bulk-offline" em ExtensionsAdmin. A tela Permissoes tambem abre
-- sem nenhuma permissao para listar.
--
-- Correcao: reaplicar as 21 permissoes do seed original, acrescentar a permissao
-- que o codigo ja consome e que nunca existiu (extensions.bulk-offline) e
-- reconstruir os vinculos. Tudo idempotente: ON CONFLICT DO NOTHING, nenhum
-- DELETE, reexecutar nao duplica nem remove o que existir.

INSERT INTO public.permissions (name, description, module, action) VALUES
  ('users.view', 'Visualizar usuários', 'users', 'view'),
  ('users.create', 'Criar usuários', 'users', 'create'),
  ('users.edit', 'Editar usuários', 'users', 'edit'),
  ('users.delete', 'Excluir usuários', 'users', 'delete'),
  ('roles.manage', 'Gerenciar roles', 'roles', 'manage'),
  ('contacts.view', 'Visualizar contatos', 'contacts', 'view'),
  ('contacts.edit', 'Editar contatos', 'contacts', 'edit'),
  ('contacts.delete', 'Excluir contatos', 'contacts', 'delete'),
  ('calls.view', 'Visualizar chamadas', 'calls', 'view'),
  ('calls.manage', 'Gerenciar chamadas', 'calls', 'manage'),
  ('reports.view', 'Visualizar relatórios', 'reports', 'view'),
  ('reports.export', 'Exportar relatórios', 'reports', 'export'),
  ('settings.view', 'Visualizar configurações', 'settings', 'view'),
  ('settings.edit', 'Editar configurações', 'settings', 'edit'),
  ('security.view', 'Visualizar segurança', 'security', 'view'),
  ('security.manage', 'Gerenciar segurança', 'security', 'manage'),
  ('audit.view', 'Visualizar auditoria', 'audit', 'view'),
  ('dialer.use', 'Usar discador', 'dialer', 'use'),
  ('dialer.manage', 'Gerenciar discador', 'dialer', 'manage'),
  ('coaching.view', 'Visualizar coaching', 'coaching', 'view'),
  ('coaching.manage', 'Gerenciar coaching', 'coaching', 'manage'),
  ('extensions.bulk-offline', 'Marcar extensões offline em massa', 'extensions', 'bulk-offline')
ON CONFLICT (name) DO NOTHING;

-- admin herda a matriz inteira, inclusive permissoes criadas depois desta migration
INSERT INTO public.role_permissions (role, permission_id)
SELECT 'admin', id FROM public.permissions
ON CONFLICT (role, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'supervisor', id FROM public.permissions
WHERE name IN (
  'users.view', 'contacts.view', 'contacts.edit', 'calls.view', 'calls.manage',
  'reports.view', 'reports.export', 'coaching.view', 'coaching.manage',
  'dialer.use', 'dialer.manage', 'settings.view'
)
ON CONFLICT (role, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role, permission_id)
SELECT 'agent', id FROM public.permissions
WHERE name IN ('contacts.view', 'calls.view', 'coaching.view', 'dialer.use')
ON CONFLICT (role, permission_id) DO NOTHING;
