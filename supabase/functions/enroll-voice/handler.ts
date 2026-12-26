// Corpo do handler da edge enroll-voice, separado de `index.ts` so para ser
// testavel: `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em
// teste subiria uma porta. O corpo veio inteiro de `index.ts`; alem da mudanca de
// transporte, so entraram as desta etapa — o schema de corpo saiu para `schema.ts`
// e as falhas de validacao passaram a sair no formato unico de `_shared/contract.ts`
// (422 VALIDATION_ERROR / 400 INVALID_JSON) no lugar do
// `400 { code: "BAD_REQUEST" }` so desta edge.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { EnrollVoiceBodySchema } from "./schema.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { averageEmbeddings } from "../_shared/voice-utils.ts";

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
    const supabase = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const rl = await checkRateLimitDB(getClientIp(req), 'enroll-voice', user.id);
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), {
        status: 429, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Corpo que nem chega a ser JSON tem resposta propria no contrato unico (400
    // INVALID_JSON): sem o try/catch o `req.json()` estourava no catch generico do
    // handler e virava 500, como se o erro fosse do servidor.
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(EnrollVoiceBodySchema, body, cors);
    if (!parsed.ok) return parsed.response;

    // body.embedding: number[] (uma amostra) ou number[][] (múltiplas). A mesma
    // classificacao esta no schema, que ja garantiu 1..N amostras de 8..1024 dims.
    const embedding = parsed.data.embedding;
    let samples: number[][] = [];
    if (Array.isArray(embedding) && Array.isArray(embedding[0])) {
      samples = embedding as number[][];
    } else if (Array.isArray(embedding)) {
      samples = [embedding as number[]];
    }

    const centroid = averageEmbeddings(samples);
    const summary = (parsed.data.summary && typeof parsed.data.summary === 'object') ? parsed.data.summary : null;
    const label = parsed.data.label ?? 'primary';

    const adminClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // Upsert por (user_id, label)
    const { data: existing } = await adminClient.from('voice_prints')
      .select('id, embedding, sample_count')
      .eq('user_id', user.id).eq('label', label).maybeSingle();

    let result;
    if (existing) {
      const merged = averageEmbeddings([existing.embedding as number[], centroid]);
      const { data, error } = await adminClient.from('voice_prints')
        .update({
          embedding: merged,
          feature_summary: summary,
          sample_count: (existing.sample_count ?? 1) + samples.length,
          is_active: true,
        })
        .eq('id', existing.id).select().single();
      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await adminClient.from('voice_prints')
        .insert({
          user_id: user.id,
          label,
          embedding: centroid,
          feature_summary: summary,
          sample_count: samples.length,
        }).select().single();
      if (error) throw error;
      result = data;
    }

    return new Response(JSON.stringify({ success: true, voicePrint: result }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), buildCorsHeaders(req), { edge: 'enroll-voice' });
  }
}
