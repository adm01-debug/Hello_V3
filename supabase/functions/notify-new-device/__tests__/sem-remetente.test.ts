// Etapa 306 - sem FROM_EMAIL verificado o alerta nao sai com o dominio de sandbox do Resend.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { chamadasDe, comBackendFalso, type Registro } from "../../_shared/testing/backend-falso.ts";

Deno.env.set("SUPABASE_URL", "https://mock.supabase.co");
Deno.env.set("SUPABASE_ANON_KEY", "anon-key-de-teste");
Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "service-role-de-teste");
Deno.env.set("RESEND_API_KEY", "re-key-de-teste");
Deno.env.delete("FROM_EMAIL");

const { handler } = await import("../index.ts");

const URL_FN = "https://mock.supabase.co/functions/v1/notify-new-device";

const corpo = {
  ip: "203.0.113.10",
  country: "Brasil",
  city: "Sao Paulo",
  browser: "Chrome",
  os: "Windows",
  device: "Desktop",
  timestamp: "2026-11-24T12:00:00.000Z",
  isNewIP: true,
  isNewBrowser: true,
};

Deno.test("notify-new-device: sem FROM_EMAIL nao envia e nao cai no dominio de sandbox", async () => {
  await comBackendFalso({}, async (registro: Registro[]) => {
    const resp = await handler(new Request(URL_FN, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer token-de-teste" },
      body: JSON.stringify(corpo),
    }));
    const body = await resp.json();

    assertEquals(resp.status, 200);
    assertEquals(body.emailSent, false);
    assertEquals(body.logged, false, "sem envio nada e gravado: logged precisa ser false");
    assertEquals(body.message, "FROM_EMAIL not configured");
    assertEquals(chamadasDe(registro, "api.resend.com").length, 0, "o Resend nao pode ser chamado");
  });
});