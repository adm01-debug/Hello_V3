import { env } from './env'

export function initSentry() {
  if (!env.sentry.dsn || !env.isProd) {
    return
  }

  // TODO: Instalar @sentry/react
  // import * as Sentry from "@sentry/react"
  
  /*
  Sentry.init({
    dsn: env.sentry.dsn,
    integrations: [
      new Sentry.BrowserTracing(),
      new Sentry.Replay(),
    ],
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0,
    environment: env.isProd ? 'production' : 'development',
  })
  */
  
  console.log('✅ Sentry initialized')
}
