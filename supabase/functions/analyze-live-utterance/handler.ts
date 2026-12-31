// Handler de analyze-live-utterance, separado de `index.ts` so para ser
// testavel: `index.ts` chama `serve(...)` no topo do modulo, entao importa-lo em
// teste subiria uma porta de verdade. O corpo veio inteiro de `index.ts`; alem da
// mudanca de transporte, so mudou a validacao do corpo (schema Zod + formato
// unico de erro de `../_shared/contract.ts`).

import { fetchComPrazo } from '../_shared/resilience.ts';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { invalidJsonResponse, parseContract } from "../_shared/contract.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from "../_shared/ai-gateway.ts";
import { AnalyzeLiveUtteranceBodySchema } from "./schema.ts";
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

interface AssistSignal {
  intent: string;
  confidence: number;
  suggestion: string;
  trigger_text: string;
  speaker: string;
  source: string;
  metadata?: Record<string, unknown>;
}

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

    const rl = await checkRateLimitDB(getClientIp(req), 'analyze-live-utterance', user.id, { onError: 'deny' });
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

    // Corpo que nem chega a ser JSON responde 400 INVALID_JSON do contrato unico;
    // antes o `await req.json()` cru estourava e caia no catch generico (500).
    let corpoCru: unknown;
    try {
      corpoCru = await req.json();
    } catch {
      return invalidJsonResponse(cors);
    }

    const parsed = parseContract(AnalyzeLiveUtteranceBodySchema, corpoCru, cors);
    if (!parsed.ok) return parsed.response;

    const callSessionId = parsed.data.callSessionId as string;
    const latestUtterance = parsed.data.latestUtterance as string;
    const recentContext = (parsed.data.recentContext as string) || '';
    const speaker = (parsed.data.speaker as string) || 'customer';
    const agentName = (parsed.data.agentName as string) || null;
    const timestampSeconds = Math.floor(Number(parsed.data.timestampSeconds ?? 0)); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada

    // Carrega regras de compliance e biblioteca de objeções (via service role para garantir acesso)
    const adminClient = createClient(supabaseUrl, chaveServico()!);
    const [{ data: complianceRules }, { data: objections }] = await Promise.all([
      adminClient.from('compliance_rules').select('id, rule_name, pattern, severity, message, applies_to')
        .eq('is_active', true).limit(50),
      adminClient.from('objection_library').select('id, objection_type, trigger_keywords, recommended_response, talking_points')
        .eq('is_active', true).limit(30),
    ]);

    const signals: AssistSignal[] = [];

    // 1) Compliance — pattern matching local rápido
    const lowerText = latestUtterance.toLowerCase();
    for (const rule of (complianceRules ?? [])) {
      if (rule.applies_to !== 'both' && rule.applies_to !== speaker) continue;
      try {
        const re = new RegExp(rule.pattern, 'i');
        if (re.test(latestUtterance)) {
          signals.push({
            intent: 'compliance_violation',
            confidence: 0.95,
            suggestion: rule.message,
            trigger_text: latestUtterance.slice(0, 200),
            speaker,
            source: 'compliance',
            metadata: { rule_id: rule.id, rule_name: rule.rule_name, severity: rule.severity },
          });
        }
      } catch {
        // regex inválida: ignora silenciosamente
      }
    }

    // 2) Objeções — keyword matching local
    if (speaker === 'customer') {
      for (const obj of (objections ?? [])) {
        const hit = (obj.trigger_keywords ?? []).some((kw: string) =>
          kw && lowerText.includes(kw.toLowerCase())
        );
        if (hit) {
          signals.push({
            intent: 'objection',
            confidence: 0.85,
            suggestion: obj.recommended_response,
            trigger_text: latestUtterance.slice(0, 200),
            speaker,
            source: 'objection_library',
            metadata: {
              objection_id: obj.id,
              objection_type: obj.objection_type,
              talking_points: obj.talking_points,
            },
          });
          break; // uma objeção por análise para não poluir
        }
      }
    }

    // 3) IA — intent detection contextual
    const systemPrompt = `Você é um copiloto em tempo real para agentes de call center brasileiros.
Analise a última fala e detecte se há um dos intents abaixo. Responda APENAS JSON válido.

Intents possíveis: technical_question, discount_request, buying_signal, churn_risk, sentiment_alert, none

{
  "intent": "...",
  "confidence": 0.0-1.0,
  "suggestion": "ação recomendada curta em PT-BR (máx 40 palavras)",
  "reasoning": "1 frase"
}

Retorne intent="none" se nada relevante for detectado.`;

    const aiResp = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${DEEPSEEK_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Contexto recente:\n${recentContext.slice(-1500)}\n\nÚltima fala (${speaker}):\n"${latestUtterance.slice(0, 800)}"` },
        ],
      }),
    }, 12_000);

    if (aiResp.ok) {
      const aiJson = await aiResp.json();
      const content = aiJson.choices?.[0]?.message?.content || '';
      try {
        const m = content.match(/\{[\s\S]*\}/);
        const ai = m ? JSON.parse(m[0]) : null;
        if (ai && ai.intent && ai.intent !== 'none') {
          signals.push({
            intent: ai.intent,
            confidence: Math.min(1, Math.max(0, Number(ai.confidence) || 0.7)), // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
            suggestion: String(ai.suggestion || '').slice(0, 500),
            trigger_text: latestUtterance.slice(0, 200),
            speaker,
            source: 'live_analysis',
            metadata: { reasoning: ai.reasoning },
          });
        }
      } catch {
        // parse falhou: segue sem o sinal de IA
      }
    }

    // Persistir os sinais (best-effort)
    if (signals.length > 0) {
      const rows = signals.map((s) => ({
        call_session_id: callSessionId,
        agent_name: agentName,
        intent: s.intent,
        confidence: s.confidence,
        suggestion: s.suggestion,
        trigger_text: s.trigger_text,
        speaker: s.speaker,
        source: s.source,
        metadata: s.metadata ?? {},
        timestamp_seconds: timestampSeconds,
      }));
      const { error: signaisErr } = await adminClient.from('live_assist_signals').insert(rows);
      if (signaisErr) console.error('[analyze-live-utterance] falha ao gravar os sinais da assistencia', signaisErr);

      // Incrementa contador de sugestões para objeções
      const objIds = signals
        .filter((s) => s.source === 'objection_library' && s.metadata?.objection_id)
        .map((s) => s.metadata!.objection_id as string);
      if (objIds.length > 0) {
        for (const oid of objIds) {
          try { await adminClient.rpc('check_rate_limit', { _ip_address: 'noop', _endpoint: 'noop' }); } catch { /* best-effort */ }
          // Contador acumulado: gravar signals.length aqui zerava o historico a cada chamada.
          const { data: atual, error: leituraErr } = await adminClient
            .from('objection_library')
            .select('times_suggested')
            .eq('id', oid)
            .maybeSingle();
          if (leituraErr) {
            console.error('[analyze-live-utterance] falha ao ler times_suggested', leituraErr);
            continue;
          }
          const { error: contadorErr } = await adminClient.from('objection_library')
            .update({ times_suggested: (atual?.times_suggested ?? 0) + 1 })
            .eq('id', oid);
          if (contadorErr) console.error('[analyze-live-utterance] falha ao incrementar times_suggested', contadorErr);
        }
      }
    }

    return new Response(JSON.stringify({ signals }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return internalErrorResponse(e, getCorrelationId(req), buildCorsHeaders(req), { edge: 'analyze-live-utterance' });
  }
}
