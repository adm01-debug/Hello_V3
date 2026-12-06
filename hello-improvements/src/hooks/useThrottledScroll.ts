import { useEffect } from 'react'
export function useThrottledScroll(callback: () => void, delay = 100) {
  useEffect(() => {
    let lastRun = 0
    const handleScroll = () => {
      const now = Date.now()
      if (now - lastRun >= delay) {
        callback()
        lastRun = now
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [callback, delay])
}
