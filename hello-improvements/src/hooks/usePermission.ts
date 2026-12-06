import { useAuth } from './useAuth'
import { Permission, hasPermission } from '@/lib/permissions'

export function usePermission() {
  const { user } = useAuth()
  
  const role = user?.user_metadata?.role || 'agent'

  const can = (permission: Permission): boolean => {
    return hasPermission(role, permission)
  }

  return { can, role }
}
