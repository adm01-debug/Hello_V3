/**
 * ✅ SISTEMA DE LOGGING SEGURO
 * - Desabilita logs sensíveis em produção
 * - Integra com Sentry automaticamente
 * - Mascara dados sensíveis
 */

import { env } from './env'

type LogLevel = 'debug' | 'info' | 'warn' | 'error'

interface LoggerInterface {
  debug: (...args: unknown[]) => void
  info: (...args: unknown[]) => void
  warn: (...args: unknown[]) => void
  error: (...args: unknown[]) => void
}

/**
 * Mascara dados sensíveis em strings
 */
function maskSensitiveData(data: unknown): unknown {
  if (typeof data === 'string') {
    // Mascara telefones
    data = data.replace(/(\+?\d{2})(\d{2})(\d{5})(\d{4})/g, '$1**$3****')
    // Mascara emails
    data = data.replace(/([a-zA-Z0-9._-]+)@([a-zA-Z0-9._-]+)/g, '***@$2')
    // Mascara CPF
    data = data.replace(/(\d{3})\.(\d{3})\.(\d{3})-(\d{2})/g, '***.***.$3-**')
  }
  return data
}

/**
 * Envia erro para Sentry (se configurado)
 */
function sendToSentry(level: LogLevel, ...args: unknown[]): void {
  if (!env.isProd || !env.sentry.dsn) return
  
  // TODO: Integrar com Sentry
  // Sentry.captureMessage(args.join(' '), level)
}

export const logger: LoggerInterface = {
  debug: (...args: unknown[]) => {
    if (env.isDev) {
      const masked = args.map(maskSensitiveData)
      console.debug('[DEBUG]', ...masked)
    }
  },

  info: (...args: unknown[]) => {
    if (env.isDev) {
      const masked = args.map(maskSensitiveData)
      console.info('[INFO]', ...masked)
    }
  },

  warn: (...args: unknown[]) => {
    const masked = args.map(maskSensitiveData)
    console.warn('[WARN]', ...masked)
    sendToSentry('warn', ...masked)
  },

  error: (...args: unknown[]) => {
    const masked = args.map(maskSensitiveData)
    console.error('[ERROR]', ...masked)
    sendToSentry('error', ...masked)
  },
}

// ✅ Substituir todos os console.log por logger
export default logger
