import { Card as UICard, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'

interface CardProps {
  title: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function Card({ title, description, children, className }: CardProps) {
  return (
    <UICard className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </UICard>
  )
}
