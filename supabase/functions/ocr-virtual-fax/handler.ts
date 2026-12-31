// Corpo da edge ocr-virtual-fax, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste subiria
// uma porta e o contrato de corpo ficaria sem cobertura de handler. O corpo veio
// inteiro de `index.ts`; nada alem do transporte mudou.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { validateBody } from "../_shared/validator.ts";
import { OcrVirtualFaxBodySchema } from "../_shared/ai-body-schemas.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { checkRateLimitDB, getClientIp } from '../_shared/rate-limit.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: buildCorsHeaders(req) });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = chavePublica()!;
    const service = chaveServico()!;
    const openRouterKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!openRouterKey) {
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'OPENROUTER_API_KEY não configurada' }), { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const admin = createClient(url, service);

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), { status: 401, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
    // A chamada seguinte paga modelo de IA: sem teto, uma conta valida dispara
    // em serie e o gasto so aparece na fatura do fim do mes (G140).
    const limite = await checkRateLimitDB(getClientIp(req), 'ocr-virtual-fax', user.id, { onError: 'deny' });
    if (!limite.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite de requisicoes excedido' }), {
        status: 429,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const bodyParsed = await validateBody(req, OcrVirtualFaxBodySchema, buildCorsHeaders(req), { endpoint: 'ocr-virtual-fax' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const faxId = bodyParsed.data!.fax_id ?? null;
    if (!faxId) return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'fax_id obrigatório' }), { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });

    // Busca fax
    // Le com a sessao de quem pede: o fax tem de ser dela, ou ela gestora ou administradora.
    const { data: fax } = await supabase.from('virtual_fax').select('id, file_path, subject').eq('id', faxId).single();
    if (!fax || !fax.file_path) {
      return new Response(JSON.stringify({ code: "NOT_FOUND", error: 'Fax ou arquivo não encontrado' }), { status: 404, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    // Baixa arquivo
    const { data: file, error: dlErr } = await supabase.storage.from('virtual-fax-docs').download(fax.file_path);
    if (dlErr || !file) {
      return internalErrorResponse(dlErr, getCorrelationId(req), buildCorsHeaders(req), { edge: 'ocr-virtual-fax' });
    }

    // Teto de tamanho: o PDF inteiro vira base64 no prompt de visao (A-129 / etapa 048).
    const MAX_FAX_BYTES = 20 * 1024 * 1024;
    if (file.size > MAX_FAX_BYTES) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Arquivo maior que o limite de 20MB' }), { status: 413, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    // Converte para base64
    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    const base64 = btoa(binary);
    const mime = file.type || 'application/pdf';

    // Fica no OpenRouter: o fax costuma ser PDF, e o DeepSeek nao aceita PDF na mensagem.
    // O `gemini-2.5-flash` saiu do catalogo do OpenRouter.
    const aiResp = await fetchComPrazo('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${openRouterKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview',
        messages: [
          { role: 'system', content: 'Extraia TODO o texto do documento fornecido em português. Preserve quebras de linha. Sem comentários.' },
          {
            role: 'user',
            content: [
              { type: 'text', text: `Extraia texto integral. Assunto: ${fax.subject ?? 'sem assunto'}` },
              { type: 'image_url', image_url: { url: `data:${mime};base64,${base64}` } },
            ],
          },
        ],
      }),
    });

    if (!aiResp.ok) {
      const err = await aiResp.text();
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'AI Gateway falhou', status: aiResp.status, details: err }), { status: aiResp.status, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } });
    }

    const aiJson = await aiResp.json();
    const text: string = aiJson?.choices?.[0]?.message?.content ?? '';

    const { error: upErr } = await admin.from('virtual_fax').update({
      ocr_text: text,
      ocr_confidence: text.length > 100 ? 0.92 : 0.55,
      ocr_completed_at: new Date().toISOString(),
    }).eq('id', faxId);
    if (upErr) {
      console.error('[ocr-virtual-fax] falha ao gravar o texto reconhecido', upErr);
      return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'Falha ao gravar o texto reconhecido' }), {
        status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ fax_id: faxId, chars: text.length }), {
      headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), buildCorsHeaders(req), {
      fn: 'ocr-virtual-fax',
    });
  }
}
