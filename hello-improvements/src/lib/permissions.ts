export enum Permission {
  VIEW_CALLS = 'view_calls',
  CREATE_CALLS = 'create_calls',
  DELETE_CALLS = 'delete_calls',
  VIEW_ANALYTICS = 'view_analytics',
  MANAGE_USERS = 'manage_users',
  ADMIN = 'admin',
}

export enum Role {
  AGENT = 'agent',
  SUPERVISOR = 'supervisor',
  ADMIN = 'admin',
}

const rolePermissions: Record<Role, Permission[]> = {
  [Role.AGENT]: [Permission.VIEW_CALLS, Permission.CREATE_CALLS],
  [Role.SUPERVISOR]: [
    Permission.VIEW_CALLS,
    Permission.CREATE_CALLS,
    Permission.VIEW_ANALYTICS,
  ],
  [Role.ADMIN]: Object.values(Permission),
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role].includes(permission)
}
