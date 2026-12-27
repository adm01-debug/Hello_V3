import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { handler } from "../index.ts";

const URL_FN = "http://localhost/embed-kb-article";

Deno.test("embed-kb-article: sem header Authorization devolve 401", async () => {
  const resp = await handler(new Request(URL_FN, { method: "POST", body: "{}" }));
  assertEquals(resp.status, 401);
  const body = await resp.json();
  assertEquals(body.code, "UNAUTHORIZED");
});

Deno.test("embed-kb-article: preflight OPTIONS responde com CORS da origem permitida", async () => {
  const resp = await handler(
    new Request(URL_FN, {
      method: "OPTIONS",
      headers: { Origin: "http://localhost:8080", "Access-Control-Request-Method": "POST" },
    }),
  );
  assertEquals(resp.status, 200);
  assert(resp.headers.get("access-control-allow-origin"));
});
