/**
 * Prova por destino que nenhum caminho interno do Hello manda a chave do projeto
 * no `Authorization: Bearer`. A chave nao e JWT: com `verify_jwt = true` o
 * gateway a recusa antes da funcao rodar. Cada teste le o codigo do destino,
 * a declaracao de `verify_jwt` e a regra de autenticacao do proprio destino.
 */
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";

const RAIZ = new URL("../../", import.meta.url);
const FUNCOES = new URL("functions/", RAIZ);
const CONFIG = new URL("config.toml", RAIZ);

async function ler(rel: string): Promise<string> {
  return await Deno.readTextFile(new URL(rel, FUNCOES));
}

function semComentarios(codigo: string): string {
  return codigo
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");
}

async function verifyJwtDaFuncao(nome: string): Promise<boolean | null> {
  const config = await Deno.readTextFile(CONFIG);
  const linha = config.split("\n").findIndex((l) => l.trim() === `[functions.${nome}]`);
  if (linha < 0) return null;
  for (let i = linha + 1; i < config.split("\n").length; i++) {
    const atual = config.split("\n")[i].trim();
    if (atual.startsWith("[")) break;
    const m = atual.match(/^verify_jwt\s*=\s*(true|false)/);
    if (m) return m[1] === "true";
  }
  return null;
}

Deno.test("cron do banco -> transcrever-novas: token do Vault, nunca a chave", async () => {
  const migration = await Deno.readTextFile(
    new URL("migrations/20261227070000_transcricao_automatica.sql", RAIZ),
  );
  const doJob = migration.slice(migration.indexOf("cron.schedule('transcrever-novas'"));
  assert(
    doJob.includes("'transcricao_cron_token'"),
    "o job tem de ler o token dedicado do Vault",
  );
  assert(
    !/service_role|supabase_service_role|SUPABASE_SECRET/i.test(doJob.slice(0, 1200)),
    "o job nao pode mandar a chave do projeto",
  );
  const funcao = semComentarios(await ler("transcribe-recording/index.ts"));
  assert(funcao.includes("tokenCronValido("), "a funcao compara o token contra o Vault");
  // O job manda token opaco de 64 hex: o gateway tem de deixar passar.
  assertEquals(await verifyJwtDaFuncao("transcribe-recording"), false);
});

Deno.test("cron do banco -> rotinas de manutencao: token do Vault por nome", async () => {
  const migration = await Deno.readTextFile(
    new URL("migrations/20261205160000_jobs_sem_host_literal_restantes.sql", RAIZ),
  );
  for (const segredo of [
    "cleanup_lock_conflicts_cron_token",
    "cleanup_recordings_cron_token",
    "dialer_cron_token",
  ]) {
    assert(migration.includes(segredo), `job falta o segredo ${segredo}`);
  }
  assert(
    !/Bearer ' \|\| \(?\s*SELECT[^;]*service_role/i.test(migration),
    "nenhum job pode montar o Bearer com a chave do projeto",
  );
});

Deno.test("cron do banco -> eventos-despachante: x-cron-secret, nunca a chave", async () => {
  const migration = await Deno.readTextFile(
    new URL("migrations/20261220121500_barramento_cron_url_helper.sql", RAIZ),
  );
  assert(migration.includes("'x-cron-secret'"), "o job manda x-cron-secret");
  assert(!/Authorization/.test(migration), "o job nao manda Authorization");
  const funcao = semComentarios(await ler("eventos-despachante/index.ts"));
  assert(funcao.includes("PROMO_EVENTOS_CRON_SECRET"), "a funcao confere o segredo do cron");
  assertEquals(await verifyJwtDaFuncao("eventos-despachante"), false);
});

Deno.test("voip-trunks-healthcheck -> voip-failover-notifier: token dedicado no Bearer", async () => {
  const origem = semComentarios(await ler("voip-trunks-healthcheck/index.ts"));
  const envio = origem.slice(origem.indexOf("functions/v1/voip-failover-notifier"));
  const cabecalhos = envio.slice(0, envio.indexOf("body:"));
  assert(cabecalhos.includes("Bearer ${tokenFailover"), "Bearer tem de ser o token dedicado");
  assert(!cabecalhos.includes("supabaseKey"), "a chave do projeto nao pode ir no Bearer");
  assertEquals(await verifyJwtDaFuncao("voip-failover-notifier"), false);
  const destino = semComentarios(await ler("voip-failover-notifier/handler.ts"));
  assert(destino.includes('requireCronToken(req, "FAILOVER_NOTIFY_TOKEN")'));
});

Deno.test("fuzz-test-runner -> alvo: apikey leva a chave, Bearer leva o token de quem pediu", async () => {
  const origem = semComentarios(await ler("fuzz-test-runner/index.ts"));
  const envio = origem.slice(origem.indexOf("fetchComPrazo(endpoint"));
  const cabecalhos = envio.slice(0, envio.indexOf("body:"));
  assert(cabecalhos.includes("'apikey': serviceKey"), "a chave vai no apikey");
  assert(cabecalhos.includes("'Authorization': authHeader"), "o Bearer e o token do chamador");
  assert(!/Authorization': `Bearer \$\{/.test(cabecalhos), "a chave nao vai no Bearer");
  for (const alvo of ["analyze-call", "whatsapp-inbound", "data-lake-flush"]) {
    const exige = await verifyJwtDaFuncao(alvo);
    assert(exige !== null, `verify_jwt de ${alvo} tem de estar declarado`);
    if (exige) {
      const destino = semComentarios(await ler(`${alvo}/handler.ts`).catch(() => ler(`${alvo}/index.ts`)));
      assert(destino.includes("getUser"), `${alvo} autentica a pessoa do Bearer`);
    }
  }
});

Deno.test("voip-capacity-recommendations -> voip-quality-forecast: repassa o token da sessao", async () => {
  const origem = semComentarios(await ler("voip-capacity-recommendations/index.ts"));
  const envio = origem.slice(origem.indexOf("voip-quality-forecast"));
  const chamada = envio.slice(0, envio.indexOf("}, 10_000"));
  assert(chamada.includes("Authorization: auth"), "repassa o token que chegou");
  assert(!chamada.includes("chaveServico"), "nao injeta a chave do projeto");
  assert(!chamada.includes("chavePublica"), "nao injeta a chave publica");
  assertEquals(await verifyJwtDaFuncao("voip-quality-forecast"), true);
});

Deno.test("nenhuma funcao manda a chave do projeto no Bearer de uma chamada interna", async () => {
  const suspeitos: string[] = [];
  for await (const entrada of Deno.readDir(FUNCOES)) {
    if (!entrada.isDirectory || entrada.name.startsWith("_")) continue;
    for (const arquivo of ["index.ts", "handler.ts"]) {
      let codigo: string;
      try {
        codigo = semComentarios(await ler(`${entrada.name}/${arquivo}`));
      } catch {
        continue;
      }
      const linhas = codigo.split("\n");
      linhas.forEach((linha, i) => {
        const ehBearerDeChave = /Authorization["']?\s*:\s*`Bearer \$\{(chaveServico|chavePublica|supabaseKey|serviceKey|anonKey)/.test(
          linha,
        );
        if (!ehBearerDeChave) return;
        // Chamada para servico de terceiro (DeepSeek, Resend, OpenRouter) usa a
        // propria chave e passa pelo `verify_jwt` do Hello: nao e o caso aqui.
        const contexto = linhas.slice(Math.max(0, i - 25), i + 2).join("\n");
        if (/functions\/v1|supabase\.functions\.invoke/.test(contexto)) {
          suspeitos.push(`${entrada.name}/${arquivo}:${i + 1}`);
        }
      });
    }
  }
  assertEquals(suspeitos, [], `chamada interna com a chave no Bearer: ${suspeitos.join(", ")}`);
});