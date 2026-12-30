# Arquivo: edge sync-colaboradores-dp (E089)

Retirada da pasta publicada em 2026-12-30 a pedido do coordenador.

## Por que ela saiu

O projeto esta no teto de 100 funcoes do plano Supabase (402 `function.max_count`),
entao a edge nunca chegou ao ar. O trabalho dela foi movido para o banco pela migration
`supabase/migrations/20261212180000_sync_colaboradores_dp_no_banco.sql`, que cria
`public.rh_espelho_sincronizar()` e o cron `sync-colaboradores-dp-hourly` (20 * * * *, ativo).

Prova medida em 2026-12-30 via Management API: 6 ultimas execucoes do cron todas
`succeeded`, `rh_colaboradores_espelho` com 16 linhas, ultimo `sincronizado_em` 20:20, 0 com erro.

## Codigo original (preservado byte a byte)

```ts
/**
 * Sincroniza o espelho de colaboradores com o Departamento Pessoal V3.
 *
 * O DP V3 (`frjbfeamybqsejlvmqbl`) e o dono de colaborador e cargo; aqui so
 * copiamos o que o Hello precisa (nome, cargo, departamento, status) para a
 * tabela `public.rh_colaboradores_espelho`. Nada e editado no lado Hello.
 *
 * Como o DP e lido: o DSN com o papel `dp_reader` mora no Vault
 * (`dp_hellov3_dsn`) e e lido por `public.dp_ler_colaboradores()`
 * (SECURITY DEFINER + dblink). A edge nunca ve senha e nunca fala direto com
 * outro projeto.
 *
 * Disparo: cron horario (migration 20261206210000) com o token dedicado
 * `colaboradores_dp_cron_token`, ou chamada interna autenticada.
 */
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { GENERIC_INTERNAL_MESSAGE, getCorrelationId, internalErrorResponse } from "../_shared/errors.ts";
import { tokenCronValido, tokenDoBearer } from "../_shared/cron-db-token.ts";

const SEGREDO_CRON = "colaboradores_dp_cron_token";
const TAMANHO_LOTE = 500;

interface ColaboradorDp {
  origem_id: string;
  nome: string;
  nome_social: string | null;
  cargo: string;
  departamento: string | null;
  matricula: string | null;
  email: string | null;
  status: string;
  data_admissao: string | null;
  data_desligamento: string | null;
  cargo_nivel: string | null;
  cargo_cbo: string | null;
  origem_atualizado_em: string | null;
}

function json(body: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return json({ error: "metodo nao permitido" }, 405, cors);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  // Token do cron conferido no banco (Vault), nao em env var da edge.
  const veioDoCron = await tokenCronValido(supabase, tokenDoBearer(req.headers.get("Authorization")), SEGREDO_CRON);
  if (!veioDoCron) return json({ error: "nao autorizado" }, 401, cors);

  const correlationId = getCorrelationId(req);
  try {
    const { data, error } = await supabase.rpc("dp_ler_colaboradores");
    if (error) throw error;

    const colaboradores = (data ?? []) as ColaboradorDp[];
    let gravados = 0;

    for (let i = 0; i < colaboradores.length; i += TAMANHO_LOTE) {
      const lote = colaboradores.slice(i, i + TAMANHO_LOTE).map((c) => ({
        origem_id: c.origem_id,
        nome: c.nome,
        nome_social: c.nome_social,
        cargo: c.cargo,
        departamento: c.departamento,
        matricula: c.matricula,
        email: c.email,
        status: c.status,
        data_admissao: c.data_admissao,
        data_desligamento: c.data_desligamento,
        cargo_nivel: c.cargo_nivel,
        cargo_cbo: c.cargo_cbo,
        origem_atualizado_em: c.origem_atualizado_em,
        sincronizado_em: new Date().toISOString(),
        sincronizacao_erro: null,
      }));

      const { error: upsertError } = await supabase
        .from("rh_colaboradores_espelho")
        .upsert(lote, { onConflict: "origem_id" });
      if (upsertError) throw upsertError;
      gravados += lote.length;
    }

    const origemMax = colaboradores.reduce<string | null>((acc, c) => {
      if (!c.origem_atualizado_em) return acc;
      return !acc || c.origem_atualizado_em > acc ? c.origem_atualizado_em : acc;
    }, null);
    // A marca d''agua e o que evita ir ao DP de 10 em 10 minutos sem novidade.
    const { error: estadoError } = await supabase.rpc("rh_espelho_registrar_sync", {
      p_origem_max: origemMax,
      p_total: colaboradores.length,
      p_erro: null,
    });
    if (estadoError) throw estadoError;

    return json({ colaboradores: colaboradores.length, gravados, correlation_id: correlationId }, 200, cors);
  } catch (err) {
    const mensagem = err instanceof Error ? err.message : String(err);
    const { error: falhaRegistro } = await supabase.rpc("rh_espelho_registrar_sync", {
      p_origem_max: null,
      p_total: null,
      p_erro: mensagem.slice(0, 500),
    });
    if (falhaRegistro) console.error("sync-colaboradores-dp: falha ao gravar estado", falhaRegistro.message);
    return internalErrorResponse(err, correlationId, cors, { funcao: "sync-colaboradores-dp" });
  }
});
```
