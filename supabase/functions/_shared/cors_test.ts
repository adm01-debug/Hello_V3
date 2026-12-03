import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildCorsHeaders } from "./cors.ts";

Deno.test("buildCorsHeaders: o front pode ler o id de correlacao da resposta", () => {
  const headers = buildCorsHeaders(new Request("https://exemplo.test", { headers: { origin: "https://hello-v3.vercel.app" } }));
  assertEquals(headers["Access-Control-Expose-Headers"], "x-correlation-id, x-request-id");
  assertEquals(headers["Access-Control-Allow-Origin"], "https://hello-v3.vercel.app");
});
