import { sleep } from './utils-helpers'
import { logger } from './logger'

interface RetryOptions {
  maxAttempts?: number
  baseDelay?: number
  maxDelay?: number
}

export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { maxAttempts = 3, baseDelay = 1000, maxDelay = 10000 } = options

  let lastError: Error

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error as Error
      
      if (attempt === maxAttempts) {
        break
      }

      const delay = Math.min(baseDelay * Math.pow(2, attempt - 1), maxDelay)
      logger.warn(`Retry attempt ${attempt}/${maxAttempts} after ${delay}ms`)
      await sleep(delay)
    }
  }

  throw lastError!
}
