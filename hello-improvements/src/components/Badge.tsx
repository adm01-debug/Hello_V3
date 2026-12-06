import { Badge as UIBadge } from './ui/badge'
import { cn } from '@/lib/utils'

export function Badge({ variant = 'default', className, children, ...props }: any) {
  return <UIBadge variant={variant} className={cn(className)} {...props}>{children}</UIBadge>
}
