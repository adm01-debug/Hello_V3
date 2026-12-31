// Transporte separado de `index.ts` so para ser testavel: `index.ts` chama
// `serve(...)` no topo do modulo, entao importa-lo em teste subiria uma porta e o
// contrato de corpo (422 do formato unico, 400 de JSON invalido) ficava sem
// cobertura. O corpo veio inteiro de `index.ts`, sem mudanca de logica.

import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { validateBody } from '../_shared/validator.ts';
import { GenerateCoachingBodySchema } from '../_shared/ai-body-schemas.ts';
import { AI_CHAT_DEFAULTS, AI_CHAT_URL } from '../_shared/ai-gateway.ts';
import { checkRateLimitDB, getClientIp } from '../_shared/rate-limit.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";


export async function handler(req: Request): Promise<Response> {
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
    const supabaseAnonKey = chavePublica()!;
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

    // Check if user is supervisor or admin
    const supabaseServiceKey = chaveServico()!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: isAdmin } = await supabaseAdmin
      .rpc('is_admin_user', { _user_id: user.id });

    if (!isAdmin) {
      return new Response(JSON.stringify({ code: "FORBIDDEN", error: 'Acesso negado' }), {
        status: 403,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    // A chamada seguinte paga modelo de IA: sem teto, uma conta valida dispara
    // em serie e o gasto so aparece na fatura do fim do mes (G140).
    const limite = await checkRateLimitDB(getClientIp(req), 'generate-coaching', user.id, { onError: 'deny' });
    if (!limite.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite de requisicoes excedido' }), {
        status: 429,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const bodyParsed = await validateBody(req, GenerateCoachingBodySchema, buildCorsHeaders(req), { endpoint: 'generate-coaching' });
    if (bodyParsed.errorResponse) return bodyParsed.errorResponse;
    const { agentId } = bodyParsed.data!;
    
    if (!agentId || typeof agentId !== 'string') {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'Dados inválidos' }), {
        status: 400,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    // Fetch agent info
    const { data: agent, error: agentError } = await supabaseAdmin
      .from('agents')
      .select('*')
      .eq('id', agentId)
      .maybeSingle();

    if (agentError || !agent) {
      return new Response(JSON.stringify({ code: "NOT_FOUND", error: 'Agente não encontrado' }), {
        status: 404,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Fetch agent's call sessions
    const { data: sessions } = await supabaseAdmin
      .from('call_sessions')
      .select('*')
      .eq('agent_name', agent.name)
      .order('created_at', { ascending: false })
      .limit(50);

    // Fetch call summaries
    const sessionIds = sessions?.map(s => s.id) || [];
    const { data: summaries } = await supabaseAdmin
      .from('call_summaries')
      .select('*')
      .in('call_session_id', sessionIds);

    // Fetch agent goals
    const { data: goals } = await supabaseAdmin
      .from('agent_goals')
      .select('*')
      .eq('agent_name', agent.name)
      .maybeSingle();

    // Calculate metrics
    const totalCalls = sessions?.length || 0;
    const completedCalls = sessions?.filter(s => s.status === 'completed').length || 0;
    const avgDuration = sessions?.reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / (totalCalls || 1);
    const avgSatisfaction = summaries?.reduce((sum, s) => sum + (s.customer_satisfaction || 0), 0) / (summaries?.length || 1);
    const avgPerformance = summaries?.reduce((sum, s) => sum + (s.agent_performance_score || 0), 0) / (summaries?.length || 1);
    const holdTime = sessions?.reduce((sum, s) => sum + (s.hold_time_seconds || 0), 0) || 0;
    const avgHoldPerCall = holdTime / (totalCalls || 1);

    const metrics = {
      totalCalls,
      completedCalls,
      avgDuration: Math.round(avgDuration),
      avgSatisfaction: avgSatisfaction.toFixed(1),
      avgPerformance: avgPerformance.toFixed(1),
      avgHoldPerCall: Math.round(avgHoldPerCall),
      goals: goals || { calls_target: 50, satisfaction_target: 8, performance_target: 8 }
    };

    // Use Lovable AI for analysis
    const deepseekApiKey = Deno.env.get('DEEPSEEK_API_KEY');
    if (!deepseekApiKey) {
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }
    
    // Optional: pull most recent transcript to enable timestamped feedback.
    const recentSessionId = sessions?.[0]?.id;
    let timestampedTranscript = '';
    if (recentSessionId) {
      const { data: trans } = await supabaseAdmin
        .from('call_transcriptions')
        .select('speaker, text, start_time')
        .eq('call_session_id', recentSessionId)
        .order('start_time', { ascending: true })
        .limit(80);
      timestampedTranscript = (trans || [])
        .map((t: { start_time?: number; speaker: string; text: string }) => `[${Math.round(t.start_time ?? 0)}s][${t.speaker}] ${t.text}`)
        .join('\n');
    }

    const prompt = `Você é um coach de call center especializado. Analise as métricas deste agente e gere recomendações de coaching personalizadas em português.

AGENTE: ${agent.name}
DEPARTAMENTO: ${agent.department || 'Geral'}

MÉTRICAS:
- Total de chamadas: ${metrics.totalCalls}
- Chamadas completadas: ${metrics.completedCalls}
- Duração média: ${metrics.avgDuration} segundos
- Satisfação do cliente (0-10): ${metrics.avgSatisfaction}
- Score de performance (0-10): ${metrics.avgPerformance}
- Tempo médio em espera por chamada: ${metrics.avgHoldPerCall} segundos

METAS:
- Meta de chamadas: ${metrics.goals.calls_target}
- Meta de satisfação: ${metrics.goals.satisfaction_target}
- Meta de performance: ${metrics.goals.performance_target}

${timestampedTranscript ? `TRANSCRIÇÃO RECENTE (com timestamps em segundos):\n${timestampedTranscript}\n` : ''}
Gere recomendações de coaching no formato JSON:
{
  "recommendations": [
    {
      "category": "communication|efficiency|satisfaction|skills|goals",
      "priority": "high|medium|low",
      "title": "título curto",
      "description": "explicação detalhada",
      "action_items": ["ação 1", "ação 2", "ação 3"]
    }
  ],
  "timestamped_feedback": [
    {
      "timestamp_seconds": 42,
      "feedback_type": "positive|improvement|warning|tip",
      "severity": "low|medium|high",
      "category": "tom|empatia|escuta|ritmo|fechamento",
      "message": "feedback curto em PT-BR"
    }
  ]
}
Gere 3 recomendações e até 6 feedbacks com timestamp (apenas se houver transcrição). Caso não haja transcrição, retorne timestamped_feedback como [].`;

    const { resilientFetch } = await import('../_shared/resilience.ts');
    const aiResponse = await resilientFetch('ai-gateway-coaching', AI_CHAT_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${deepseekApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' }
      }),
    }, { retry: { retries: 2, baseDelayMs: 400 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } });

    if (!aiResponse.ok) {
      console.error('AI API error:', aiResponse.status);
      return new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço indisponível' }), {
        status: 503,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const aiData = await aiResponse.json();
    let recommendations;
    let timestampedFeedback: Array<{ timestamp_seconds: number; feedback_type: string; severity: string; category: string; message: string }> = [];
    try {
      const content = aiData.choices[0].message.content;
      const parsed = JSON.parse(content);
      recommendations = parsed.recommendations;
      if (Array.isArray(parsed.timestamped_feedback)) timestampedFeedback = parsed.timestamped_feedback;
    } catch {
      recommendations = [{
        category: 'efficiency',
        priority: 'medium',
        title: 'Otimizar tempo de atendimento',
        description: 'Há oportunidade de melhorar a eficiência no atendimento.',
        action_items: ['Revisar scripts', 'Praticar resoluções rápidas', 'Usar templates']
      }];
    }

    // Persist timestamped coaching feedback against most recent session.
    if (recentSessionId && timestampedFeedback.length > 0) {
      const rows = timestampedFeedback
        .filter((f) => typeof f.timestamp_seconds === 'number' && typeof f.message === 'string')
        .map((f) => ({
          call_session_id: recentSessionId,
          agent_name: agent.name,
          timestamp_seconds: Math.max(0, Math.floor(f.timestamp_seconds)),
          feedback_type: ['positive', 'improvement', 'warning', 'tip'].includes(f.feedback_type) ? f.feedback_type : 'tip',
          severity: ['low', 'medium', 'high'].includes(f.severity) ? f.severity : 'low',
          category: f.category ?? null,
          message: f.message,
        }));
      if (rows.length > 0) {
        const { error: ctErr } = await supabaseAdmin.from('coaching_timestamps').insert(rows);
        if (ctErr) console.error('Failed to insert coaching_timestamps', ctErr);
      }
    }

    // Save recommendations
    const savedRecommendations = [];
    for (const rec of recommendations) {
      const { data: saved, error: saveError } = await supabaseAdmin
        .from('coaching_recommendations')
        .insert({
          agent_id: agentId,
          category: rec.category,
          priority: rec.priority,
          title: rec.title,
          description: rec.description,
          action_items: rec.action_items,
          metrics_snapshot: metrics,
          status: 'pending'
        })
        .select()
        .single();

      if (!saveError && saved) {
        savedRecommendations.push(saved);
      }
    }

    return new Response(JSON.stringify({
      success: true,
      recommendations: savedRecommendations,
      timestamped_feedback: timestampedFeedback,
      metrics
    }), {
      headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error in generate-coaching function:', error);
    return new Response(JSON.stringify({ code: "INTERNAL_ERROR", error: 'Erro interno' }), {
      status: 500,
      headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  }
}
