// Cobertura da descontinuacao de versao de contrato (`_shared/contract.ts`).
// Nada de banco nem rede: so o registro em memoria e os cabecalhos que ele gera.
import {
  assertEquals,
  assertFalse,
  assertThrows,
} from "https://deno.land/std@0.203.0/assert/mod.ts";

import {
  type ContractVersion,
  DESCONTINUACOES,
  descontinuacaoHeaders,
  versaoDescontinuada,
  versaoEncerrada,
} from "../contract.ts";

const DESDE = "2026-01-15T00:00:00Z";
const SUNSET = "2026-07-01T00:00:00Z";

/**
 * Marca `version` como descontinuada so durante `corpo`. O `finally` apaga a chave
 * mesmo se `corpo` lancar: o registro e global ao processo e vazaria para os outros
 * arquivos de teste da mesma suite.
 */
function comDescontinuada(version: ContractVersion, corpo: () => void) {
  DESCONTINUACOES.set(version, { desde: DESDE, sunset: SUNSET, sucessora: "v2" });
  try {
    corpo();
  } finally {
    DESCONTINUACOES.delete(version);
  }
}

Deno.test("descontinuacao: registro nasce vazio, nenhuma versao descontinuada em producao", () => {
  assertEquals(DESCONTINUACOES.size, 0);
  assertFalse(versaoDescontinuada("v1"));
  assertFalse(versaoDescontinuada("v2"));
});

Deno.test("descontinuacao: versao fora do registro nao ganha cabecalho nenhum", () => {
  assertEquals(descontinuacaoHeaders("v1"), {});
  assertEquals(Object.keys(descontinuacaoHeaders("v1")).length, 0);
});

Deno.test("descontinuacao: versao descontinuada devolve os tres cabecalhos, Deprecation em epoch", () => {
  comDescontinuada("v1", () => {
    assertEquals(descontinuacaoHeaders("v1"), {
      // RFC 9745: structured field Date, `@<epoch em segundos>` — nao data HTTP.
      Deprecation: "@1768435200",
      Sunset: "Wed, 01 Jul 2026 00:00:00 GMT",
      Link: '<?v=v2>; rel="successor-version"',
    });
    assertEquals(versaoDescontinuada("v1"), true);
  });
});

Deno.test("descontinuacao: sucessora nao herda cabecalho de descontinuacao", () => {
  comDescontinuada("v1", () => {
    assertEquals(descontinuacaoHeaders("v2"), {});
    assertFalse(versaoDescontinuada("v2"));
    assertFalse(versaoEncerrada("v2", new Date("2027-01-01T00:00:00Z")));
  });
});

Deno.test("descontinuacao: versaoEncerrada vira true so a partir do sunset", () => {
  comDescontinuada("v1", () => {
    assertFalse(versaoEncerrada("v1", new Date("2026-06-30T23:59:59Z")));
    assertEquals(versaoEncerrada("v1", new Date(SUNSET)), true);
    assertEquals(versaoEncerrada("v1", new Date("2026-07-02T00:00:00Z")), true);
  });
  // Fora do registro nao existe sunset para passar, mesmo numa data muito posterior.
  assertFalse(versaoEncerrada("v1", new Date("2030-01-01T00:00:00Z")));
});

Deno.test("descontinuacao: limpeza do registro acontece mesmo se o teste falhar", () => {
  assertThrows(
    () =>
      comDescontinuada("v1", () => {
        throw new Error("falha simulada dentro do bloco descontinuado");
      }),
    Error,
    "falha simulada",
  );
  assertEquals(DESCONTINUACOES.size, 0);
  assertEquals(descontinuacaoHeaders("v1"), {});
});
