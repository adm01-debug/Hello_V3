import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { serviceLevel as calcularServiceLevel, DEFAULT_SERVICE_LEVEL_THRESHOLD } from '../_shared/queue-metrics.ts';


interface DashboardGoal {
  id: string;
  name: string;
  metric_type: string;
  target_value: number;
  warning_threshold: number;
  critical_threshold: number;
  comparison_operator: string;
  is_active: boolean;
  notify_on_warning: boolean;
  notify_on_critical: boolean;
}

interface Metrics {
  serviceLevel: number;
  abandonmentRate: number;
  avgWaitTime: number;
  avgHandleTime: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Verify user is authenticated
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Invalid or expired token' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    // Fetch active goals
    const { data: goals, error: goalsError } = await supabase
      .from('dashboard_goals')
      .select('*')
      .eq('is_active', true);

    if (goalsError) {
      console.error('Error fetching goals:', goalsError);
      throw goalsError;
    }

    if (!goals || goals.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No active goals to check', alertsCreated: 0 }),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }
    // Calculate current metrics
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    // Fetch completed calls
    const { data: completedCalls, error: completedError } = await supabase
      .from('call_sessions')
      .select('duration_seconds, hold_time_seconds, status')
      .eq('status', 'completed')
      .gte('created_at', oneHourAgo);

    if (completedError) {
      console.error('Error fetching completed calls:', completedError);
      throw completedError;
    }

    // Fetch abandoned calls
    const { data: abandonedCalls, error: abandonedError } = await supabase
      .from('call_sessions')
      .select('*')
      .in('status', ['abandoned', 'missed'])
      .gte('created_at', oneHourAgo);

    if (abandonedError) {
      console.error('Error fetching abandoned calls:', abandonedError);
      throw abandonedError;
    }

    const completed = completedCalls || [];
    const abandoned = abandonedCalls || [];
    const total = completed.length + abandoned.length;

    // Calculate metrics
    const avgHandleTime = completed.length > 0
      ? completed.reduce((sum, c) => sum + (c.duration_seconds || 0), 0) / completed.length
      : 0;

    const avgWaitTime = completed.length > 0
      ? completed.reduce((sum, c) => sum + (c.hold_time_seconds || 0), 0) / completed.length
      : 0;

    const abandonmentRate = total > 0 ? (abandoned.length / total) * 100 : 0;

    // Etapa 103: uma formula so, com o limiar de queue_metrics_settings. Antes esta
    // edge usava 20 s e denominador so de atendidas, enquanto o painel do supervisor
    // usava 30 s — os dois alertas e o painel discordavam sobre a mesma chamada.
    const { data: settingsRow } = await supabase
      .from('queue_metrics_settings')
      .select('service_level_threshold_seconds')
      .limit(1)
      .maybeSingle();
    const limiarSegundos = settingsRow?.service_level_threshold_seconds ?? DEFAULT_SERVICE_LEVEL_THRESHOLD;
    const serviceLevel = calcularServiceLevel(
      [...completed, ...abandoned] as Array<{ hold_time_seconds: number | null; status: string | null }>,
      limiarSegundos,
    ) ?? 0;

    const metrics: Metrics = {
      serviceLevel: Math.round(serviceLevel),
      abandonmentRate: Math.round(abandonmentRate * 10) / 10,
      avgWaitTime: Math.round(avgWaitTime),
      avgHandleTime: Math.round(avgHandleTime),
    };
    // Check each goal and create alerts
    let alertsCreated = 0;
    const now = new Date().toISOString();

    for (const goal of goals as DashboardGoal[]) {
      let currentValue = 0;
      
      switch (goal.metric_type) {
        case 'service_level':
          currentValue = metrics.serviceLevel;
          break;
        case 'abandonment_rate':
          currentValue = metrics.abandonmentRate;
          break;
        case 'avg_wait_time':
          currentValue = metrics.avgWaitTime;
          break;
        case 'avg_handle_time':
          currentValue = metrics.avgHandleTime;
          break;
      }

      let status: 'ok' | 'warning' | 'critical' = 'ok';

      if (goal.comparison_operator === 'gte') {
        // Greater than or equal (e.g., service level should be >= 80%)
        if (currentValue < goal.critical_threshold) {
          status = 'critical';
        } else if (currentValue < goal.warning_threshold) {
          status = 'warning';
        }
      } else {
        // Less than or equal (e.g., abandonment rate should be <= 5%)
        if (currentValue > goal.critical_threshold) {
          status = 'critical';
        } else if (currentValue > goal.warning_threshold) {
          status = 'warning';
        }
      }
      // Create alert and record violation if needed
      if (status !== 'ok') {
        // Calculate deviation percentage
        let deviationPercentage = 0;
        if (goal.target_value !== 0) {
          deviationPercentage = Math.abs((currentValue - goal.target_value) / goal.target_value * 100);
        }

        // Record violation in history
        const violationData = {
          goal_id: goal.id,
          goal_name: goal.name,
          metric_type: goal.metric_type,
          target_value: goal.target_value,
          actual_value: currentValue,
          threshold_type: status,
          deviation_percentage: Math.round(deviationPercentage * 10) / 10,
        };

        const { error: violationError } = await supabase
          .from('goal_violations')
          .insert(violationData);

        if (violationError) {
          console.error('Error recording violation:', violationError);
        } else {
          // Violation recorded successfully; nothing further to do here.
        }

        const shouldNotify = 
          (status === 'warning' && goal.notify_on_warning) ||
          (status === 'critical' && goal.notify_on_critical);

        if (shouldNotify) {
          // Check if there's already a recent alert for this goal (within last 15 minutes)
          const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
          
          const { data: existingAlerts } = await supabase
            .from('call_alerts')
            .select('id')
            .eq('alert_type', `goal_${goal.metric_type}`)
            .gte('created_at', fifteenMinutesAgo)
            .limit(1);

          if (!existingAlerts || existingAlerts.length === 0) {
            // Create a dummy call session for the alert (since call_session_id is required)
            // First, try to get an active call session, or use the most recent one
            const { data: sessions } = await supabase
              .from('call_sessions')
              .select('id')
              .order('created_at', { ascending: false })
              .limit(1);

            let sessionId = sessions?.[0]?.id;

            // If no session exists, create a system session for goal alerts
            if (!sessionId) {
              const { data: newSession, error: sessionError } = await supabase
                .from('call_sessions')
                .insert({
                  status: 'system',
                  caller_name: 'Sistema',
                  agent_name: 'Monitor de Metas',
                })
                .select('id')
                .single();

              if (sessionError) {
                console.error('Error creating system session:', sessionError);
                continue;
              }
              sessionId = newSession.id;
            }

            const formatValue = (value: number, type: string) => {
              if (type === 'avg_wait_time' || type === 'avg_handle_time') {
                const mins = Math.floor(value / 60);
                const secs = value % 60;
                return `${mins}m ${secs}s`;
              }
              return `${value}%`;
            };

            const alertData = {
              call_session_id: sessionId,
              title: `Meta ${status === 'critical' ? 'Crítica' : 'em Aviso'}: ${goal.name}`,
              message: `${goal.name} está em ${formatValue(currentValue, goal.metric_type)} (Meta: ${formatValue(goal.target_value, goal.metric_type)})`,
              severity: status,
              alert_type: `goal_${goal.metric_type}`,
              is_read: false,
            };

            const { error: insertError } = await supabase
              .from('call_alerts')
              .insert(alertData);

            if (insertError) {
              console.error('Error creating alert:', insertError);
            } else {
              alertsCreated++;
            }
          } else {
            // A recent alert already exists for this goal; skip creating a duplicate.
          }
        }
      }
    }
    return new Response(
      JSON.stringify({ 
        message: 'Goals check completed',
        metrics,
        goalsChecked: goals.length,
        alertsCreated,
      }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in check-goals function:', error);
    return internalErrorResponse(error, getCorrelationId(req), buildCorsHeaders(req), { fn: 'check-goals' });
  }
});
