// Handler de check-alerts, separado de `index.ts` so para ser testavel: `index.ts`
// chama `serve(...)` no topo do modulo, entao importa-lo em teste subiria uma porta
// de verdade. O corpo veio inteiro de `index.ts`; alem da mudanca de transporte, so
// mudou a resposta da falha de validacao de corpo, que agora e o 422 do formato
// unico de `../_shared/contract.ts`.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { CheckAlertsBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { campo, VALIDATION_ERROR_CODE, VALIDATION_ERROR_MESSAGE } from "../_shared/contract.ts";
import { requireRole } from "../_shared/auth.ts";
import { chaveServico } from "../_shared/chaves.ts";


export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // E1-06: qualquer usuario logado disparava a varredura, que grava alertas
    // com service_role para a operacao inteira. O painel de manutencao e o
    // unico chamador (nao ha cron), e ele e restrito a admin/supervisor.
    const acesso = await requireRole(req, ['admin', 'supervisor']);
    if (acesso instanceof Response) return acesso;

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

    // Use service role for database operations
    const supabaseServiceKey = chaveServico()!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const validation = await validateBody(req, CheckAlertsBodySchema, buildCorsHeaders(req), { endpoint: 'check-alerts' });
    if (validation.errorResponse) return validation.errorResponse;
    const body = validation.data!;
    
    // `callSessionId` e `.optional()` no schema compartilhado
    // (`_shared/numeric-body-schemas.ts:34`), entao a ausencia dele chega aqui
    // DEPOIS do validateBody. O schema nao foi apertado — ele atende so esta edge
    // hoje, mas apertar la mudaria o criterio de quem o reusar — e a falta vira o
    // 422 do formato unico, apontando o campo, no lugar do 400 BAD_REQUEST sem
    // `fields` que o front nao conseguia destacar.
    if (!body.callSessionId) {
      return new Response(
        JSON.stringify({
          code: VALIDATION_ERROR_CODE,
          message: VALIDATION_ERROR_MESSAGE,
          fields: [campo('callSessionId', "O campo 'callSessionId' e obrigatorio")],
        }),
        { status: 422, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } },
      );
    }

    const { callSessionId, sentiment, satisfaction, urgency, callerName } = body;
    const alerts: Array<{
      call_session_id: string;
      alert_type: string;
      severity: string;
      title: string;
      message: string;
    }> = [];

    const safeCallerName = String(callerName || 'cliente').slice(0, 100);

    if (sentiment && ['negative', 'very_negative', 'frustrated', 'angry'].includes(String(sentiment).toLowerCase())) {
      alerts.push({
        call_session_id: callSessionId,
        alert_type: 'negative_sentiment',
        severity: String(sentiment).toLowerCase().includes('very') || String(sentiment).toLowerCase().includes('angry') ? 'critical' : 'warning',
        title: 'Sentimento Negativo Detectado',
        message: `A chamada com ${safeCallerName} apresentou sentimento negativo. Ação recomendada: acompanhamento do cliente.`
      });
    }

    if (satisfaction !== undefined && typeof satisfaction === 'number' && satisfaction < 6) {
      alerts.push({
        call_session_id: callSessionId,
        alert_type: 'low_satisfaction',
        severity: satisfaction < 4 ? 'critical' : 'warning',
        title: 'Satisfação Baixa',
        message: `Chamada com ${safeCallerName} teve satisfação de ${Math.min(10, Math.max(0, satisfaction))}/10.`
      });
    }

    if (urgency && ['high', 'critical', 'urgent'].includes(String(urgency).toLowerCase())) {
      alerts.push({
        call_session_id: callSessionId,
        alert_type: 'high_urgency',
        severity: String(urgency).toLowerCase() === 'critical' ? 'critical' : 'warning',
        title: 'Urgência Alta',
        message: `Chamada com ${safeCallerName} marcada como urgente. Priorize o atendimento.`
      });
    }

    if (alerts.length > 0) {
      const { error } = await supabaseAdmin.from('call_alerts').insert(alerts);
      if (error) {
        console.error('Error inserting alerts:', error);
        throw error;
      }
    }

    return new Response(
      JSON.stringify({ success: true, alertsCreated: alerts.length }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in check-alerts:', error);
    return new Response(
      JSON.stringify({ code: "INTERNAL_ERROR", error: 'Erro interno' }),
      { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
}
