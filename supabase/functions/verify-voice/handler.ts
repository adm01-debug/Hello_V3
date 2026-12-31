// Corpo da edge verify-voice, separado de `index.ts` so para ser testavel:
// `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em teste subiria
// uma porta e o contrato de corpo ficaria sem cobertura de handler. O corpo veio
// inteiro de `index.ts`; nada alem do transporte mudou.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { cosineSimilarity, verifyVerdict } from "../_shared/voice-utils.ts";
import { validateBody } from "../_shared/validator.ts";
import { VerifyVoiceBodySchema } from "../_shared/ai-body-schemas.ts";
import { requireOwnerOrRole } from "../_shared/auth.ts";
import { chaveServico } from "../_shared/chaves.ts";

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    // E196: comparar voz devolve dado biometrico com chave de servico. So o dono
    // da identidade comparada ou a gestao podem chamar.
    const corpoCru = await req.clone().json().catch(() => null);
    const identidade = (corpoCru as { user_id?: unknown; agent_id?: unknown } | null)?.user_id
      ?? (corpoCru as { agent_id?: unknown } | null)?.agent_id;
    const acesso = await requireOwnerOrRole(req, typeof identidade === 'string' ? identidade : null, ['admin', 'supervisor']);
    if (acesso instanceof Response) return acesso;
    const user = acesso.user;
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

    const rl = await checkRateLimitDB(getClientIp(req), 'verify-voice', user.id);
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite excedido' }), {
        status: 429, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const bodyParsed = await validateBody(req, VerifyVoiceBodySchema, cors, { endpoint: 'verify-voice' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const body = bodyParsed.data!;
    const sample: number[] | undefined = Array.isArray(body.embedding) && !Array.isArray(body.embedding[0])
      ? body.embedding as number[]
      : undefined;
    if (!sample || sample.length < 8 || sample.length > 1024) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Embedding inválido (8-1024 dims)' }), {
        status: 400, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }
    const callSessionId: string | null = typeof body.callSessionId === 'string' ? body.callSessionId : null;
    const label: string = typeof body.label === 'string' ? body.label : 'primary';

    const adminClient = createClient(supabaseUrl, chaveServico()!);

    const { data: vp } = await adminClient.from('voice_prints')
      .select('id, embedding, confidence_baseline, sample_count')
      .eq('user_id', user.id).eq('label', label).eq('is_active', true).maybeSingle();

    if (!vp) {
      return new Response(JSON.stringify({ enrolled: false, message: 'Nenhuma voice print encontrada. Faça enrolamento primeiro.' }), {
        status: 404, headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const sim = cosineSimilarity(sample, vp.embedding as number[]);
    const verdict = verifyVerdict(sim, Number(vp.confidence_baseline ?? 0.85)); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada

    // Atualiza última verificação
    const { error: vpErr } = await adminClient.from('voice_prints').update({ last_verified_at: new Date().toISOString() }).eq('id', vp.id);
    if (vpErr) console.error('[verify-voice] falha ao atualizar a ultima verificacao da voice print', vpErr);

    // Se mismatch e estiver atrelado a uma chamada, registra fraud_signal
    if (!verdict.match && callSessionId) {
      // Pega agent_name da chamada (RLS via service role permite)
      const { data: cs } = await adminClient.from('call_sessions')
        .select('agent_name').eq('id', callSessionId).maybeSingle();
      const { error: fraudErr } = await adminClient.from('fraud_signals').insert({
        call_session_id: callSessionId,
        agent_name: cs?.agent_name ?? null,
        signal_type: 'voice_mismatch',
        risk_score: Math.round((1 - sim) * 100),
        severity: verdict.risk === 'high' ? 'high' : 'medium',
        evidence: { similarity: sim, baseline: vp.confidence_baseline, sample_count: vp.sample_count },
        description: `Similaridade ${verdict.confidence}% abaixo do baseline ${(vp.confidence_baseline * 100).toFixed(0)}%`,
      });
      // Sem registro o sinal de fraude evapora e a evidencia da chamada some.
      if (fraudErr) console.error('[verify-voice] falha ao registrar o sinal de fraude', fraudErr);
    }

    return new Response(JSON.stringify({ enrolled: true, similarity: sim, ...verdict }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), buildCorsHeaders(req), { edge: 'verify-voice' });
  }
}
