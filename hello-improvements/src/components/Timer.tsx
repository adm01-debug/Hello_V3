import { useTimer } from '@/hooks/useTimer'
import { Button } from './ui/button'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { formatDuration } from '@/lib/utils-helpers'

export function Timer() {
  const { seconds, isRunning, start, pause, reset } = useTimer()

  return (
    <div className="flex items-center gap-2">
      <span className="text-2xl font-mono">{formatDuration(seconds)}</span>
      <Button size="sm" variant="outline" onClick={isRunning ? pause : start}>
        {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
      </Button>
      <Button size="sm" variant="outline" onClick={reset}>
        <RotateCcw className="h-4 w-4" />
      </Button>
    </div>
  )
}
