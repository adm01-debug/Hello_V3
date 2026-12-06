/**
 * ✅ STATUS BADGE Component
 */

import { Badge } from '@/components/ui/badge'
import { CallStatus, Sentiment, Urgency } from '@/lib/constants'
import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: CallStatus | Sentiment | Urgency
  className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const variants: Record<string, string> = {
    // Call Status
    [CallStatus.ACTIVE]: 'bg-green-500/10 text-green-700 border-green-500/20',
    [CallStatus.COMPLETED]: 'bg-blue-500/10 text-blue-700 border-blue-500/20',
    [CallStatus.MISSED]: 'bg-yellow-500/10 text-yellow-700 border-yellow-500/20',
    [CallStatus.ABANDONED]: 'bg-red-500/10 text-red-700 border-red-500/20',
    
    // Sentiment
    [Sentiment.POSITIVE]: 'bg-green-500/10 text-green-700 border-green-500/20',
    [Sentiment.NEUTRAL]: 'bg-gray-500/10 text-gray-700 border-gray-500/20',
    [Sentiment.NEGATIVE]: 'bg-red-500/10 text-red-700 border-red-500/20',
    
    // Urgency
    [Urgency.LOW]: 'bg-gray-500/10 text-gray-700 border-gray-500/20',
    [Urgency.MEDIUM]: 'bg-yellow-500/10 text-yellow-700 border-yellow-500/20',
    [Urgency.HIGH]: 'bg-orange-500/10 text-orange-700 border-orange-500/20',
    [Urgency.CRITICAL]: 'bg-red-500/10 text-red-700 border-red-500/20',
  }

  return (
    <Badge className={cn('border', variants[status], className)}>
      {status}
    </Badge>
  )
}
