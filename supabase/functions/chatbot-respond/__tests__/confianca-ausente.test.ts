// Handoff por baixa confianca quando o modelo omite `confidence`.
//
// O campo esta em `required` no tool schema, mas o modelo nao e obrigado a
// cumprir o schema. Antes da correcao, `undefined < activeThreshold` e `false`,
// entao a conversa ficava com o bot em vez de ir para um humano.
import { assertEquals, assert } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { comBackendFalso, escritasDeNegocio, type Registro } from "../../_shared/testing/backend-falso.ts";

Deno.env.set("SUPABASE_URL", "https://mock.supabase.co");
Deno.env.set("SUPABASE_ANON_KEY", "anon-key-de-teste");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-de-teste");
Deno.env.set("DEEPSEEK_API_KEY", "or-key-de-teste");

const { handler } = await import("../index.ts");

const CONVERSA = "11111111-2222-3333-4444-555555555555";

const tabelas = {
  chat_sessions: { body: { visitor_token: "tok-1", conversation_id: CONVERSA } },
  kb_articles: { body: [] },
  system_settings: { body: { value: "0.7" } },
  conversations: { body: { handoff_threshold: null } },
};

function pedido(): Request {
  return new Request("https://mock.supabase.co/functions/v1/chatbot-respond", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      conversation_id: CONVERSA,
      user_message: "Quero falar com alguem de verdade",
      visitor_token: "tok-1",
    }),
  });
}

function respostaCom(argumentos: Record<string, unknown>) {
  return {
    choices: [{
      message: {
        tool_calls: [{
          function: { name: "respond_to_user", arguments: JSON.stringify(argumentos) },
        }],
      },
    }],
  };
}

async function chamaCom(argumentos: Record<string, unknown>) {
  return await comBackendFalso(
    { tabelas, falhas: [{ contem: "api.deepseek.com", status: 200, body: respostaCom(argumentos) }] },
    async (registro: Registro[]) => {
      const resp = await handler(pedido());
      const body = await resp.json();
      return { resp, body, registro };
    },
  );
}

Deno.test("chatbot-respond: confidence ausente transfere para humano", async () => {
  const { resp, body } = await chamaCom({
    response: "Deixa eu verificar isso para voce.",
    intent: "reclamacao",
    handoff: false,
  });
  assertEquals(resp.status, 200);
  assertEquals(body.handoff, true, "sem confidence, o pior caso e transferir");
  assertEquals(body.confidence, 0, "confidence ausente vira 0 no JSON de resposta");
});

Deno.test("chatbot-respond: confidence nao numerica tambem transfere", async () => {
  const { body } = await chamaCom({
    response: "Posso ajudar com mais alguma coisa?",
    intent: "info_produto",
    confidence: "alta",
    handoff: false,
  });
  assertEquals(body.handoff, true);
  assertEquals(body.confidence, 0);
});

Deno.test("chatbot-respond: confidence alta continua sem transferir", async () => {
  const { body, registro } = await chamaCom({
    response: "Acesse Configuracoes > Plano.",
    intent: "info_produto",
    confidence: 0.95,
    handoff: false,
  });
  assertEquals(body.handoff, false);
  assertEquals(body.confidence, 0.95);
  assert(escritasDeNegocio(registro).length > 0, "caminho feliz nao muda");
});
