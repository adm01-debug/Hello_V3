import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { tokenCronValido, tokenDoBearer } from '../_shared/cron-db-token.ts';
import { serviceLevel as calcularServiceLevel, DEFAULT_SERVICE_LEVEL_THRESHOLD } from '../_shared/queue-metrics.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";


// Default thresholds (used as fallback)
const DEFAULT_THRESHOLDS = {
  avgWaitTimeWarning: 45,
  avgWaitTimeCritical: 90,
  abandonmentRateWarning: 10,
  abandonmentRateCritical: 20,
  serviceLevelWarning: 80,
  serviceLevelCritical: 60,
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // JWT verification
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Authorization header required' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = chaveServico()!;
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Disparo automatico do pg_cron: dono unico do segredo e o Vault
    // (queue_metrics_cron_token); a edge pergunta ao banco se o bearer vale.
    // Guardar o token tambem numa env var da edge e o modo de falha que deixou
    // este job em 401 silencioso -- a env var nunca existiu no projeto.
    // Sem isto o alerta de fila so rodava quando um admin abria a tela de manutencao.
    const viaCron = await tokenCronValido(
      supabaseAdmin,
      tokenDoBearer(authHeader),
      'queue_metrics_cron_token',
    );

    // Verify user is authenticated
    const userClient = createClient(supabaseUrl, chavePublica()!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = viaCron
      ? { data: { user: null }, error: null }
      : await userClient.auth.getUser();
    if (!viaCron && (authError || !user)) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Invalid or expired token' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Fetch settings from database
    const { data: settingsData } = await supabaseAdmin
      .from('queue_metrics_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    // Check if alerts are enabled
    if (settingsData && !settingsData.enabled) {
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Alertas de métricas de fila estão desabilitados' 
      }), {
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Use settings from database or defaults
    const thresholds = {
      avgWaitTimeWarning: settingsData?.avg_wait_time_warning || DEFAULT_THRESHOLDS.avgWaitTimeWarning,
      avgWaitTimeCritical: settingsData?.avg_wait_time_critical || DEFAULT_THRESHOLDS.avgWaitTimeCritical,
      abandonmentRateWarning: settingsData?.abandonment_rate_warning || DEFAULT_THRESHOLDS.abandonmentRateWarning,
      abandonmentRateCritical: settingsData?.abandonment_rate_critical || DEFAULT_THRESHOLDS.abandonmentRateCritical,
      serviceLevelWarning: settingsData?.service_level_warning || DEFAULT_THRESHOLDS.serviceLevelWarning,
      serviceLevelCritical: settingsData?.service_level_critical || DEFAULT_THRESHOLDS.serviceLevelCritical,
    };
    // Get today's date at midnight
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Fetch completed calls in the last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    const { data: completedCalls, error: completedError } = await supabaseAdmin
      .from('call_sessions')
      .select('duration_seconds, hold_time_seconds, created_at')
      .eq('status', 'completed')
      .gte('created_at', oneHourAgo.toISOString());

    if (completedError) {
      console.error('Error fetching completed calls:', completedError);
      throw completedError;
    }

    // Fetch abandoned calls in the last hour
    const { data: abandonedCalls, error: abandonedError } = await supabaseAdmin
      .from('call_sessions')
      .select('*')
      .in('status', ['abandoned', 'missed'])
      .gte('created_at', oneHourAgo.toISOString());

    if (abandonedError) {
      console.error('Error fetching abandoned calls:', abandonedError);
      throw abandonedError;
    }

    const completed = completedCalls || [];
    const abandoned = abandonedCalls || [];
    const total = completed.length + abandoned.length;
    // Calculate metrics
    const totalHoldTime = completed.reduce((sum, call) => sum + (call.hold_time_seconds || 0), 0);
    const avgWaitTime = completed.length > 0 ? Math.round(totalHoldTime / completed.length) : 0;
    const abandonmentRate = total > 0 ? Math.round((abandoned.length / total) * 100) : 0;
    // Etapa 103: mesma janela (ultima hora), mesma formula e mesmo limiar do
    // dashboard, do painel do supervisor e do check-goals. O 30 s e o
    // denominador so de atendidas faziam este alerta mostrar numero diferente.
    const serviceLevelPercent = Math.round(calcularServiceLevel(
      [...completed, ...abandoned] as Array<{ hold_time_seconds: number | null; status: string | null }>,
      settingsData?.service_level_threshold_seconds ?? DEFAULT_SERVICE_LEVEL_THRESHOLD,
    ) ?? 0);
    // Check if we need to create alerts
    const alerts: Array<{
      call_session_id: string;
      alert_type: string;
      severity: string;
      title: string;
      message: string;
    }> = [];
    const now = new Date();
    const currentHour = now.getHours();

    // Create a dummy call session ID for queue-level alerts
    // First, get any recent call to link the alert to
    const { data: recentCall } = await supabaseAdmin
      .from('call_sessions')
      .select('id')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!recentCall) {
      return new Response(JSON.stringify({ 
        success: true, 
        message: 'No calls to analyze',
        metrics: { avgWaitTime, abandonmentRate, serviceLevelPercent }
      }), {
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Check for existing alerts in the last 30 minutes to avoid duplicates
    const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
    
    const { data: existingAlerts } = await supabaseAdmin
      .from('call_alerts')
      .select('alert_type, severity, created_at')
      .gte('created_at', thirtyMinutesAgo.toISOString())
      .in('alert_type', ['avg_wait_time_exceeded', 'abandonment_rate_exceeded', 'service_level_low']);

    const hasRecentAlert = (type: string, severity: string) => {
      return existingAlerts?.some(a => a.alert_type === type && a.severity === severity);
    };

    // Average wait time alerts
    if (avgWaitTime >= thresholds.avgWaitTimeCritical && !hasRecentAlert('avg_wait_time_exceeded', 'critical')) {
      alerts.push({
        call_session_id: recentCall.id,
        alert_type: 'avg_wait_time_exceeded',
        severity: 'critical',
        title: 'Tempo de Espera Médio Crítico',
        message: `O tempo médio de espera na última hora é de ${avgWaitTime}s (limite: ${thresholds.avgWaitTimeCritical}s). Considere adicionar mais agentes.`
      });
    } else if (avgWaitTime >= thresholds.avgWaitTimeWarning && !hasRecentAlert('avg_wait_time_exceeded', 'warning')) {
      alerts.push({
        call_session_id: recentCall.id,
        alert_type: 'avg_wait_time_exceeded',
        severity: 'warning',
        title: 'Tempo de Espera Médio Elevado',
        message: `O tempo médio de espera na última hora é de ${avgWaitTime}s (limite: ${thresholds.avgWaitTimeWarning}s).`
      });
    }

    // Abandonment rate alerts
    if (abandonmentRate >= thresholds.abandonmentRateCritical && !hasRecentAlert('abandonment_rate_exceeded', 'critical')) {
      alerts.push({
        call_session_id: recentCall.id,
        alert_type: 'abandonment_rate_exceeded',
        severity: 'critical',
        title: 'Taxa de Abandono Crítica',
        message: `Taxa de abandono na última hora: ${abandonmentRate}% (${abandoned.length} de ${total} chamadas). Ação imediata necessária.`
      });
    } else if (abandonmentRate >= thresholds.abandonmentRateWarning && !hasRecentAlert('abandonment_rate_exceeded', 'warning')) {
      alerts.push({
        call_session_id: recentCall.id,
        alert_type: 'abandonment_rate_exceeded',
        severity: 'warning',
        title: 'Taxa de Abandono Elevada',
        message: `Taxa de abandono na última hora: ${abandonmentRate}% (${abandoned.length} de ${total} chamadas).`
      });
    }

    // Service level alerts (inverted - low is bad)
    if (serviceLevelPercent <= thresholds.serviceLevelCritical && !hasRecentAlert('service_level_low', 'critical')) {
      alerts.push({
        call_session_id: recentCall.id,
        alert_type: 'service_level_low',
        severity: 'critical',
        title: 'Nível de Serviço Crítico',
        message: `Apenas ${serviceLevelPercent}% das chamadas foram atendidas em até 30s (meta: ${thresholds.serviceLevelWarning}%).`
      });
    } else if (serviceLevelPercent <= thresholds.serviceLevelWarning && !hasRecentAlert('service_level_low', 'warning')) {
      alerts.push({
        call_session_id: recentCall.id,
        alert_type: 'service_level_low',
        severity: 'warning',
        title: 'Nível de Serviço Baixo',
        message: `Nível de serviço na última hora: ${serviceLevelPercent}% (meta: ${thresholds.serviceLevelWarning}%).`
      });
    }

    // Insert alerts
    if (alerts.length > 0) {
      const { error: insertError } = await supabaseAdmin.from('call_alerts').insert(alerts);
      if (insertError) {
        console.error('Error inserting alerts:', insertError);
        throw insertError;
      }
    }
    return new Response(JSON.stringify({ 
      success: true, 
      metrics: {
        avgWaitTime,
        abandonmentRate,
        serviceLevelPercent,
        totalCalls: total,
        completedCalls: completed.length,
        abandonedCalls: abandoned.length
      },
      alertsCreated: alerts.length 
    }), {
      headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Error in check-queue-metrics:', error);
    return internalErrorResponse(error, getCorrelationId(req), buildCorsHeaders(req), { fn: 'check-queue-metrics' });
  }
});
