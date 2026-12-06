interface RateLimitRule {
  endpoint: string
  limit: number
  window: number // seconds
}

const RATE_LIMITS: RateLimitRule[] = [
  { endpoint: '/api/calls', limit: 100, window: 60 },
  { endpoint: '/api/transcriptions', limit: 50, window: 60 },
  { endpoint: '/api/analysis', limit: 30, window: 60 },
]

export async function checkRateLimit(
  endpoint: string,
  userId: string
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const rule = RATE_LIMITS.find(r => endpoint.startsWith(r.endpoint))
  if (!rule) return { allowed: true, remaining: 999, resetAt: new Date() }

  // Check against Redis or similar
  const key = `ratelimit:${userId}:${endpoint}`
  // Implementation
  
  return {
    allowed: true,
    remaining: rule.limit,
    resetAt: new Date(Date.now() + rule.window * 1000),
  }
}
