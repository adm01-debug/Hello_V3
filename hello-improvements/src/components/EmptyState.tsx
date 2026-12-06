/**
 * ✅ COMPONENTE EMPTY STATE
 * Estado vazio reutilizável para listas
 */

import { ReactNode } from 'react'
import { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  action?: {
    label: string
    onClick: () => void
    icon?: LucideIcon
  }
}

export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  action 
}: EmptyStateProps): ReactNode {
  return (
    <div className="flex min-h-[400px] items-center justify-center p-8">
      <div className="text-center max-w-md">
        <Icon className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-semibold">
          {title}
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          {description}
        </p>
        {action && (
          <Button 
            onClick={action.onClick}
            className="mt-6"
          >
            {action.icon && <action.icon className="mr-2 h-4 w-4" />}
            {action.label}
          </Button>
        )}
      </div>
    </div>
  )
}

// ✅ Exemplo de uso:
// <EmptyState
//   icon={Phone}
//   title="Nenhuma chamada ainda"
//   description="Comece fazendo sua primeira chamada para ver o histórico aqui"
//   action={{
//     label: "Fazer Chamada",
//     onClick: () => navigate('/calls'),
//     icon: Phone
//   }}
// />
