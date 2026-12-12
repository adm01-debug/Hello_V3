// Entrega do alerta de SLO (achado C1). Separado do handler para poder ser
// testado sem subir o servidor HTTP da edge.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { type AlertaSlo, filtrarDestinatarios } from "./slo-alerta.ts";

/**
 * Entrega o alerta de SLO a admins/supervisores ativos, respeitando as
 * preferencias de notificacao. Deduplica por `source_id` = chave da janela,
 * para que um incidente que dura 3 janelas gere 3 avisos, nao 300.
 */
export async function avisarOperacao(
  supabase: SupabaseClient,
  alerta: AlertaSlo,
): Promise<{ enviado: boolean; motivo?: string; destinatarios?: number }> {
  const { data: jaAvisado, error: erroDedupe } = await supabase
    .from("notifications")
    .select("id")
    .eq("source_type", "slo_alert")
    .eq("source_id", alerta.chave)
    .limit(1);
  if (erroDedupe) {
    return { enviado: false, motivo: "dedupe falhou: " + erroDedupe.message };
  }
  if (jaAvisado && jaAvisado.length > 0) {
    return { enviado: false, motivo: "janela ja avisada" };
  }

  const agoraIso = new Date().toISOString();
  const { data: papeis, error: erroPapeis } = await supabase
    .from("user_roles")
    .select("user_id")
    .in("role", ["admin", "supervisor"])
    .eq("is_active", true)
    .or(`expires_at.is.null,expires_at.gt.${agoraIso}`);
  if (erroPapeis) {
    return {
      enviado: false,
      motivo: "consulta de papeis falhou: " + erroPapeis.message,
    };
  }

  const papeisTipados = (papeis ?? []) as { user_id: string }[];
  const ids = Array.from(new Set(papeisTipados.map((p) => p.user_id)));
  if (ids.length === 0) {
    return { enviado: false, motivo: "nenhum admin ou supervisor ativo" };
  }

  const { data: preferencias } = await supabase
    .from("notification_preferences")
    .select(
      "user_id, categories, quiet_hours_enabled, quiet_hours_start, quiet_hours_end",
    )
    .in("user_id", ids);

  const destinatarios = filtrarDestinatarios(
    ids,
    (preferencias ?? []) as Parameters<typeof filtrarDestinatarios>[1],
    alerta.severidade,
    new Date(),
  );
  if (destinatarios.length === 0) {
    return { enviado: false, motivo: "todos desativaram alerta de SLO" };
  }

  const { error: erroInsert } = await supabase.from("notifications").insert(
    destinatarios.map((user_id) => ({
      user_id,
      title: alerta.titulo,
      message: alerta.mensagem,
      type: alerta.severidade === "critical" ? "error" : "warning",
      category: "system",
      severity: alerta.severidade,
      metadata: { componente: alerta.chave },
      source_type: "slo_alert",
      source_id: alerta.chave,
      action_url: "/admin/slo",
      action_label: "Abrir painel de SLO",
    })),
  );
  if (erroInsert) {
    return { enviado: false, motivo: "insert falhou: " + erroInsert.message };
  }

  return { enviado: true, destinatarios: destinatarios.length };
}
