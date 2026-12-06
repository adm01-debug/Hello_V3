import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  if (req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 })
  }

  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: Deno.memoryUsage(),
  }

  return new Response(JSON.stringify(health), {
    headers: { 'Content-Type': 'application/json' },
  })
})
