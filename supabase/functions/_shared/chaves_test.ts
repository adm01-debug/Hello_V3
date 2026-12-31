// E061: leitura unica das chaves do Supabase. Cobre a ordem (JSON novo, depois a
// variavel antiga), os formatos do JSON e o erro claro quando nao ha nenhuma.
import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { type Ambiente, chavePublica, chavePublicaOuNula, chaveServico, chaveServicoOuNula } from "./chaves.ts";

const ambiente = (vals: Record<string, string>): Ambiente => ({
  obter: (nome: string) => vals[nome],
});

const SEM_NADA = ambiente({});
const SO_ANTIGA_SERVICO = ambiente({ SUPABASE_SERVICE_ROLE_KEY: "antiga-servico" });
const SO_NOVA_OBJETO = ambiente({ SUPABASE_SECRET_KEYS: JSON.stringify({ default: "nova-servico" }) });
const SO_NOVA_LISTA = ambiente({
  SUPABASE_SECRET_KEYS: JSON.stringify([
    { name: "outra", secret: "nao-e-essa" },
    { name: "default", secret: "nova-lista" },
  ]),
});
const AS_DUAS = ambiente({
  SUPABASE_SECRET_KEYS: JSON.stringify({ default: "nova-servico" }),
  SUPABASE_SERVICE_ROLE_KEY: "antiga-servico",
});
const JSON_QUEBRADO = ambiente({
  SUPABASE_SECRET_KEYS: "{nao-e-json",
  SUPABASE_SERVICE_ROLE_KEY: "antiga-servico",
});

Deno.test("chaves: so a antiga e usada quando nao ha JSON novo", () => {
  assertEquals(chaveServico(SO_ANTIGA_SERVICO), "antiga-servico");
});

Deno.test("chaves: o JSON novo na posicao default vence a antiga", () => {
  assertEquals(chaveServico(SO_NOVA_OBJETO), "nova-servico");
  assertEquals(chaveServico(AS_DUAS), "nova-servico");
});

Deno.test("chaves: aceita a forma de lista e escolhe a entrada default", () => {
  assertEquals(chaveServico(SO_NOVA_LISTA), "nova-lista");
});

Deno.test("chaves: JSON invalido cai na variavel antiga", () => {
  assertEquals(chaveServico(JSON_QUEBRADO), "antiga-servico");
});

Deno.test("chaves: sem nenhuma configurada, o erro diz o que falta", () => {
  const erro = assertThrows(() => chaveServico(SEM_NADA));
  assertEquals(erro instanceof Error, true);
  assertEquals((erro as Error).message.includes("SUPABASE_SECRET_KEYS"), true);
  assertEquals((erro as Error).message.includes("SUPABASE_SERVICE_ROLE_KEY"), true);
});

Deno.test("chaves: as versoes que nao lancam devolvem undefined em vez de quebrar", () => {
  assertEquals(chaveServicoOuNula(SEM_NADA), undefined);
  assertEquals(chavePublicaOuNula(SEM_NADA), undefined);
});

Deno.test("chaves: a publica segue a mesma ordem (nova, depois anon)", () => {
  assertEquals(chavePublica(ambiente({ SUPABASE_ANON_KEY: "anon-antiga" })), "anon-antiga");
  assertEquals(
    chavePublica(ambiente({
      SUPABASE_PUBLISHABLE_KEYS: JSON.stringify({ default: "publica-nova" }),
      SUPABASE_ANON_KEY: "anon-antiga",
    })),
    "publica-nova",
  );
  const erro = assertThrows(() => chavePublica(SEM_NADA));
  assertEquals((erro as Error).message.includes("SUPABASE_PUBLISHABLE_KEYS"), true);
});

Deno.test("chaves: JSON valido sem a posicao default cai na antiga", () => {
  const env = ambiente({
    SUPABASE_SECRET_KEYS: JSON.stringify({ outra: "x" }),
    SUPABASE_SERVICE_ROLE_KEY: "antiga-servico",
  });
  assertEquals(chaveServico(env), "antiga-servico");
});