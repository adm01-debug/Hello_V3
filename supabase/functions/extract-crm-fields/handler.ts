import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { ExtractCrmFieldsBodySchema } from "./schema.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

// Corpo separado de `index.ts` so para ser testavel: `index.ts` chama `serve(...)`
// no topo do modulo, entao importa-lo em teste subiria uma porta de verdade.
// Nenhuma linha de logica mudou na separacao.
export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabase = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const rl = await checkRateLimitDB(getClientIp(req), 'extract-crm-fields', user.id, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), {
        status: 429, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const DEEPSEEK_API_KEY = Deno.env.get('DEEPSEEK_API_KEY');
    if (!DEEPSEEK_API_KEY) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), {
        status: 503, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Corpo que nem e JSON tem resposta propria no contrato unico (400
    // INVALID_JSON): sem o try/catch o `req.json()` estourava no catch generico
    // do handler e virava 500, como se o erro fosse do servidor.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(ExtractCrmFieldsBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;

    const { callSessionId, transcript } = parsed.data;
    const contactId = parsed.data.contactId || null;

    const adminClient = createClient(supabaseUrl, chaveServico()!);

    // Carrega contato existente (se houver) para comparar com sugestões
    let currentContact: Record<string, unknown> = {};
    if (contactId) {
      const { data } = await adminClient.from('contacts')
        .select('id, name, company, position, email, notes')
        .eq('id', contactId).maybeSingle();
      if (data) currentContact = data;
    }

    const tools = [{
      type: 'function',
      function: {
        name: 'extract_crm_fields',
        description: 'Extrai campos atualizáveis do CRM a partir da transcrição da chamada.',
        parameters: {
          type: 'object',
          properties: {
            suggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field_name: {
                    type: 'string',
                    enum: ['position', 'company', 'pain_point', 'budget', 'timeline', 'decision_maker', 'next_step', 'tags'],
                  },
                  suggested_value: { type: 'string' },
                  confidence: { type: 'number' },
                  source_quote: { type: 'string' },
                },
                required: ['field_name', 'suggested_value', 'confidence', 'source_quote'],
                additionalProperties: false,
              },
            },
          },
          required: ['suggestions'],
          additionalProperties: false,
        },
      },
    }];

    let aiResp: Response;
    try { aiResp = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: 'system', content: 'Você extrai informações estruturadas para CRM a partir de transcrições de chamadas em português brasileiro. Só inclua campos com evidência clara na transcrição. confidence ∈ [0,1]. source_quote = trecho literal.' },
          { role: 'user', content: `Contato atual:\n${JSON.stringify(currentContact)}\n\nTranscrição:\n${transcript.slice(0, 30000)}` },
        ],
        tools,
        tool_choice: { type: 'function', function: { name: 'extract_crm_fields' } },
      }),
    }); } catch (err) {
      console.error('[extract-crm-fields] IA sem resposta no prazo:', err);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }), {
        status: 503, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    if (!aiResp.ok) {
      console.error('[extract-crm-fields] AI gateway error', aiResp.status);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }), {
        status: 503, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const aiJson = await aiResp.json();
    const toolCall = aiJson.choices?.[0]?.message?.tool_calls?.[0];
    let suggestions: Array<{ field_name: string; suggested_value: string; confidence: number; source_quote: string }> = [];
    try {
      const args = toolCall ? JSON.parse(toolCall.function.arguments) : { suggestions: [] };
      suggestions = Array.isArray(args.suggestions) ? args.suggestions : [];
    } catch {
      suggestions = [];
    }

    if (suggestions.length === 0) {
      return new Response(JSON.stringify({ suggestions: [], inserted: 0 }), {
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // O modelo nem sempre devolve todos os campos do tool schema: `source_quote`
    // ausente virava `undefined.slice()` e a edge morria em 500, perdendo todas as
    // sugestoes daquela chamada. A coluna e nullable e o card ja trata null.
    const rows = suggestions
      .filter((s) => typeof s?.suggested_value === 'string' && s.suggested_value.trim().length > 0
        && typeof s.confidence === 'number' && s.confidence >= 0.4)
      .map((s) => ({
        call_session_id: callSessionId,
        contact_id: contactId,
        field_name: s.field_name,
        current_value: contactId ? String((currentContact as Record<string, unknown>)[s.field_name] ?? '') : null,
        suggested_value: s.suggested_value.slice(0, 1000),
        confidence: Math.min(1, Math.max(0, s.confidence)),
        source_quote: typeof s.source_quote === 'string' ? s.source_quote.slice(0, 500) : null,
        status: 'pending',
      }));

    if (rows.length > 0) {
      await adminClient.from('crm_field_suggestions').insert(rows);
    }

    return new Response(JSON.stringify({ suggestions: rows, inserted: rows.length }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), buildCorsHeaders(req), { edge: 'extract-crm-fields' });
  }
}
