import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { AnalyzeTalkRatioBodySchema } from "./schema.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { requireUser } from '../_shared/auth.ts';
export type TalkRatioStatus = 'agent_low' | 'agent_high' | 'optimal' | 'insufficient_data';

/**
 * Classifica o talk ratio. Chamada sem áudio não tem razão para avaliar: antes
 * `agentTime / totalDuration` dava NaN, as duas comparações falhavam e o
 * resultado caía em "optimal" — elogiava a chamada sem áudio.
 */
export function talkRatioStatus(
  agentTime: number,
  totalSpeech: number,
  totalDuration: number,
): TalkRatioStatus {
  if (!Number.isFinite(totalDuration) || totalDuration <= 0) return 'insufficient_data';
  if (!Number.isFinite(totalSpeech) || totalSpeech <= 0) return 'insufficient_data';
  const ratio = agentTime / totalDuration;
  if (!Number.isFinite(ratio)) return 'insufficient_data';
  if (ratio < 0.4) return 'agent_low';
  if (ratio > 0.6) return 'agent_high';
  return 'optimal';
}

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    // E1-02: a edge nao verificava chamador nenhum — anonimo consumia CPU
    // livremente e recebia a analise de qualquer callSessionId informado.
    const acesso = await requireUser(req);
    if (acesso instanceof Response) return acesso;

    // Corpo que nem chega a ser JSON responde 400 INVALID_JSON do contrato unico;
    // antes o `await req.json()` cru estourava e caia no catch generico (500).
    let corpoCru: unknown;
    try {
      corpoCru = await req.json();
    } catch {
      return invalidJsonResponse(corsHeaders);
    }

    const parsed = parseContract(AnalyzeTalkRatioBodySchema, corpoCru, corsHeaders);
    if (!parsed.ok) return parsed.response;

    const { callSessionId, segments } = parsed.data;
    const totalDuration = parsed.data.totalDuration ?? Math.max(...segments.map(s => s.end), 0);

    // Map first speaker -> agent, second -> customer
    const speakers = new Map<string, 'agent' | 'customer'>();
    let order = 0;
    for (const s of segments) {
      if (!speakers.has(s.speaker)) {
        speakers.set(s.speaker, order === 0 ? 'agent' : 'customer');
        order++;
      }
    }

    let agentTime = 0;
    let customerTime = 0;
    let longestAgentMonologue = 0;
    let longestCustomerMonologue = 0;
    let interruptions = 0;
    let currentMono = { role: '' as 'agent' | 'customer' | '', dur: 0 };

    const sorted = [...segments].sort((a, b) => a.start - b.start);

    for (let i = 0; i < sorted.length; i++) {
      const seg = sorted[i];
      const role = speakers.get(seg.speaker) ?? 'customer';
      const dur = Math.max(0, seg.end - seg.start);

      if (role === 'agent') agentTime += dur; else customerTime += dur;

      if (currentMono.role === role) {
        currentMono.dur += dur;
      } else {
        if (currentMono.role === 'agent') longestAgentMonologue = Math.max(longestAgentMonologue, currentMono.dur);
        if (currentMono.role === 'customer') longestCustomerMonologue = Math.max(longestCustomerMonologue, currentMono.dur);
        currentMono = { role, dur };
      }

      // Interruption: speaker B starts before speaker A ends (with overlap > 0.3s)
      if (i > 0) {
        const prev = sorted[i - 1];
        const prevRole = speakers.get(prev.speaker) ?? 'customer';
        if (prevRole !== role && seg.start < prev.end - 0.3) {
          interruptions++;
        }
      }
    }
    if (currentMono.role === 'agent') longestAgentMonologue = Math.max(longestAgentMonologue, currentMono.dur);
    if (currentMono.role === 'customer') longestCustomerMonologue = Math.max(longestCustomerMonologue, currentMono.dur);

    const totalSpeech = agentTime + customerTime;
    const silenceTime = Math.max(0, totalDuration - totalSpeech);

    const result = {
      callSessionId,
      totalDuration,
      agentTalkSeconds: Math.round(agentTime),
      customerTalkSeconds: Math.round(customerTime),
      silenceSeconds: Math.round(silenceTime),
      agentTalkRatio: totalDuration > 0 ? +(agentTime / totalDuration).toFixed(3) : 0,
      customerTalkRatio: totalDuration > 0 ? +(customerTime / totalDuration).toFixed(3) : 0,
      silenceRatio: totalDuration > 0 ? +(silenceTime / totalDuration).toFixed(3) : 0,
      longestAgentMonologueSeconds: Math.round(longestAgentMonologue),
      longestCustomerMonologueSeconds: Math.round(longestCustomerMonologue),
      interruptions,
      benchmark: {
        idealAgentRatio: [0.4, 0.6],
        status: talkRatioStatus(agentTime, totalSpeech, totalDuration),
      },
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200,
    });
  } catch (err) {
    console.error('[analyze-talk-ratio] error:', err);
    return internalErrorResponse(err, getCorrelationId(req), corsHeaders, { fn: 'analyze-talk-ratio' });
  }
});
