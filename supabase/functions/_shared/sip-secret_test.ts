import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  apagarDoVault,
  gravarNoVault,
  idDoNomeDoSegredo,
  lerDoVault,
  nomeDoSegredo,
  resolverSenhaDoTrunk,
  xorCifrar,
  xorDecifrar,
} from "./sip-secret.ts";

const TRUNK = "11111111-2222-3333-4444-555555555555";

function clienteFalso(estado: Estado) {
  return {
    rpc(fn: string, args?: Record<string, unknown>) {
      estado.chamadas.push(fn);
      if (estado.falhar) return Promise.resolve({ data: null, error: { message: "sem vault" } });
      const nome = String(args?.p_nome ?? "");
      if (fn === "voip_trunk_secret_upsert") {
        estado.cofre.set(nome, String(args?.p_valor));
        return Promise.resolve({ data: null, error: null });
      }
      if (fn === "voip_trunk_secret_read") {
        return Promise.resolve({ data: estado.cofre.get(nome) ?? null, error: null });
      }
      if (fn === "voip_trunk_secret_delete") {
        estado.cofre.delete(nome);
        return Promise.resolve({ data: null, error: null });
      }
      return Promise.resolve({ data: null, error: { message: `rpc desconhecida: ${fn}` } });
    },
  };
}

interface Estado { cofre: Map<string, string>; chamadas: string[]; falhar?: boolean }

function novoEstado(): Estado {
  return { cofre: new Map<string, string>(), chamadas: [] as string[] };
}

Deno.test("nome do segredo e derivado do id e volta", () => {
  assertEquals(nomeDoSegredo(TRUNK), `sip_trunk_${TRUNK}`);
  assertEquals(idDoNomeDoSegredo(nomeDoSegredo(TRUNK)), TRUNK);
  assertEquals(null, idDoNomeDoSegredo("outro_coisa"));
  assertEquals(null, idDoNomeDoSegredo("sip_trunk_nao-e-uuid"));
});

Deno.test("grava, le e apaga no cofre", async () => {
  const estado = novoEstado();
  const cli = clienteFalso(estado);

  await gravarNoVault(cli, TRUNK, "segredo-do-tronco");
  assertEquals(estado.cofre.get(`sip_trunk_${TRUNK}`), "segredo-do-tronco");
  assertEquals(await lerDoVault(cli, TRUNK), "segredo-do-tronco");

  await apagarDoVault(cli, TRUNK);
  assertEquals(null, await lerDoVault(cli, TRUNK));
});

Deno.test("gravar de novo sobrescreve (upsert idempotente)", async () => {
  const estado = novoEstado();
  const cli = clienteFalso(estado);
  await gravarNoVault(cli, TRUNK, "senha-1");
  await gravarNoVault(cli, TRUNK, "senha-2");
  assertEquals(estado.cofre.size, 1);
  assertEquals(await lerDoVault(cli, TRUNK), "senha-2");
});

Deno.test("erro do RPC vira excecao, nunca silencio", async () => {
  const estado = novoEstado();
  estado.falhar = true;
  let falhou = false;
  try {
    await gravarNoVault(clienteFalso(estado), TRUNK, "x");
  } catch (e) {
    falhou = true;
    assertEquals(String(e).includes("sem vault"), true);
  }
  assertEquals(falhou, true);
});

Deno.test("resolverSenhaDoTrunk: prefere o cofre", async () => {
  const estado = novoEstado();
  const cli = clienteFalso(estado);
  await gravarNoVault(cli, TRUNK, "do-cofre");

  const r = await resolverSenhaDoTrunk(cli, {
    id: TRUNK,
    vault_secret_name: `sip_trunk_${TRUNK}`,
    sip_password_encrypted: xorCifrar("do-legado"),
  });

  assertEquals(r, { senha: "do-cofre", origem: "vault" });
});

Deno.test("resolverSenhaDoTrunk: linha antiga cai no XOR legado", async () => {
  const estado = novoEstado();
  const r = await resolverSenhaDoTrunk(clienteFalso(estado), {
    id: TRUNK,
    sip_password_encrypted: xorCifrar("senha-antiga"),
  });
  assertEquals(r, { senha: "senha-antiga", origem: "legado" });
});

Deno.test("resolverSenhaDoTrunk: tronco sem nada gravado devolve null", async () => {
  const r = await resolverSenhaDoTrunk(clienteFalso(novoEstado()), {
    id: TRUNK,
    vault_secret_name: null,
    sip_password_encrypted: null,
  });
  assertEquals(null, r);
});

Deno.test("resolverSenhaDoTrunk: cofre vazio cai no legado em vez de perder a linha", async () => {
  const estado = novoEstado();
  const r = await resolverSenhaDoTrunk(clienteFalso(estado), {
    id: TRUNK,
    vault_secret_name: `sip_trunk_${TRUNK}`,
    sip_password_encrypted: xorCifrar("so-no-legado"),
  });
  assertEquals(r, { senha: "so-no-legado", origem: "legado" });
});

Deno.test("xorDecifrar desfaz xorCifrar", () => {
  assertEquals(xorDecifrar(xorCifrar("p@ssw0rd-çãé")), "p@ssw0rd-çãé");
});
