import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
 import { buildCorsHeaders } from "../_shared/cors.ts";
 import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import {
  BitrixRequestSchema,
  paramsSchemaFor,
} from "../_shared/external-payload-schemas.ts";
import { parseNumericSafely } from "../_shared/numeric-schemas.ts";
import { assertSafeOutboundUrl, SsrfBlockedError } from "../_shared/allowed-hosts.ts";


interface BitrixRequest {
  action: 'get_contacts' | 'get_leads' | 'create_lead' | 'update_lead' | 'get_deals' | 'create_call' | 'register_call' | 'finish_call' | 'get_user' | 'get_users' | 'get_departments';
  params?: Record<string, unknown>;
}

function buildWebhookBaseUrl(rawWebhookUrl: string | undefined): URL | null {
  const value = rawWebhookUrl?.trim();
  if (!value) return null;

  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const withTrailingSlash = withProtocol.endsWith('/') ? withProtocol : `${withProtocol}/`;

  try {
    return new URL(withTrailingSlash);
  } catch {
    return null;
  }
}

 export const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
     if (!authHeader) {
       return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
         status: 401,
         headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
       });
     }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

     const { data: { user }, error: authError } = await supabase.auth.getUser();
     if (authError || !user) {
       return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
         status: 401,
         headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
       });
     }
 
     // Rate Limiting (Persistent DB-backed)
     const ip = getClientIp(req);
     const rateLimit = await checkRateLimitDB(ip, 'bitrix-api', user.id);
      if (!rateLimit.allowed) {
        return new Response(JSON.stringify({ 
          error: 'Muitas requisições. Tente novamente em alguns minutos.', 
          retryAfter: rateLimit.retryAfter 
        }), {
          status: 429,
          headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
        });
      }
 
      const requestId = req.headers.get('x-request-id') ?? crypto.randomUUID();

      let rawBody: unknown;
      try {
        rawBody = await req.json();
      } catch {
        return new Response(
          JSON.stringify({ code: "BAD_REQUEST", error: 'JSON inválido' }),
          { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }

      const envelope = await parseNumericSafely(BitrixRequestSchema, rawBody, {
        requestId,
        functionName: 'bitrix-api',
        field: 'envelope',
      });
      if (!envelope.ok) {
        return new Response(
          JSON.stringify({ code: "BAD_REQUEST", error: 'Dados inválidos', issues: envelope.error.flatten(), request_id: requestId }),
          { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json', 'x-request-id': requestId } }
        );
      }

      const { action, params: rawParams } = envelope.data;

      const paramsResult = await parseNumericSafely(
        paramsSchemaFor(action),
        rawParams ?? {},
        { requestId, functionName: 'bitrix-api', field: `params.${action}` },
      );
      if (!paramsResult.ok) {
        return new Response(
          JSON.stringify({ code: "BAD_REQUEST", error: 'Parâmetros inválidos', issues: paramsResult.error.flatten(), request_id: requestId }),
          { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json', 'x-request-id': requestId } }
        );
      }
      const params = paramsResult.data as Record<string, unknown> | undefined;

    const webhookBaseUrl = buildWebhookBaseUrl(Deno.env.get('BITRIX_WEBHOOK_URL'));
    if (!webhookBaseUrl) {
      console.error('BITRIX_WEBHOOK_URL not configured');

      if (action === 'get_user') {
        return new Response(
          JSON.stringify({ success: true, configured: false, message: 'Serviço não configurado' }),
          { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço não configurado', configured: false }),
        { status: 503, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }
    let endpoint = '';

    switch (action) {
      case 'get_contacts':
        endpoint = 'crm.contact.list';
        break;
      case 'get_leads':
        endpoint = 'crm.lead.list';
        break;
      case 'create_lead':
        endpoint = 'crm.lead.add';
        break;
      case 'update_lead':
        endpoint = 'crm.lead.update';
        break;
      case 'get_deals':
        endpoint = 'crm.deal.list';
        break;
      case 'create_call':
      case 'register_call':
        endpoint = 'telephony.externalcall.register';
        break;
      case 'finish_call':
        endpoint = 'telephony.externalcall.finish';
        break;
      case 'get_user':
        endpoint = 'user.current';
        break;
      case 'get_users':
        endpoint = 'user.get';
        break;
      case 'get_departments':
        endpoint = 'department.get';
        break;
      default:
        return new Response(
          JSON.stringify({ code: "BAD_REQUEST", error: 'Ação não suportada' }),
          { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
    }

    const url = new URL(endpoint, webhookBaseUrl).toString();
    try {
      // Webhook do Bitrix é configurado por admin; ainda assim, bloqueia loopback,
      // metadata de nuvem e domínios internos.
      assertSafeOutboundUrl(url, { allowPrivate: true });
    } catch (ssrfError) {
      if (ssrfError instanceof SsrfBlockedError) {
        return new Response(
          JSON.stringify({ error: ssrfError.message, code: ssrfError.code }),
          { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }
      throw ssrfError;
    }

    const controller = new AbortController();
    const timeoutMs = 12000;
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    let response: Response;
    try {
      const { resilientCall } = await import('../_shared/resilience.ts');
      response = await resilientCall(
        'bitrix-api',
        async () => {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params || {}),
            signal: controller.signal,
          });
          if (res.status >= 500 || res.status === 429) {
            const err = new Error(`Bitrix HTTP ${res.status}`) as Error & { status: number };
            err.status = res.status;
            throw err;
          }
          return res;
        },
        {
          retry: { retries: 2, baseDelayMs: 250, maxDelayMs: 2000 },
          breaker: { failureThreshold: 5, openDurationMs: 30_000 },
        },
      );
    } catch (fetchError) {
      const isTimeout = fetchError instanceof DOMException && fetchError.name === 'AbortError';
      const isCircuitOpen = (fetchError as Error)?.name === 'CircuitOpenError';
      const message = isCircuitOpen
        ? 'Bitrix indisponível — circuito aberto, tente em 30s'
        : isTimeout
          ? 'Tempo limite de conexão com Bitrix excedido'
          : 'Não foi possível conectar ao Bitrix';

      console.error('Bitrix request error:', message, fetchError);

      if (action === 'get_user') {
        return new Response(
          JSON.stringify({ success: true, configured: false, message }),
          { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: message, configured: true, circuit_open: isCircuitOpen }),
        {
          status: isCircuitOpen ? 503 : isTimeout ? 504 : 502,
          headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
        }
      );
    } finally {
      clearTimeout(timeoutId);
    }

    const responseText = await response.text();
    let data: Record<string, unknown>;

    try {
      data = JSON.parse(responseText) as Record<string, unknown>;
    } catch {
      console.error('Bitrix API returned non-JSON response');
      return new Response(
        JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Configuração inválida do webhook', configured: false }),
        { status: 503, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (!response.ok) {
      console.error('Bitrix HTTP error:', response.status, data);
      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: 'Erro na integração', configured: true }),
        { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (data.error) {
      console.error('Bitrix API error:', data.error);
      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: 'Erro na integração' }),
        { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, data: data.result, total: data.total }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

   } catch (error) {
     console.error('Error in bitrix-api function:', error);
     return new Response(
       JSON.stringify({ code: "INTERNAL_ERROR", error: 'Erro interno' }),
       { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
     );
   }
 };
 
 serve(handler);
