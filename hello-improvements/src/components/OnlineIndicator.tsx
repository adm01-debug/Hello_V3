import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { Wifi, WifiOff } from 'lucide-react'

export function OnlineIndicator() {
  const isOnline = useOnlineStatus()

  return (
    <div className="flex items-center gap-2 text-sm">
      {isOnline ? (
        <>
          <Wifi className="h-4 w-4 text-green-600" />
          <span className="text-green-600">Online</span>
        </>
      ) : (
        <>
          <WifiOff className="h-4 w-4 text-red-600" />
          <span className="text-red-600">Offline</span>
        </>
      )}
    </div>
  )
}
