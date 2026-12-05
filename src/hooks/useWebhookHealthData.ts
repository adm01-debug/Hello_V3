import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";
import { AUTO_REFRESH_MS, type WebhookHealthRow } from "@/lib/webhook-health-utils";

const AUTO_REFRESH_KEY = "webhook-health:auto-refresh";
/** Teto do PostgREST por resposta; pedir mais so devolve truncado. */
const WEBHOOK_METRICS_PAGE_SIZE = 1000;
/** Guarda de sanidade: 72 h de metricas em lotes de fluxo ficam bem abaixo disto. */
const WEBHOOK_METRICS_MAX_ROWS = 20000;

export function useWebhookHealthData() {
  const [rows, setRows] = useState<WebhookHealthRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [autoRefresh, setAutoRefresh] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(AUTO_REFRESH_KEY) === "1";
  });
  const cancelRef = useRef(false);

  const loadRows = useCallback(async () => {
    setFetching(true);
    const since = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
    // Etapa 238: o `.limit(10000)` era um teto que o PostgREST corta em silencio
    // por volta de 1.000 linhas — a tela mostrava 3 dias como se fossem 3 dias.
    // Agora busca por paginas de 1.000 ate trazer todas as linhas da janela.
    const colunas = "created_at,sent,failed,oldest_age_ms,duration_ms,endpoint_hash";
    const todas: WebhookHealthRow[] = [];
    let erro: { message: string } | null = null;
    for (let inicio = 0; inicio < WEBHOOK_METRICS_MAX_ROWS; inicio += WEBHOOK_METRICS_PAGE_SIZE) {
      if (cancelRef.current) return;
      const { data, error } = await supabase
        .from("webhook_flush_metrics")
        .select(colunas)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .range(inicio, inicio + WEBHOOK_METRICS_PAGE_SIZE - 1);
      if (error) {
        erro = error;
        break;
      }
      const lote = (data ?? []) as WebhookHealthRow[];
      todas.push(...lote);
      if (lote.length < WEBHOOK_METRICS_PAGE_SIZE) break;
    }
    if (cancelRef.current) return;
    if (erro) {
      logger.error("webhook_health_load_failed", { error: erro.message });
    } else {
      if (todas.length >= WEBHOOK_METRICS_MAX_ROWS) {
        logger.warn("webhook_health_truncated", { rows: todas.length, max: WEBHOOK_METRICS_MAX_ROWS });
      }
      setRows(todas);
      setLastRefresh(new Date());
    }
    setLoading(false);
    setFetching(false);
  }, []);

  useEffect(() => {
    cancelRef.current = false;
    void loadRows();
    return () => {
      cancelRef.current = true;
    };
  }, [loadRows]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(AUTO_REFRESH_KEY, autoRefresh ? "1" : "0");
    if (!autoRefresh) return;
    const tick = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      void loadRows();
    };
    const id = window.setInterval(tick, AUTO_REFRESH_MS);
    const onVis = () => {
      if (document.visibilityState === "visible") void loadRows();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [autoRefresh, loadRows]);

  return { rows, loading, fetching, lastRefresh, autoRefresh, setAutoRefresh, loadRows };
}
