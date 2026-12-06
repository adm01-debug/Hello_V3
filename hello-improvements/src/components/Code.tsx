import { cn } from '@/lib/utils'

export function Code({ children, className }: { children: string; className?: string }) {
  return (
    <code className={cn('rounded bg-muted px-1.5 py-0.5 font-mono text-sm', className)}>
      {children}
    </code>
  )
}
