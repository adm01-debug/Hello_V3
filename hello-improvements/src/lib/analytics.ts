import { env } from './env'

interface AnalyticsEvent {
  name: string
  properties?: Record<string, unknown>
}

export const analytics = {
  track: (event: AnalyticsEvent) => {
    if (!env.isProd) return
    
    // TODO: Integrar com Google Analytics ou Mixpanel
    console.log('[Analytics]', event)
  },

  page: (name: string) => {
    if (!env.isProd) return
    
    console.log('[Analytics] Page View:', name)
  },

  identify: (userId: string, traits?: Record<string, unknown>) => {
    if (!env.isProd) return
    
    console.log('[Analytics] Identify:', userId, traits)
  },
}
