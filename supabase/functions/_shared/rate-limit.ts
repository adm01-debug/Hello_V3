// Database-backed rate limiter for edge functions
// Uses the public.check_rate_limit() DB function for persistence across cold starts

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { chaveServico } from "./chaves.ts";

export interface RateLimitResult {
  allowed: boolean;
  remaining?: number;
  retryAfter?: number;
  reason?: string;
}

export interface RateLimitOptions {
  /**
   * Comportamento quando o banco nao responde.
   * `allow` (default) preserva a disponibilidade; `deny` protege endpoints que
   * gastam dinheiro (credito de IA, cota de e-mail) contra oscilacao do banco.
   */
  onError?: 'allow' | 'deny';
}

/**
 * Check rate limit using persistent DB function.
 * Falls back to allowing if DB is unreachable (fail-open for availability),
 * exceto quando `options.onError === 'deny'`.
 */
export async function checkRateLimitDB(
  ipAddress: string,
  endpoint: string,
  userId?: string,
  options: RateLimitOptions = {}
): Promise<RateLimitResult> {
  const onError = options.onError ?? 'allow';
  const onFailure = (): RateLimitResult =>
    onError === 'deny'
      ? { allowed: false, reason: 'rate_limit_unavailable', retryAfter: 60 }
      : { allowed: true };

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = chaveServico();
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data, error } = await supabase.rpc('check_rate_limit', {
      _ip_address: ipAddress,
      _endpoint: endpoint,
      _user_id: userId || null,
    });

    if (error) {
      console.error('[rate-limit] DB check failed:', error.message);
      return onFailure();
    }

    if (!data.allowed) {
      // Log blocked request in background
      supabase.from('rate_limit_logs').insert({
        user_id: userId || null,
        ip_address: ipAddress,
        endpoint: endpoint,
        is_blocked: true,
        block_reason: data.reason || 'Rate limit exceeded',
        request_count: data.remaining === 0 ? 1 : 0 // heuristic
      }).then(() => {}, (err) => console.error('[rate-limit] Log insert failed:', err));
    }

    return {
      allowed: data.allowed,
      remaining: data.remaining,
      retryAfter: data.retry_after,
      reason: data.reason,
    };
  } catch (err) {
    console.error('[rate-limit] Unexpected error:', err);
    return onFailure();
  }
}

/**
 * Extract client IP from request headers.
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  const realIp = req.headers.get('x-real-ip');
  return realIp || (forwarded ? forwarded.split(',')[0].trim() : '0.0.0.0');
}
