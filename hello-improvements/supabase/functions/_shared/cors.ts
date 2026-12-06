/**
 * ✅ CORS SEGURO PARA EDGE FUNCTIONS
 * Substitui '*' por domínios específicos
 */

// ✅ Lista de origens permitidas
const ALLOWED_ORIGINS = [
  'http://localhost:8080',
  'http://localhost:3000',
  'https://hello.yourdomain.com',
  'https://app.yourdomain.com',
  // Adicione seus domínios de produção aqui
]

/**
 * Gera headers CORS seguros baseados na origem da request
 */
export function getCorsHeaders(origin: string | null): Record<string, string> {
  const isAllowed = origin && ALLOWED_ORIGINS.includes(origin)
  
  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Headers': 
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400', // 24 horas
  }
}

/**
 * Handler para requests OPTIONS (preflight)
 */
export function handleCorsPreflightRequest(req: Request): Response {
  const origin = req.headers.get('origin')
  const headers = getCorsHeaders(origin)
  
  return new Response(null, {
    status: 204,
    headers,
  })
}

/**
 * Adiciona headers CORS a uma response
 */
export function addCorsHeaders(
  response: Response, 
  origin: string | null
): Response {
  const headers = new Headers(response.headers)
  const corsHeaders = getCorsHeaders(origin)
  
  Object.entries(corsHeaders).forEach(([key, value]) => {
    headers.set(key, value)
  })
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

/**
 * Exemplo de uso em Edge Function:
 * 
 * serve(async (req) => {
 *   // Handle CORS preflight
 *   if (req.method === 'OPTIONS') {
 *     return handleCorsPreflightRequest(req)
 *   }
 *   
 *   // ... sua lógica ...
 *   
 *   const response = new Response(JSON.stringify(data))
 *   return addCorsHeaders(response, req.headers.get('origin'))
 * })
 */
