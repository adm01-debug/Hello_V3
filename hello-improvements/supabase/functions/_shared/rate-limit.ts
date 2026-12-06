/**
 * ✅ RATE LIMITER
 */

interface RateLimitConfig {
  interval: number
  maxRequests: number
}

const cache = new Map<string, { count: number; resetAt: number }>()

export async function rateLimit(
  key: string,
  config: RateLimitConfig
): Promise<{ success: boolean; remaining: number }> {
  const now = Date.now()
  const record = cache.get(key)
  
  if (!record || now > record.resetAt) {
    cache.set(key, {
      count: 1,
      resetAt: now + config.interval,
    })
    return { success: true, remaining: config.maxRequests - 1 }
  }
  
  if (record.count >= config.maxRequests) {
    return { success: false, remaining: 0 }
  }
  
  record.count++
  return { success: true, remaining: config.maxRequests - record.count }
}
