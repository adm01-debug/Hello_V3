import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import {
  DEFAULT_OPERATION_CAP,
  loadOperationCap,
  resolveOperationCap,
  sumActiveChannels,
} from "./operation-capacity.ts";

Deno.test("sumActiveChannels — soma os canais dos troncos ativos", () => {
  assertEquals(sumActiveChannels([
    { max_channels: 10, is_active: true },
    { max_channels: 5, is_active: true },
  ]), 15);
});

Deno.test("sumActiveChannels — ignora tronco desativado e valor invalido", () => {
  assertEquals(sumActiveChannels([
    { max_channels: 10, is_active: true },
    { max_channels: 40, is_active: false },
    { max_channels: null },
    { max_channels: 0 },
    { max_channels: Number.NaN },
  ]), 10);
});

Deno.test("sumActiveChannels — lista vazia ou nula soma zero", () => {
  assertEquals(sumActiveChannels([]), 0);
  assertEquals(sumActiveChannels(null), 0);
  assertEquals(sumActiveChannels(undefined), 0);
});

Deno.test("resolveOperationCap — cai no padrao quando nao ha canal legivel", () => {
  assertEquals(resolveOperationCap(0), DEFAULT_OPERATION_CAP);
  assertEquals(resolveOperationCap(null), DEFAULT_OPERATION_CAP);
  assertEquals(resolveOperationCap(undefined), DEFAULT_OPERATION_CAP);
  assertEquals(resolveOperationCap(-4), DEFAULT_OPERATION_CAP);
  assertEquals(resolveOperationCap(Number.POSITIVE_INFINITY), DEFAULT_OPERATION_CAP);
});

Deno.test("resolveOperationCap — usa a soma real e arredonda fracao", () => {
  assertEquals(resolveOperationCap(10), 10);
  assertEquals(resolveOperationCap(7.9), 7);
});

Deno.test("loadOperationCap — le voip_trunks ativos e devolve a soma", async () => {
  let tabela = "";
  const client = {
    from(table: string) {
      tabela = table;
      return {
        select: () => ({
          eq: async () => ({ data: [{ max_channels: 20, is_active: true }], error: null }),
        }),
      };
    },
  };
  // deno-lint-ignore no-explicit-any
  const cap = await loadOperationCap(client as any);
  assertEquals(tabela, "voip_trunks");
  assertEquals(cap, 20);
});

Deno.test("loadOperationCap — erro de leitura nao derruba: volta o padrao", async () => {
  const client = {
    from() {
      return { select: () => ({ eq: async () => ({ data: null, error: { message: "sem permissao" } }) }) };
    },
  };
  assertEquals(await loadOperationCap(client as any), DEFAULT_OPERATION_CAP);
});

Deno.test("loadOperationCap — excecao na leitura volta o padrao", async () => {
  const client = {
    from() {
      throw new Error("offline");
    },
  };
  assertEquals(await loadOperationCap(client as any), DEFAULT_OPERATION_CAP);
});
